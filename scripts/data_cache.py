from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import re
import sys
import tarfile
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

# The download cache of the Vienna data (issue #365): Stadt Wien addresses,
# GIP names, stops (scripts/build_location_data.py) and district borders
# (scripts/build_map_data.py). This module is the one owner of these rules:
#
# - A download is retried, and an answer with only a part of its features
#   counts as a failure (require_complete). It never replaces a saved copy.
# - Each cache directory has a manifest.json with the download time and the
#   SHA-256 of each file. The download time stays the same when a build uses
#   the copy, packs it or restores it. Only a new download changes it.
# - A copy younger than REUSE_SECONDS is used without a download, unless the
#   script's *_FORCE_REFRESH variable is "1" (the release and weekly builds
#   set it).
# - When a download fails, a saved copy up to LIMIT_DAYS old is used, with a
#   warning and an entry in the report file DATA_FALLBACK_REPORT. An older
#   copy stops the build. One dated exception (LIMIT_EXCEPTION, issue #410)
#   gives the copy of 2026-10-10 a fixed end date instead.
# - `pack` and `restore` move the cache directories into and out of the
#   asset vienna-downloads.tar.gz of the rolling release data-latest
#   (.github/workflows/data.yml). `notes` writes the release-notes text.
#
# The other downloads (SOTA summits, callsigns, repeaters) keep their own
# rules and are not in the asset: the owner decided this in issue #365.

OE1EBG_DIR = Path(__file__).resolve().parent.parent
CACHE_ROOT = OE1EBG_DIR / ".cache"
SAVED_DIR_NAMES = ("vienna-location", "vienna-map")
VIENNA_LOCATION = CACHE_ROOT / SAVED_DIR_NAMES[0]
VIENNA_MAP = CACHE_ROOT / SAVED_DIR_NAMES[1]
MANIFEST = "manifest.json"
# Not oe1ebg-tools-*: scripts/pages_releases.py must find one checksum only.
ASSET = "vienna-downloads.tar.gz"

DAY = 24 * 60 * 60
REUSE_SECONDS = 30 * DAY
LIMIT_DAYS = 90  # inclusive, in whole days of age
# Owner decision of 2026-12-30 (issue #410): data.wien.gv.at is down, and the
# only saved copy was downloaded on 2026-10-10. That copy (UTC day of the
# download) stays usable to the end of 2027-02-07 UTC, 120 days: LIMIT_DAYS
# plus REUSE_SECONDS. Every other copy keeps LIMIT_DAYS. The exception ends by
# itself, and this is the only place that writes its dates.
LIMIT_EXCEPTION = ("2026-10-10", "2027-02-07")  # (download day, last day of use), UTC

# Stadt Wien's WFS sometimes drops a connection (CI saw "Connection timed
# out" on one of the ~25 requests a cold build makes) or sends only a part of
# the features: retry before giving up.
HTTP_ATTEMPTS = 4
HTTP_BACKOFF_SECONDS = (10, 30, 60)

# The datasets in the asset. Licence checked on 2026-12-28 in the data.gv.at
# catalogue (https://www.data.gv.at/api/hub/search/datasets/<id>): CC BY 4.0
# on every distribution, which allows to publish the unchanged data again
# with attribution (openspec/specs/offline-bundle/design.md).
DATASETS = (
    ("Adressen Standorte Wien", "ogdwien:ADRESSENOGD", "1d5c2411-9719-4c8f-b99d-57a5f4a4ae41", "vienna-location/addresses-*.json"),
    ("Intermodales Verkehrsreferenzsystem (GIP.at) Namen (Punkt) Wien", "ogdwien:GEONAMENOGD", "ee97fa6e-e96c-4f37-ae3f-26b2ed3ada0d", "vienna-location/gip-names.json"),
    ("Haltestellen Standorte Wien", "ogdwien:HALTESTELLEWLOGD", "21fca925-12ac-4215-ba1a-a9c73cb3b082", "vienna-location/stops.json"),
    ("Bezirksgrenzen Wien", "ogdwien:BEZIRKSGRENZEOGD", "2ee6b8bf-6292-413c-bb8b-bd22dbb2ad4b", "vienna-map/districts.json"),
)
LICENCE = "CC BY 4.0, https://creativecommons.org/licenses/by/4.0/deed.de"
SOURCE = "Datenquelle: Stadt Wien – data.wien.gv.at"

MEMBER_RE = re.compile(r"^(%s)/([A-Za-z0-9_-]+\.json)$" % "|".join(SAVED_DIR_NAMES))


def log(msg: str) -> None:
    print(f"data_cache: {msg}", flush=True)


def iso(t: float) -> str:
    return datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def unix(s: str) -> float:
    return datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc).timestamp()


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def age_days(t: float) -> int:
    return int((time.time() - t) // DAY)


def exception_end(t: float) -> str | None:
    """The last day of use of LIMIT_EXCEPTION for a copy downloaded at t, else None."""
    day, end = LIMIT_EXCEPTION
    return end if iso(t)[:10] == day else None


def within_limit(t: float) -> bool:
    """True when a saved copy downloaded at t can still replace a failed download."""
    end = exception_end(t)
    if end:
        return time.time() < unix(end + "T00:00:00Z") + DAY
    return age_days(t) <= LIMIT_DAYS


def limit_text(t: float) -> str:
    """The limit that applies to a copy downloaded at t, for the log, the message and the notes."""
    end = exception_end(t)
    if end:
        return f"exception of issue #410 for the copy of {LIMIT_EXCEPTION[0]}: usable until the end of {end} UTC"
    return f"limit {LIMIT_DAYS} days"


def write_atomic(path: Path, data: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    os.replace(tmp, path)


# --- network ----------------------------------------------------------------

def http_get_json(url: str, data: bytes | None = None, timeout: int = 300, attempts: int = HTTP_ATTEMPTS, check=None):
    """GET/POST, parsed; `check(answer)` raises ValueError for an answer to refuse."""
    req = urllib.request.Request(url, data=data, headers={"User-Agent": "oe1ebg.at build (confirm tool)"})
    for attempt in range(1, attempts + 1):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                answer = json.loads(resp.read().decode("utf-8"))
            if check:
                check(answer)
            return answer
        # URLError/HTTPError/timeouts are OSErrors; ValueError: truncated JSON, or refused by `check`
        except (OSError, ValueError) as e:
            if attempt == attempts:
                raise
            wait = HTTP_BACKOFF_SECONDS[min(attempt, len(HTTP_BACKOFF_SECONDS)) - 1]
            log(f"request failed ({e}), retry {attempt}/{attempts - 1} in {wait} s: {url[:120]}")
            time.sleep(wait)


def require_complete(answer: dict, what: str, minimum: int, maximum: int | None = None) -> None:
    """Raise ValueError if a WFS answer has only a part of its features (or too many)."""
    n = len(answer.get("features") or [])
    matched = answer.get("numberMatched")  # can be missing or "unknown"
    if isinstance(matched, int) and n < matched:
        raise ValueError(f"{what}: incomplete answer, {n} of {matched} features")
    if n < minimum:
        raise ValueError(f"{what}: incomplete answer, {n} features, expected at least {minimum}")
    if maximum is not None and n > maximum:
        raise ValueError(f"{what}: {n} features, expected at most {maximum}")


# --- manifest -----------------------------------------------------------------

def read_manifest(cache_dir: Path) -> dict:
    """{name: {"downloaded", "sha256", "url", "what"}}; {} when missing or broken."""
    path = cache_dir / MANIFEST
    if not path.exists():
        return {}
    try:
        return json.loads(path.read_text(encoding="utf-8"))["files"]
    except (ValueError, KeyError, TypeError) as e:
        log(f"WARNING: {path} not used ({e})")
        return {}


def write_manifest(cache_dir: Path, files: dict) -> None:
    data = {"schema": 1, "files": dict(sorted(files.items()))}
    write_atomic(cache_dir / MANIFEST, (json.dumps(data, indent=1) + "\n").encode())


def downloaded_at(cache_dir: Path, name: str, files: dict | None = None) -> float:
    """The download time of a cached file. A file without a manifest entry
    (a cache from before issue #365) counts from its modification time."""
    entry = (read_manifest(cache_dir) if files is None else files).get(name)
    if entry:
        return unix(entry["downloaded"])
    return (cache_dir / name).stat().st_mtime


def data_files(cache_dir: Path) -> list[Path]:
    return sorted(p for p in cache_dir.glob("*.json") if p.name != MANIFEST)


# --- fetch with fallback ----------------------------------------------------------

def report_fallback(key: str, what: str, downloaded: float) -> None:
    path = os.environ.get("DATA_FALLBACK_REPORT")
    if not path:
        return
    p = Path(path)
    report = json.loads(p.read_text(encoding="utf-8")) if p.exists() else {}
    report[key] = {"what": what, "downloaded": iso(downloaded), "age_days": age_days(downloaded),
                   "limit": limit_text(downloaded)}
    write_atomic(p, (json.dumps(report, indent=1, sort_keys=True) + "\n").encode())


def cached_fetch(cache_dir: Path, name: str, url: str, what: str, check, force_env: str) -> tuple[dict, float]:
    """Return (answer, download unix time) from the cache or the network.

    `check(answer)` raises ValueError for an answer that must not be used,
    downloaded or saved."""
    path = cache_dir / name
    files = read_manifest(cache_dir)
    saved = None
    if path.exists():
        try:
            raw = path.read_bytes()
            entry = files.get(name)
            if entry and entry.get("sha256") != sha256(raw):
                raise ValueError("SHA-256 differs from the manifest")
            answer = json.loads(raw.decode("utf-8"))
            check(answer)
            saved = answer, downloaded_at(cache_dir, name, files)
        except ValueError as e:  # short, damaged, or broken JSON
            log(f"WARNING: saved copy of {name} not used ({e})")
    force = os.environ.get(force_env) == "1"
    if saved and not force and time.time() - saved[1] < REUSE_SECONDS:
        return saved
    try:
        answer = http_get_json(url, check=check)
    except Exception as e:  # noqa: BLE001 — any failure: fall back to the saved copy
        if not saved:
            raise
        days = age_days(saved[1])
        if not within_limit(saved[1]):
            raise SystemExit(f"{name} ({what}): download failed ({e}); saved copy is {days} days old, {limit_text(saved[1])}")
        log(f"WARNING: download of {what} ({name}) failed ({e}); using the saved copy from "
            f"{iso(saved[1])[:10]}, {days} days old ({limit_text(saved[1])})")
        report_fallback(f"{cache_dir.name}/{name}", what, saved[1])
        return saved
    raw = json.dumps(answer, ensure_ascii=False).encode("utf-8")
    now = time.time()
    write_atomic(path, raw)
    files[name] = {"downloaded": iso(now), "sha256": sha256(raw), "url": url, "what": what}
    write_manifest(cache_dir, files)
    return answer, now


# --- the asset ----------------------------------------------------------------

def attribution_md() -> str:
    lines = [
        "# Saved Vienna downloads",
        "",
        f"The unchanged raw downloads (WFS, GeoJSON) of these datasets. {SOURCE}.",
        f"Licence: {LICENCE}. manifest.json in each directory has the download time and the SHA-256 of each file.",
        "",
    ]
    for title, layer, ident, files in DATASETS:
        lines.append(f"- {title} (`{layer}`), unverändert: `{files}`. "
                     f"Catalogue: https://www.data.gv.at/api/hub/search/datasets/{ident}")
    return "\n".join(lines) + "\n"


def pack(out_dir: Path, root: Path = CACHE_ROOT) -> Path:
    """Write out_dir/ASSET and out_dir/ASSET.sha256 from the cache directories."""
    buf = io.BytesIO()
    count = 0
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        def add(name: str, data: bytes, mtime: float) -> None:
            info = tarfile.TarInfo(name)
            info.size, info.mtime, info.mode = len(data), int(mtime), 0o644
            tar.addfile(info, io.BytesIO(data))

        for dir_name in SAVED_DIR_NAMES:
            cache_dir = root / dir_name
            files = read_manifest(cache_dir)
            out: dict = {}
            for path in data_files(cache_dir):
                raw = path.read_bytes()
                entry = dict(files.get(path.name) or {})
                if entry and entry.get("sha256") != sha256(raw):
                    log(f"WARNING: {dir_name}/{path.name} not packed (SHA-256 differs from the manifest)")
                    continue
                t = downloaded_at(cache_dir, path.name, files)
                entry |= {"downloaded": iso(t), "sha256": sha256(raw)}
                out[path.name] = entry
                add(f"{dir_name}/{path.name}", raw, t)
                count += 1
                log(f"packed {dir_name}/{path.name}: downloaded {iso(t)}, {age_days(t)} days old")
            if out:
                data = (json.dumps({"schema": 1, "files": dict(sorted(out.items()))}, indent=1) + "\n").encode()
                add(f"{dir_name}/{MANIFEST}", data, time.time())
        add("ATTRIBUTION.md", attribution_md().encode(), time.time())
    if not count:
        raise SystemExit(f"nothing to pack: no downloads in {', '.join(str(root / d) for d in SAVED_DIR_NAMES)}")
    out_dir.mkdir(parents=True, exist_ok=True)
    tarball = out_dir / ASSET
    tarball.write_bytes(buf.getvalue())
    (out_dir / f"{ASSET}.sha256").write_text(f"{sha256(buf.getvalue())}  {ASSET}\n")
    log(f"wrote {tarball} ({count} files, {len(buf.getvalue()) / 1e6:.1f} MB)")
    return tarball


def restore(tarball: Path, root: Path = CACHE_ROOT) -> int:
    """Load the saved downloads into the cache. Each problem is a warning:
    the build then continues with fresh downloads only. Returns the number
    of files restored."""
    def skip(reason: str) -> int:
        log(f"WARNING: saved downloads not used ({reason})")
        return 0

    sums = tarball.with_name(tarball.name + ".sha256")
    if not tarball.is_file():
        return skip(f"{tarball} missing")
    if not sums.is_file():
        return skip(f"{sums} missing")
    raw = tarball.read_bytes()
    expected = (sums.read_text().split() or [""])[0]
    if expected != sha256(raw):
        return skip("wrong SHA-256")
    try:
        members: dict[str, bytes] = {}
        with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as tar:
            for m in tar:
                if m.name == "ATTRIBUTION.md":
                    continue
                if not m.isreg() or not MEMBER_RE.match(m.name):
                    log(f"WARNING: member {m.name!r} not used")
                    continue
                members[m.name] = tar.extractfile(m).read()
    except (tarfile.TarError, OSError, EOFError) as e:
        return skip(f"damaged archive: {e}")

    writes: list[tuple[Path, bytes]] = []
    manifests: dict[Path, dict] = {}
    for dir_name in SAVED_DIR_NAMES:
        try:
            saved = json.loads(members.get(f"{dir_name}/{MANIFEST}", b'{"files": {}}'))["files"]
        except (ValueError, KeyError, TypeError) as e:
            log(f"WARNING: {dir_name}/{MANIFEST} in the saved downloads not used ({e})")
            continue
        cache_dir = root / dir_name
        files = read_manifest(cache_dir)
        for key, data in members.items():
            d, name = key.split("/", 1)
            if d != dir_name or name == MANIFEST:
                continue
            entry = saved.get(name)
            if not entry or entry.get("sha256") != sha256(data):
                log(f"WARNING: saved {key} not used (no manifest entry or wrong SHA-256)")
                continue
            if (cache_dir / name).exists() and downloaded_at(cache_dir, name, files) >= unix(entry["downloaded"]):
                log(f"kept {key}: the local copy is as new or newer")
                continue
            writes.append((cache_dir / name, data))
            files[name] = entry
            log(f"restored {key}: downloaded {entry['downloaded']}, {age_days(unix(entry['downloaded']))} days old")
        manifests[cache_dir] = files
    for path, data in writes:
        write_atomic(path, data)
    for cache_dir, files in manifests.items():
        if files:
            write_manifest(cache_dir, files)
    return len(writes)


def notes(report: Path | None, attribution: bool = False) -> str:
    """Markdown for the release notes: the sources that came from a saved
    copy (and, for data-latest, the attribution of the asset)."""
    entries = json.loads(report.read_text(encoding="utf-8")) if report and report.exists() else {}
    out = []
    if entries:
        out += ["", "### Data from saved copies", "",
                "The download of these Vienna sources failed. The build used the saved copy:", ""]
        for key, e in sorted(entries.items()):
            line = f"{e['what']} (`{key}`): saved copy from {e['downloaded'][:10]}, {e['age_days']} days old"
            if e.get("limit"):  # reports from before issue #410 have no limit
                line += f" ({e['limit']})"
            out.append(f"- {line}")
            if os.environ.get("GITHUB_ACTIONS") == "true":
                print(f"::warning title=Saved data::{line}", file=sys.stderr)
    if attribution:
        out += ["", "### Saved Vienna downloads", "",
                f"`{ASSET}` holds the unchanged raw downloads of the Vienna data. A build uses them only when a "
                f"download fails. {SOURCE}: "
                + ", ".join(f"{title} (`{layer}`)" for title, layer, _, _ in DATASETS)
                + f", unverändert. Licence: {LICENCE}. `ATTRIBUTION.md` in the archive lists the sources."]
    return "\n".join(out) + "\n" if out else ""


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description="Saved downloads of the Vienna data (issue #365)")
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("pack", help=f"write {ASSET} and its .sha256 from .cache/")
    p.add_argument("--out", type=Path, required=True)
    p = sub.add_parser("restore", help=f"load {ASSET} into .cache/ (never fails the build)")
    p.add_argument("tarball", type=Path)
    p = sub.add_parser("notes", help="print the release-notes text")
    p.add_argument("--report", type=Path)
    p.add_argument("--attribution", action="store_true")
    args = ap.parse_args(argv)
    if args.cmd == "pack":
        pack(args.out)
    elif args.cmd == "restore":
        restore(args.tarball)
    else:
        sys.stdout.write(notes(args.report, args.attribution))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

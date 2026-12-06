"""The factory's progress on an issue: one sticky status comment with a short
history, and one `factory: <state>` label (the others are removed). Used by
the tools-status and tools-handoff workflows. Prints one JSON object on
stdout. Uses `gh` (GH_TOKEN of ebirn-machine).

    python3 .archon/scripts/factory_status.py --repo owner/name --issue N --state STATE [--detail TEXT]

Archon has no "run started" event, so two modes read the build lane with
`archon workflow runs/items --json`:

    --issue N --state auto   intake sent the issue to a build: "building" when
                             its archon-build-queue run starts within --wait
                             seconds, else "queued" (another build holds the lane)
    --state building         without --issue, after a build round ended ready:
                             "building" on each issue whose build runs now
    --issue N --lane         after a build round asked, parked or continues:
                             the issue's state, then the same lane check for
                             the build the pick starts next
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
from datetime import datetime, timezone

MARKER = "<!-- oe1ebg-factory-status -->"
HISTORY_MAX = 20

# state -> (label, colour, text). The label is what a person scans in the issue
# list; the text is the comment's headline.
STATES = {
    "queued": ("factory: queued", "C5DEF5", "Triage passed. The issue waits for the build lane: another build runs now."),
    "building": ("factory: building", "1D76DB", "A build round works on the issue: plan, change, local checks, PR, CI."),
    "question": ("factory: question", "FBCA04", "The build stopped with a question for the owner. Answer it in Archon: `archon workflow attention`."),
    "parked": ("factory: parked", "6A737D", "The build is parked. It continues when its reason is settled."),
    "checking": ("factory: checking", "BFD4F2", "The PR is open. The factory waits for CI and the Pages preview, then checks them."),
    "ready": ("factory: ready for review", "0E8A16", "The PR is ready for review: CI, preview, smoke test and commit signatures passed."),
    "not-ready": ("factory: not ready", "D93F0B", "The PR is not ready. The reasons are below and in the report on the PR."),
}
LABEL_PREFIX = "factory: "
BUILD = "archon-build-queue"


# All factories act as ebirn-machine: the global token wins over the checkout's.
if os.environ.get("FACTORY_GH_TOKEN"):
    os.environ["GH_TOKEN"] = os.environ["FACTORY_GH_TOKEN"]


def gh(*args: str, input: str | None = None) -> str:
    r = subprocess.run(["gh", *args], text=True, input=input, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode:
        raise RuntimeError(re.sub(r"\s+", " ", r.stderr.strip())[:300])
    return r.stdout


# ---------- pure parts (tests/factory.test.mjs) ----------

def history_of(body: str) -> list[str]:
    """The history lines of an existing status comment."""
    return [line for line in (body or "").splitlines() if re.match(r"^- \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC ", line)]


def clean(text: str) -> str:
    """Detail text for one line: no markup that could break the comment."""
    text = re.sub(r"\s+", " ", re.sub(r"[\x00-\x1f<>]+", " ", text or "")).strip()
    return text[:300]


def render(state: str, detail: str, now: str, old_body: str = "") -> str:
    label, _colour, text = STATES[state]
    line = f"- {now} UTC `{label}`" + (f": {clean(detail)}" if detail else "")
    history = (history_of(old_body) + [line])[-HISTORY_MAX:]
    parts = [MARKER, f"**Factory status: {label.removeprefix(LABEL_PREFIX)}**", "", text]
    if detail:
        parts += ["", clean(detail)]
    parts += ["", "<details><summary>History (UTC)</summary>", "", *history, "", "</details>"]
    return "\n".join(parts) + "\n"


def label_changes(current: list[str], state: str) -> tuple[list[str], list[str]]:
    """(add, remove): exactly one factory label, the one of this state."""
    want = STATES[state][0]
    remove = [n for n in current if n.startswith(LABEL_PREFIX) and n != want]
    add = [] if want in current else [want]
    return add, remove


def build_running(item: dict) -> bool:
    """An item of `archon workflow runs --item K --json` or `items --json`: its build runs."""
    return any(r.get("workflow") == BUILD and r.get("status") == "running" for r in (item or {}).get("runs") or [])


def running_build_issues(items: dict) -> list[int]:
    """The issue numbers of `archon workflow items --json` whose build runs now."""
    out = []
    for it in (items or {}).get("items") or []:
        m = re.fullmatch(r"issue-(\d+)", ((it.get("item") or {}).get("key")) or "")
        if m and build_running(it):
            out.append(int(m.group(1)))
    return sorted(out)


# ---------- the build lane (archon CLI) ----------

def archon_json(*args: str):
    """archon in the registered checkout: a run worktree's cwd is not the project."""
    common = subprocess.run(["git", "rev-parse", "--path-format=absolute", "--git-common-dir"],
                            text=True, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL).stdout.strip()
    cwd = os.path.dirname(common) if common.endswith("/.git") else None
    r = subprocess.run(["archon", "workflow", *args, "--json"], cwd=cwd, text=True,
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode:
        raise RuntimeError("archon workflow " + " ".join(args) + ": " + re.sub(r"\s+", " ", r.stderr.strip())[:200])
    return json.loads(r.stdout)


def poll(check, wait: int, step: int = 10):
    """check() until it is truthy or wait seconds passed; the last result."""
    end = time.monotonic() + wait
    while True:
        got = check()
        if got or time.monotonic() >= end:
            return got
        time.sleep(step)


# ---------- the write ----------

def write(repo: str, number: int, state: str, detail: str, skip_if_set: bool = False) -> dict:
    """Upsert the status comment and set the label. skip_if_set: no change when
    the issue has this state's label already (a repeated "building")."""
    me = gh("api", "user", "--jq", ".login").strip()
    issue = json.loads(gh("api", f"repos/{repo}/issues/{number}"))
    current = [l["name"] for l in issue.get("labels", [])]
    if skip_if_set and STATES[state][0] in current:
        return {"issue": number, "state": state, "added": [], "removed": [], "unchanged": True}
    comments = json.loads(gh("api", f"repos/{repo}/issues/{number}/comments?per_page=100"))
    mine = [c for c in comments if (c.get("user") or {}).get("login") == me and (c.get("body") or "").startswith(MARKER)]
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")
    body = render(state, detail, now, mine[0]["body"] if mine else "")
    if mine:
        gh("api", "-X", "PATCH", f"repos/{repo}/issues/comments/{mine[0]['id']}", "-f", f"body={body}")
    else:
        gh("api", "-X", "POST", f"repos/{repo}/issues/{number}/comments", "-f", f"body={body}")
    add, remove = label_changes(current, state)
    for name in add:
        label, colour, text = STATES[state]
        # create it once; an existing label keeps its colour
        subprocess.run(["gh", "label", "create", name, "--repo", repo, "--color", colour,
                        "--description", f"Archon factory: {text.split('.')[0]}"[:100]],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        gh("api", "-X", "POST", f"repos/{repo}/issues/{number}/labels", "-f", f"labels[]={name}")
    for name in remove:
        subprocess.run(["gh", "api", "-X", "DELETE", f"repos/{repo}/issues/{number}/labels/{urllib.parse.quote(name, safe='')}"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return {"issue": number, "state": state, "added": add, "removed": remove}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--repo", required=True)
    ap.add_argument("--issue", type=int)
    ap.add_argument("--state", required=True, choices=sorted([*STATES, "auto"]))
    ap.add_argument("--detail", default="")
    ap.add_argument("--lane", action="store_true", help="after the write, mark the builds that run now as building")
    ap.add_argument("--wait", type=int, default=120, help="seconds to wait for a build to start (auto, building without --issue)")
    a = ap.parse_args(argv)
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", a.repo):
        raise SystemExit("bad --repo")
    if a.issue is None:
        if a.state != "building":
            raise SystemExit("--issue is required, except with --state building")
        issues = poll(lambda: running_build_issues(archon_json("items", "--since", "7d", "--limit", "100")), a.wait)
        done = [write(a.repo, n, "building", a.detail, skip_if_set=True) for n in issues]
        print(json.dumps({"ok": True, "state": "building", "label": STATES["building"][0], "issues": done}))
        return 0
    state = a.state
    if state == "auto":
        running = poll(lambda: build_running(archon_json("runs", "--item", f"issue-{a.issue}")), a.wait)
        state = "building" if running else "queued"
    done = write(a.repo, a.issue, state, a.detail)
    out = {"ok": True, "state": state, "label": STATES[state][0], "added": done["added"], "removed": done["removed"]}
    if a.lane:
        # the lane is free now; the pick starts the next build (often another issue)
        issues = poll(lambda: [n for n in running_build_issues(archon_json("items", "--since", "7d", "--limit", "100")) if n != a.issue], a.wait)
        out["lane"] = [write(a.repo, n, "building", "", skip_if_set=True) for n in issues]
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())

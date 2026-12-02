"""The factory's progress on an issue: one sticky status comment with a short
history, and one `factory: <state>` label (the others are removed). Used by
the tools-status and tools-handoff workflows. Prints one JSON object on
stdout. Uses `gh` (GH_TOKEN of ebirn-machine).

    python3 .archon/scripts/factory_status.py --repo owner/name --issue N --state STATE [--detail TEXT]
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import urllib.parse
from datetime import datetime, timezone

MARKER = "<!-- oe1ebg-factory-status -->"
HISTORY_MAX = 20

# state -> (label, colour, text). The label is what a person scans in the issue
# list; the text is the comment's headline.
STATES = {
    "queued": ("factory: queued", "C5DEF5", "Triage passed. The issue waits for a build round."),
    "building": ("factory: building", "1D76DB", "A build round continues: the previous round left work to do."),
    "question": ("factory: question", "FBCA04", "The build stopped with a question for the owner. Answer it in Archon: `archon workflow attention`."),
    "parked": ("factory: parked", "6A737D", "The build is parked. It continues when its reason is settled."),
    "checking": ("factory: checking", "BFD4F2", "The PR is open. The factory waits for CI and the Pages preview, then checks them."),
    "ready": ("factory: ready for review", "0E8A16", "The PR is ready for review: CI, preview, smoke test and commit signatures passed."),
    "not-ready": ("factory: not ready", "D93F0B", "The PR is not ready. The reasons are below and in the report on the PR."),
}
LABEL_PREFIX = "factory: "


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


# ---------- the write ----------

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--repo", required=True)
    ap.add_argument("--issue", type=int, required=True)
    ap.add_argument("--state", required=True, choices=sorted(STATES))
    ap.add_argument("--detail", default="")
    a = ap.parse_args(argv)
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", a.repo):
        raise SystemExit("bad --repo")
    me = gh("api", "user", "--jq", ".login").strip()
    issue = json.loads(gh("api", f"repos/{a.repo}/issues/{a.issue}"))
    comments = json.loads(gh("api", f"repos/{a.repo}/issues/{a.issue}/comments?per_page=100"))
    mine = [c for c in comments if (c.get("user") or {}).get("login") == me and (c.get("body") or "").startswith(MARKER)]
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M")
    body = render(a.state, a.detail, now, mine[0]["body"] if mine else "")
    if mine:
        gh("api", "-X", "PATCH", f"repos/{a.repo}/issues/comments/{mine[0]['id']}", "-f", f"body={body}")
    else:
        gh("api", "-X", "POST", f"repos/{a.repo}/issues/{a.issue}/comments", "-f", f"body={body}")
    add, remove = label_changes([l["name"] for l in issue.get("labels", [])], a.state)
    for name in add:
        label, colour, text = STATES[a.state]
        # create it once; an existing label keeps its colour
        subprocess.run(["gh", "label", "create", name, "--repo", a.repo, "--color", colour,
                        "--description", f"Archon factory: {text.split('.')[0]}"[:100]],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        gh("api", "-X", "POST", f"repos/{a.repo}/issues/{a.issue}/labels", "-f", f"labels[]={name}")
    for name in remove:
        subprocess.run(["gh", "api", "-X", "DELETE", f"repos/{a.repo}/issues/{a.issue}/labels/{urllib.parse.quote(name, safe='')}"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(json.dumps({"ok": True, "state": a.state, "label": STATES[a.state][0], "added": add, "removed": remove}))
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Steps of the tools-handoff workflow (.archon/workflows/tools-handoff):
find the factory PR of an issue, wait for its CI and Pages preview, check its
commits, and name the tools it touches. Prints one JSON object on stdout
(the node's output); progress goes to stderr. Uses `gh` (GH_TOKEN).

    python3 .archon/scripts/factory_pr.py find    --repo owner/name --issue N
    python3 .archon/scripts/factory_pr.py wait    --repo owner/name --pr N [--timeout-min 90]
    python3 .archon/scripts/factory_pr.py commits --repo owner/name --pr N [--login ebirn-machine]
    python3 .archon/scripts/factory_pr.py tools   --repo owner/name --pr N
    python3 .archon/scripts/factory_pr.py verdict --repo owner/name --pr N --ci S --preview S --smoke B --commits B
"""

from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import time

MARKER = "<!-- oe1ebg-pages-preview -->"  # scripts/pages_comment.py
PREVIEW_BOT = "github-actions[bot]"
GATE = "ci-result"  # the required check of main (ci.yml)
# What a change to shared code affects: every tool that loads it.
ALL_TOOLS = ["confirm", "notfunk", "netlog", "adif", "sota-alerts", "wavelog-import"]


def log(*a) -> None:
    print(*a, file=sys.stderr, flush=True)


# All factories act as ebirn-machine: the global token wins over the checkout's.
if os.environ.get("FACTORY_GH_TOKEN"):
    os.environ["GH_TOKEN"] = os.environ["FACTORY_GH_TOKEN"]


def gh_json(*args: str):
    r = subprocess.run(["gh", *args], text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode:
        raise RuntimeError(re.sub(r"\s+", " ", r.stderr.strip())[:300])
    return json.loads(r.stdout or "null")


# ---------- pure parts (tests/factory.test.mjs) ----------

def preview_state(comments: list[dict], sha: str) -> tuple[str, str]:
    """The sticky preview comment's state for this head commit:
    (published | build-failed | full | error | pending, url)."""
    short = sha[:7]
    for c in comments:
        user = (c.get("user") or {}).get("login")
        text = c.get("body") or ""
        if user != PREVIEW_BOT or not text.startswith(MARKER):
            continue
        m = re.search(r"https?://\S+/pr/\d+/", text)
        url = m.group(0) if m else ""
        if f"Preview of {short}:" in text:
            return "published", url
        if f"The build of {short} failed" in text:
            return "build-failed", url
        if f"No preview of {short}:" in text:
            return "full", url
        if f"The preview of {short} could not" in text:
            return "error", url
        return "pending", url
    return "pending", ""


def ci_state(check_runs: list[dict]) -> str:
    """success | failure | pending, from the gate check of one commit."""
    runs = [r for r in check_runs if r.get("name") == GATE]
    if not runs:
        return "pending"
    latest = max(runs, key=lambda r: r.get("started_at") or "")
    if latest.get("status") != "completed":
        return "pending"
    return "success" if latest.get("conclusion") == "success" else "failure"


def affected_tools(files: list[str]) -> list[str]:
    """The tools whose pages a change can affect, in ALL_TOOLS order."""
    hit: set[str] = set()
    for f in files:
        m = re.match(r"tools/([^/]+)/", f)
        if m and m.group(1) == "shared":
            hit.update(ALL_TOOLS)
        elif m and m.group(1) in ALL_TOOLS:
            hit.add(m.group(1))
        elif f.startswith(("docs/", "deploy/", "scripts/build_site", "data-src/")):
            hit.update(ALL_TOOLS)
    return [t for t in ALL_TOOLS if t in hit]


def bad_commits(commits: list[dict], login: str) -> list[str]:
    """Commits not authored by `login` or without a verified signature."""
    bad = []
    for c in commits:
        author = (c.get("author") or {}).get("login")
        verified = ((c.get("commit") or {}).get("verification") or {}).get("verified")
        if author != login or not verified:
            msg = ((c.get("commit") or {}).get("message") or "").split("\n")[0][:80]
            bad.append(f"{(c.get('sha') or '')[:7]} {msg} (author {author or '?'}, verified {str(bool(verified)).lower()})")
    return bad


def verdict(ci: str, preview: str, smoke: bool, commits: bool) -> tuple[bool, list[str]]:
    """Ready for review only when every check passed; else the reasons."""
    reasons = []
    if ci != "success":
        reasons.append(f"CI gate ci-result: {ci}")
    if preview != "published":
        reasons.append(f"Pages preview: {preview}")
    elif not smoke:
        reasons.append("smoke test of the preview failed")
    if not commits:
        reasons.append("a commit is not authored or not signed (verified) by ebirn-machine")
    return not reasons, reasons


def closes(pr: dict, issue: int) -> bool:
    refs = pr.get("closingIssuesReferences") or []
    if any(r.get("number") == issue for r in refs):
        return True
    return re.search(rf"(?i)\b(fix(e[sd])?|close[sd]?|resolve[sd]?)\s+#{issue}\b", pr.get("body") or "") is not None


# ---------- steps ----------

def cmd_find(a) -> dict:
    prs = gh_json("pr", "list", "--repo", a.repo, "--state", "open", "--limit", "100",
                  "--json", "number,headRefOid,author,isDraft,body,closingIssuesReferences,url")
    mine = [p for p in prs if closes(p, a.issue)]
    if not mine:
        return {"ok": False, "reason": f"no open pull request closes #{a.issue}", "pr": 0, "sha": "", "url": ""}
    p = max(mine, key=lambda p: p["number"])
    return {"ok": True, "reason": "", "pr": p["number"], "sha": p["headRefOid"], "url": p["url"],
            "author": (p.get("author") or {}).get("login", ""), "draft": p.get("isDraft", False)}


def cmd_wait(a) -> dict:
    deadline = time.monotonic() + a.timeout_min * 60
    sha = ""
    ci = preview = "pending"
    url = ""
    while True:
        head = gh_json("pr", "view", str(a.pr), "--repo", a.repo, "--json", "headRefOid,state")
        if head["state"] != "OPEN":
            return {"ci": "closed", "preview": "closed", "url": url, "sha": head["headRefOid"]}
        if head["headRefOid"] != sha:
            sha = head["headRefOid"]
            log(f"head {sha[:7]}: waiting for {GATE} and the preview")
        runs = gh_json("api", f"repos/{a.repo}/commits/{sha}/check-runs?per_page=100").get("check_runs", [])
        ci = ci_state(runs)
        if ci == "pending" and not any(r.get("name") == GATE for r in runs):
            # a branch from before the gate job: the ci.yml run's own conclusion
            wf = gh_json("run", "list", "--repo", a.repo, "--workflow", "ci.yml", "--commit", sha,
                         "--json", "status,conclusion", "--limit", "1")
            if wf and wf[0]["status"] == "completed":
                ci = "success" if wf[0]["conclusion"] == "success" else "failure"
        comments = gh_json("api", f"repos/{a.repo}/issues/{a.pr}/comments?per_page=100")
        preview, url = preview_state(comments, sha)
        if ci != "pending" and preview != "pending":
            return {"ci": ci, "preview": preview, "url": url, "sha": sha}
        if ci == "failure":
            # a red gate needs the owner or another round; no need to wait for Pages
            return {"ci": ci, "preview": preview, "url": url, "sha": sha}
        if time.monotonic() > deadline:
            return {"ci": "timeout" if ci == "pending" else ci,
                    "preview": "timeout" if preview == "pending" else preview, "url": url, "sha": sha}
        time.sleep(a.interval)


def cmd_commits(a) -> dict:
    commits = gh_json("api", f"repos/{a.repo}/pulls/{a.pr}/commits?per_page=100")
    bad = bad_commits(commits, a.login)
    return {"ok": not bad, "count": len(commits), "bad": bad}


def cmd_tools(a) -> dict:
    files = gh_json("api", f"repos/{a.repo}/pulls/{a.pr}/files?per_page=100")
    return {"tools": affected_tools([f["filename"] for f in files])}


def cmd_verdict(a) -> dict:
    ready, reasons = verdict(a.ci, a.preview, a.smoke == "true", a.commits == "true")
    marked = False
    if ready:
        pr = gh_json("pr", "view", str(a.pr), "--repo", a.repo, "--json", "isDraft")
        if pr.get("isDraft"):
            r = subprocess.run(["gh", "pr", "ready", str(a.pr), "--repo", a.repo], stdout=sys.stderr, stderr=sys.stderr)
            marked = r.returncode == 0
    return {"ready": ready, "reasons": reasons, "detail": "; ".join(reasons), "marked_ready": marked}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("find", "wait", "commits", "tools", "verdict"):
        p = sub.add_parser(name)
        p.add_argument("--repo", required=True)
        if name == "find":
            p.add_argument("--issue", type=int, required=True)
        else:
            p.add_argument("--pr", type=int, required=True)
        if name == "wait":
            p.add_argument("--timeout-min", type=float, default=90)
            p.add_argument("--interval", type=float, default=30)
        if name == "commits":
            p.add_argument("--login", default="ebirn-machine")
        if name == "verdict":
            p.add_argument("--ci", required=True)
            p.add_argument("--preview", required=True)
            p.add_argument("--smoke", choices=["true", "false"], required=True)
            p.add_argument("--commits", choices=["true", "false"], required=True)
    a = ap.parse_args(argv)
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", a.repo):
        raise SystemExit("bad --repo")
    out = {"find": cmd_find, "wait": cmd_wait, "commits": cmd_commits, "tools": cmd_tools, "verdict": cmd_verdict}[a.cmd](a)
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())

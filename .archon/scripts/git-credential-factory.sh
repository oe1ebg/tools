#!/bin/sh
# Git credential helper of Archon run worktrees (set by worktree-identity.sh):
# github.com pushes act as ebirn-machine. The token is FACTORY_GH_TOKEN in
# ${ARCHON_HOME:-~/.archon}/.env (all factories), else GH_TOKEN in the
# registered checkout's .archon/.env (this repository only). Answers `get`
# only; never stores or erases anything.
[ "${1:-}" = get ] || exit 0
host=""
while IFS='=' read -r key value; do
  [ -z "$key" ] && break
  [ "$key" = host ] && host=$value
done
[ "$host" = github.com ] || exit 0
read_env() { [ -r "$1" ] && sed -n "s/^$2=//p" "$1" | tail -1; }
token=$(read_env "${ARCHON_HOME:-$HOME/.archon}/.env" FACTORY_GH_TOKEN)
if [ -z "$token" ]; then
  common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
  token=$(read_env "$(dirname "$common")/.archon/.env" GH_TOKEN)
fi
[ -n "$token" ] || exit 0
printf 'username=x-access-token\npassword=%s\n' "$token"

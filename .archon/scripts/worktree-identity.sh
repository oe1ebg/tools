#!/bin/sh
# Archon worktree.postCreate hook (.archon/config.yaml): commits in a run
# worktree are authored and signed by the ebirn-machine account, never by
# the owner, and pushes to github.com use ebirn-machine's token. The identity comes from FACTORY_SIGNING_CONFIG (~/.archon/.env),
# a JSON file with name, email, private_key and allowed_signers. It is set
# with `git config --worktree`, so the owner's checkout keeps its own identity.
set -eu

fail() { echo "worktree-identity: $1" >&2; exit 1; }

: "${FACTORY_SIGNING_CONFIG:?FACTORY_SIGNING_CONFIG is not set (see ~/.archon/.env)}"
[ -r "$FACTORY_SIGNING_CONFIG" ] || fail "cannot read FACTORY_SIGNING_CONFIG"

field() { python3 -c 'import json, sys; print(json.load(open(sys.argv[1]))[sys.argv[2]])' "$FACTORY_SIGNING_CONFIG" "$1"; }

if [ "$(git rev-parse --absolute-git-dir)" = "$(git rev-parse --path-format=absolute --git-common-dir)" ]; then
  fail "not in a linked worktree: refusing to change the identity of the main checkout"
fi
# Only Archon's run worktrees, never one the owner made by hand.
workspaces=$(cd "${ARCHON_HOME:-$HOME/.archon}/workspaces" 2>/dev/null && pwd -P) \
  || fail "no Archon workspaces directory"
top=$(cd "$(git rev-parse --show-toplevel)" && pwd -P)
case "$top/" in
  "$workspaces"/*) ;;
  *) fail "not an Archon run worktree: refusing to change the identity" ;;
esac

name=$(field name)
email=$(field email)
key=$(field private_key)
allowed=$(field allowed_signers)

case "$email" in
  *+ebirn-machine@users.noreply.github.com) ;;
  *) fail "the signing identity is not the ebirn-machine account" ;;
esac
python3 -c 'import os, stat, sys; sys.exit(stat.S_IMODE(os.stat(sys.argv[1]).st_mode) != 0o600)' "$key" \
  || fail "the automation key permissions are not 600"
human=$(git config --global --get user.signingkey || true)
case "$human" in
  "$key" | "$key.pub") fail "the automation key is the owner's signing key" ;;
esac

# The only write to the shared .git/config. Worktrees created together race
# for its lock, so write only when it is unset and retry a lost race.
if [ "$(git config --get extensions.worktreeConfig || true)" != true ]; then
  for _ in 1 2 3 4 5; do git config extensions.worktreeConfig true && break; sleep 1; done
  [ "$(git config --get extensions.worktreeConfig)" = true ] || fail "cannot enable extensions.worktreeConfig"
fi
git config --worktree user.name "$name"
git config --worktree user.email "$email"
git config --worktree gpg.format ssh
git config --worktree gpg.ssh.program ssh-keygen
git config --worktree gpg.ssh.allowedSignersFile "$allowed"
git config --worktree user.signingkey "$key"
git config --worktree commit.gpgsign true
git config --worktree tag.gpgsign true

# Pushes to github.com act as ebirn-machine too: this worktree's credential
# helpers are replaced by git-credential-factory.sh (an empty value resets the
# list read from the global config, the owner's gh login).
helper="$(git rev-parse --show-toplevel)/.archon/scripts/git-credential-factory.sh"
# Git keeps one list of helpers in config order, so both resets come first.
git config --worktree --unset-all credential.helper 2>/dev/null || true
git config --worktree --unset-all credential.https://github.com.helper 2>/dev/null || true
git config --worktree --add credential.helper ""
git config --worktree --add credential.https://github.com.helper ""
git config --worktree --add credential.https://github.com.helper "!sh '$helper'"

# Prove it: sign an unreferenced commit and check its signer.
probe=$(git commit-tree -S -m "signing probe" "HEAD^{tree}")
[ "$(git log -1 --format=%G?/%GS "$probe")" = "G/$email" ] \
  || fail "the signing probe is not signed by the automation identity"
echo "worktree-identity: commits are signed as $email" >&2

#!/bin/bash
# fuse.sh <name> [branch ...]: a copy of the game with our work AND the land session's in one, to see and test the two together. wip/joined + the branches given (your own) + the newest state of
# origin/claude/wonderful-meitner-33uooz. Known clashes resolve themselves (git remembers them: rerere); what is not known is named, and left for you to resolve there (both sides kept, then `git commit --no-edit`).
# The copy is $S/wt/fused-<name>. It is for looking: NOTHING is merged from it into a branch of ours, and it is not sent to GitHub. A mend that only makes sense once the two are one goes into $S/fused/<nn>-<what>.patch
# (git format-patch -1 --stdout > ...): every later fusing lays those on by itself. A mend that holds without their work too goes into your own branch.
set -e
S=/tmp/claude-0/s/191717298338/scratchpad; T=origin/claude/wonderful-meitner-33uooz; R=/home/user/Seventy_Steps
[ -n "$1" ] || { sed -n 2,6p "$0"; exit 2; }
n="fused-$1"; shift
cd $R; git fetch -q origin claude/wonderful-meitner-33uooz || echo "(no fetch: their last known state)"
[ -d "$S/wt/$n" ] || $S/bin/wt.sh "$n" wip/joined
cd "$S/wt/$n"
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "$S/wt/$n holds work that is not committed: look at it first"; exit 1; }
[ "$(git rev-parse --abbrev-ref HEAD)" = "wip/$n" ] || { echo "not on wip/$n"; exit 1; }
git reset -q --hard wip/joined
for b in "$@" $T; do
  if ! git merge -q --no-edit "$b" > "$S/fused/$n.log" 2>&1; then
    left=$(git diff --name-only --diff-filter=U)
    [ -z "$left" ] || { echo "merging $b: still to resolve by hand in $S/wt/$n:"; echo "$left"; exit 1; }
    git commit -q --no-edit
  fi
done
for p in $(ls $S/fused/*.patch 2>/dev/null | sort); do
  git am -3 -q "$p" > "$S/fused/$n.log" 2>&1 || { git am --abort; echo "this mend no longer fits, look at it: $p"; }
done
echo "$S/wt/$n: wip/joined + $* + theirs ($(git log -1 --format='%h of %cd' --date=format:'%d %H:%M' $T)), $(ls $S/fused/*.patch 2>/dev/null | wc -l) mends laid on"

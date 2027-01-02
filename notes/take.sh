#!/bin/bash
# take.sh <branch>...: merges each into the tree; clashes are settled word by word; stops at one that is not
S=/tmp/claude-0/s/642189531854/scratchpad; cd ${TREE:-/home/user/Seventy_Steps}
fin(){ git diff --check | grep -q "conflict marker" && { echo "MARKERS LEFT"; git diff --name-only --diff-filter=U; return 1; }; git add -A -- $(git diff --name-only --diff-filter=U) 2>/dev/null; git commit -q --no-edit; }
[ -f .git/MERGE_HEAD ] && { fin || exit 1; }
for b in "$@"; do echo "== $b"; git merge --no-edit -q $b 2>&1 | grep CONFLICT; u=$(git diff --name-only --diff-filter=U); [ -z "$u" ] && continue
  [ -n "$(echo "$u" | grep plant_studio.mjs)" ] && python3 -W ignore $S/flags.py
  python3 $S/words3.py $(echo "$u" | grep -v plant_studio.mjs) ; fin || exit 1; done; git log -1 --format='%h %s'

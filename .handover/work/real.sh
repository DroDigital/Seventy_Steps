#!/bin/bash
# real.sh: commits everything staged and changed with $S/msg.txt and pushes it, in one go under the saver's lock, so that no autosave gets between.
# It refuses while a dressed model in the workshop is newer than the repository's (its picture may be there already, and the two would not fit).
S=/tmp/claude-0/s/094454384426/scratchpad; cd /home/user/Seventy_Steps
exec 9> $S/work/git.lock; flock 9
for f in $S/worn/*.s7m; do n=$(basename $f); cmp -s $f public/creatures/models/$n || { echo "NOT COMMITTED: $n in the workshop differs from the repository's (the saver brings it a minute after it was written)"; exit 1; }; done
git add -u && git add tools docs src tests desktop || exit 1
python3 $S/work/unworn.py 2>/dev/null | xargs -r git rm -q --cached --  # (pictures of another size that an earlier dressing left)
t=$(git write-tree); wrong=$(cd /tmp; python3 -I $S/work/sizecheck.py $t 2>&1 | tail -n 3); case "$wrong" in *"wrong 0"*) ;; *) echo "NOT COMMITTED: $wrong"; exit 1;; esac
git diff --cached --quiet && { echo "NOTHING TO COMMIT: an autosave has it already"; exit 1; }
git commit -q -F $S/msg.txt && git push -q origin claude/kind-ride-g9c29y 2>&1 | tail -n 2
git log -1 --format='%H %s'; git status -sb | head -1

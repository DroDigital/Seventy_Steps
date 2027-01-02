#!/bin/bash
# real.sh: commits everything staged and changed with $S/msg.txt and pushes it, in one go under the saver's lock, so that no autosave gets between
S=/tmp/claude-0/s/094454384426/scratchpad; cd /home/user/Seventy_Steps
exec 9> $S/work/git.lock; flock 9
git add -u && git add tools docs src tests desktop && git commit -q -F $S/msg.txt && git push -q origin claude/kind-ride-g9c29y 2>&1 | tail -n 2
git log -1 --format='%H %s'; git status -sb | head -1

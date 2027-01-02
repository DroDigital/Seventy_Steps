#!/bin/bash
# save.sh <id> <message>
cd $S/wt/design
for i in 1 2 3 4 5 6 7 8; do
 git add docs/places/$1.md && git commit -q -m "$2

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01U2DbPiifAwPNomZvgKZg69" -- docs/places/$1.md && break
 sleep 5
done
git log --oneline -1 -- docs/places/$1.md

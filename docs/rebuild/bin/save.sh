#!/bin/bash
# save.sh "<message>": the state of the books, plans, needs and records into the job's branch, committed and pushed
S=$S; R=/home/user/Seventy_Steps; cd $R || exit 1
mkdir -p docs/rebuild/places docs/rebuild/needs docs/rebuild/plans_json docs/rebuild/plans/{castles,houses,five,hills}
cp $S/wt/design/docs/places/*.md docs/rebuild/places/ 2>/dev/null; cp $S/assets/needs/*.json docs/rebuild/needs/ 2>/dev/null; cp $S/plans/*.json docs/rebuild/plans_json/ 2>/dev/null
cp $S/work/d5/plans/*.py $S/work/d5/books/*.md docs/rebuild/plans/castles/ 2>/dev/null; cp $S/plans_houses/*.py $S/plans_houses/*.in docs/rebuild/plans/houses/ 2>/dev/null
find $S/work/five $S/work/hills -maxdepth 1 -type f \( -name '*.py' -o -name '*.md' -o -name '*.in' \) -size -200k | while read f; do d=$(basename $(dirname $f)); cp $f docs/rebuild/plans/$d/; done
for g in city elder depths dream outside; do [ -d $S/work/$g ] && mkdir -p docs/rebuild/plans/$g && find $S/work/$g -maxdepth 1 -type f \( -name '*.py' -o -name '*.md' \) -size -200k -exec cp {} docs/rebuild/plans/$g/ \; ; done
find docs/rebuild -name '__pycache__' -prune -exec rm -rf {} \;
grep -rl "$S" docs/rebuild 2>/dev/null | xargs -r sed -i "s#$S#\$S#g"
if grep -rnil 'contact\.dro\|icloud' docs/rebuild; then echo "PRIVATE WORD FOUND: not saved"; exit 2; fi
git add docs/rebuild; git diff --cached --quiet && { echo "nothing new"; exit 0; }
git commit -q -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01U2DbPiifAwPNomZvgKZg69"
for i in 1 2 3 4; do git push -q -u origin claude/busy-ritchie-urt4uf 2>/dev/null && break; sleep $((i*4)); done
git log --oneline -1; git status -sb | head -1

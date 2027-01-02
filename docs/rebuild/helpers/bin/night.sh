#!/bin/bash
# night.sh: uses the hours in which the usage limit keeps every hand silent. Started once in the evening; it waits until no hand has written a line for five minutes, then does one piece of work after another that needs
# the machine and nobody's thought, and leaves off (between two pieces) as soon as a hand writes again. What it found: $S/night/REPORT.md.
S=/tmp/claude-0/s/191717298338/scratchpad; R=/root/.claude/projects/-home-user-Seventy-Steps/5b15dc53-1b92-520d-99e8-3aaddad726a3/subagents/workflows
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
say() { echo "$(date -u +%H:%M:%S) $*" | tee -a $S/night/REPORT.md; }
silent() { [ -z "$(find $R -name 'agent-*.jsonl' -mmin -$1 2>/dev/null | head -1)" ]; }
echo $$ > $S/night.pid; say "the night shift waits"
until silent 5; do sleep 30; done; say "nobody writes: to work"
# what a hand left running of its own goes on; only what is mine is begun here
pictures() {
  (cd $S/wt/fused-lead && setsid nohup node $S/finish/serve.mjs $S/wt/fused-lead 5195 > $S/fused/serve.log 2>&1 &)
  for i in $(seq 60); do curl -s -o /dev/null --max-time 60 http://localhost:5195/tools/pois/studio.html && break; sleep 1; done
  $S/fused/pictures.sh lantern1 6 --light lantern -- arkham:wall:drystone:2 arkham:grave:round:5 dunwich:fence:rail:3 vermont:rock:boulder:30
  silent 2 && $S/fused/pictures.sh lantern2 7 --light lantern -- dreamlands:ruin:arch:9 mountains:rock:shard:40 innsmouth:log:plain:12 dunwich:monolith:menhir:20
  silent 2 && $S/fused/pictures.sh moon1 9 --light moon --hour 0.93 -- arkham:wall:drystone:2 dreamlands:ruin:arch:9 mountains:rock:shard:40 vermont:rock:boulder:30
  pkill -f "serve.mjs $S/wt/fused-lead 5195"; say "pictures of the joined game: $(ls $S/shots/fusion/first/*.png 2>/dev/null | wc -l) sheets; shader errors $(grep -c 'Shader Error' $S/fused/serve.log)"
}
# the whole everyday suite over a branch as it stands, in a copy of its own, four parts one after the other so that it can leave off between them
suite() {
  local b=$1 w=$S/night/copy; say "suite of wip/$b at $(git -C /home/user/Seventy_Steps rev-parse --short wip/$b)"
  [ -d $w ] || git -C /home/user/Seventy_Steps worktree add -q --detach $w wip/$b; git -C $w checkout -q --detach wip/$b && git -C $w clean -fdq
  (cd $w && npm ci --no-audit --no-fund > $S/night/$b.ci.log 2>&1); (cd $w && npx tsc --noEmit > $S/night/$b.tsc.log 2>&1; echo "tsc $?" >> $S/night/$b.tsc.log); say "$b tsc: $(tail -1 $S/night/$b.tsc.log), $(grep -c 'error TS' $S/night/$b.tsc.log) errors"
  (cd $w && npm run -s check:shell > $S/night/$b.shell.log 2>&1; echo "shell $?" >> $S/night/$b.shell.log); say "$b $(tail -1 $S/night/$b.shell.log)"
  for part in 1 2 3 4 5 6; do
    silent 2 || { say "somebody writes: left off before part $part of $b"; return 1; }
    (cd $w && nice -n 5 timeout 2400 npx vitest run --shard=$part/6 > $S/night/$b.$part.log 2>&1); say "$b part $part: $(grep -E '^ *(Test Files|Tests) ' $S/night/$b.$part.log | sed 's/ \+/ /g' | tr '\n' ';')"
    grep -E "^ *(FAIL|×) " $S/night/$b.$part.log | sort -u | head -20 | sed 's/^/    /' >> $S/night/REPORT.md
  done
}
pictures
for b in places finish items; do silent 2 && suite $b; done
say "the night shift ends"; rm -f $S/night.pid

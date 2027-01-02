#!/bin/bash
# the covering tests of the runtime's changes, one worker, in lots
cd /home/user/Seventy_Steps; L=/tmp/claude-0/s/094454384426/scratchpad/work/logs; : > $L/cover.txt
lot() { n=$1; shift; f=(); for t in "$@"; do [ -f tests/$t.test.ts ] && f+=(tests/$t.test.ts) || echo "no tests/$t.test.ts" >> $L/cover.txt; done
  nice -n 4 npx vitest run --maxWorkers=1 --testTimeout=120000 "${f[@]}" > $L/cover_$n.log 2>&1; echo "lot $n: exit $? $(date -u +%H:%M:%S) $(grep -E '^ *(Test Files|Tests)' $L/cover_$n.log | tr '\n' ' ')" >> $L/cover.txt; }
lot 0 picturesAhead beastStage bestiary bossArrival showcaseWebGL figuresWebGL figureModels figureSkin spriteTone
lot 1 bossCombatSides ghatanothoa blowLands matchFlame modelHusk rigLamps colossusStoop
lot 2 playerFooting creatureShadows creatureEchoes azathothRedesign kneelTravel mountStep playerTransitions snowPrints umrAtTawil zannWindow colossusFur
nice -n 4 npx tsc --noEmit > $L/cover_tsc.log 2>&1; echo "tsc: exit $?" >> $L/cover.txt
nice -n 4 npm run check:shell > $L/cover_shell.log 2>&1; echo "shell: exit $?" >> $L/cover.txt
echo "done $(date -u +%H:%M:%S)" >> $L/cover.txt

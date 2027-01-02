#!/bin/bash
cd /home/user/Seventy_Steps; L=/tmp/claude-0/s/094454384426/scratchpad/work/logs; : > $L/cover2.txt
lot() { n=$1; shift; f=(); for t in "$@"; do f+=(tests/$t.test.ts); done
  nice -n 4 npx vitest run --maxWorkers=1 --testTimeout=180000 "${f[@]}" > $L/cover2_$n.log 2>&1; echo "lot $n: exit $? $(date -u +%H:%M:%S) $(grep -E '^ *(Test Files|Tests)' $L/cover2_$n.log | tr '\n' ' ')" >> $L/cover2.txt; }
lot 0 headCreatureModels bossWeight highPriestBodies hurtShapes modelRootHeights wingbeats zkaubaBodies nyarlathotepBodies
rm -f tests/headCreatureModels.test.ts
lot 1 modelDrape modelDrapeBuilt modelWhole modelSelfHit modelFarPages
lot 2 figuresWebGL
echo "done $(date -u +%H:%M:%S)" >> $L/cover2.txt

#!/bin/bash
# the new Gnoph-keh's rows of frames, tried up to four times (the browser dies when memory is short), only what is still missing
S=/tmp/claude-0/s/094454384426/scratchpad; export PLAYWRIGHT_MODULE="$(cd /home/user/Seventy_Steps; node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
for t in 1 2 3 4; do
  J=""
  for j in $(cat $S/work/gk_jobs.txt); do
    k=${j%%:*}; r=${j#*:}; n=${r%%:*}; r=${r#*:}; f=${r%%:*}; v=${r#*:}; last=$(printf '%03d' ${f##*,})
    [ -s $S/shots/gk/new/${k}_${n}_${v}_$last.png ] || J="$J $j"
  done
  [ -z "$J" ] && break
  echo "$(date -u +%H:%M) try $t:$J" >> $S/work/logs/gk_rows_new.log
  MODELS=$S/worn timeout 1500 $S/work/slot.sh node $S/work/rows.mjs $S/shots/gk/new gnoph_keh rows "${J# }" --alone --scale 1.6 --zoom 1 --dist 5.4 --url http://127.0.0.1:5175 >> $S/work/logs/gk_rows_new.log 2>&1
done
echo "$(date -u +%H:%M) end" >> $S/work/logs/gk_rows_new.log

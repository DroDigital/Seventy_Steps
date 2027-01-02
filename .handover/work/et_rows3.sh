#!/bin/bash
# the Elder Thing's rows of frames, new (5177) and old (5176), only what is still missing
S=/tmp/claude-0/s/094454384426/scratchpad; export PLAYWRIGHT_MODULE="$(cd /home/user/Seventy_Steps; node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
JOBS="clip:idle:0,40,80,120,160,200:q34 clip:walk:0,7,14,21,28,35:q34 clip:elder_stride:0,7,14,21,28,35:q34 clip:elder_stride_2:0,14,28,42,56,69:q34 clip:elder_radiate:0,15,30,45,60,75:front clip:elder_pipe:0,20,40,60,80,103:front clip:elder_whip:0,10,20,30,40,49:q34 clip:death:0,16,32,48,64,79:q34"
side=$1; port=$2; ts="1 2 3"; for t in $ts; do J=""
  for j in $JOBS; do k=${j%%:*}; r=${j#*:}; n=${r%%:*}; r=${r#*:}; f=${r%%:*}; v=${r#*:}; last=$(printf '%03d' ${f##*,}); [ -s $S/shots/et/$side/${k}_${n}_${v}_$last.png ] || J="$J $j"; done
  [ -z "$J" ] && break
  [ $side = new ] && export MODELS=$S/worn
  echo "$(date -u +%H:%M) $side try $t:$J"
  $S/work/slot3.sh timeout 1500 node $S/work/rows.mjs $S/shots/et/$side elder_thing rows "${J# }" --alone --scale 1.6 --zoom 1 --dist 5.0 --light lantern --url http://127.0.0.1:$port
done; echo "$(date -u +%H:%M) $side end"

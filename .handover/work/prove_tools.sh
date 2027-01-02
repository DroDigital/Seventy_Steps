#!/bin/bash
# dresses a few creatures again with the tools as they are now, elsewhere, and says whether model and pictures are the same as those in worn/ and public/
S=/tmp/claude-0/s/094454384426/scratchpad; T=$S/work/t_out; rm -rf $T; mkdir -p $T; : > $S/work/prove.log
cd /home/user/Seventy_Steps
for id in "$@"; do
  while [ "$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)" -lt 4200 ]; do sleep 5; done
  t=$(date +%s); nice -n 10 python3 -I $S/work/wear_quick.py $id --from $S/bare --out $T > $S/work/logs/prove_$id.log 2>&1 || { echo "$id FAILED $(tail -n 1 $S/work/logs/prove_$id.log)" >> $S/work/prove.log; continue; }
  m=$(cmp -s $T/$id.s7m $S/worn/$id.s7m && echo same || echo OTHER)
  p=""; for f in $T/textures/*.jpg; do cmp -s $f public/creatures/textures/$(basename $f) || p="$p $(basename $f)"; done
  echo "$id: model $m; pictures $(ls $T/textures | wc -l), other:${p:- none}; $(( $(date +%s) - t )) s" >> $S/work/prove.log; rm -f $T/textures/*.jpg
done
echo done >> $S/work/prove.log

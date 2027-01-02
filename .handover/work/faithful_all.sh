#!/bin/bash
# every dressed creature compared with its originals, one at a time, when there is memory for it; results in work/faithful/<asset>.txt (kept while newer than the model)
S=/tmp/claude-0/s/094454384426/scratchpad; mkdir -p $S/work/faithful; cd /tmp
for f in ${@:-$(ls $S/worn/*.s7m)}; do
  n=$(basename $f .s7m); o=$S/work/faithful/$n.txt
  [ -s $o ] && [ $o -nt $S/worn/$n.s7m ] && continue
  while [ $(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo) -lt 5000 ]; do sleep 6; done
  timeout 900 nice -n 10 python3 -I $S/work/faithful.py --say 10 $n > $o.new 2> $o.err; [ -s $o.new ] && mv $o.new $o; [ -s $o.err ] || rm -f $o.err
done; echo done > $S/work/faithful/_done

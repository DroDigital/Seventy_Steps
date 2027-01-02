#!/bin/bash
# prof.sh <id>: dresses one creature into a folder of its own under py-spy and says where the time went
S=/tmp/claude-0/s/094454384426/scratchpad; cd /home/user/Seventy_Steps/tools/creatures; mkdir -p $S/work/prof
py-spy record -r 10 -f raw -o $S/work/logs/prof_$1.txt -- python3 -I wear.py $1 --from $S/bare --out $S/work/prof 2>&1 | grep -v "py-spy" | tail -1 | cut -c1-400
python3 -I - $S/work/logs/prof_$1.txt <<'P'
import sys, collections
incl=collections.Counter(); tot=0
for l in open(sys.argv[1]):
    st,n=l.rsplit(' ',1); n=int(n)
    if 'MainThread' not in st and '<module>' not in st: continue
    tot+=n
    for f in set(st.split(';')): incl[f]+=n
for f,n in incl.most_common(34): print(f'{100*n/tot:5.0f}% {f[:90]}')
P

#!/bin/bash
# run.sh <procs> <id>...: wear.py over many creatures, from the bare models into worn/; the last line of each to run.log
S=/tmp/claude-0/s/094454384426/scratchpad; P=$1; shift
one() { cd /home/user/Seventy_Steps/tools/creatures; o=$(python3 -I wear.py $1 --from $S/bare --out $S/worn 2>&1 | grep -v Warning | tail -2 | tr '\n' ' ' | cut -c1-520); echo "$o"; }
export -f one; export S
printf "%s\n" "$@" | xargs -P $P -I{} bash -c "one {}" | tee -a $S/work/run_all.log

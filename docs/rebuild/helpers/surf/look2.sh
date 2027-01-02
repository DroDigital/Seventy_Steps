#!/bin/bash
# look.sh <sheet> [-n] kinds : makes into try/ (not with -n), then sheets of nine
S=$S; export SURFACES_DL=$S/dl/surfaces; T=$S/wt/surfaces/tools/surfaces
out=$1; shift; n=; [ "$1" = -n ] && { n=1; shift; }; ks=(); for a in "$@"; do k=${a%%=*}; ks+=(${k%%\**}); done
[ -z "$n" ] && { nice -n 19 $S/venv/bin/python -I $T/make.py "${ks[@]}" --jobs 1 --out $S/surf/try 2>&1 | tail -40; }
i=0; while [ $# -gt 0 ]; do i=$((i+1)); nice -n 19 $S/venv/bin/python -I $T/see.py $S/surf/$out$i.jpg "${@:1:9}" --pages $S/surf/try --old $S/surf/old; shift $(( $# < 9 ? $# : 9 )); done

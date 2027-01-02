#!/bin/bash
# one line for each thing worth looking at: a runtime look, a dressing that failed or the queue's end, a saver fault, GitHub's tests on $1, an order of mine done
S=/tmp/claude-0/s/094454384426/scratchpad; sha=$1; r=$(wc -l < $S/work/run_q4.log); v=$(wc -l < $S/work/logs/saver.log); d=$(cat $S/runtime/done.log 2>/dev/null | wc -l); ci=0; n=0; declare -A seen
for f in $S/work/logs/*.order; do [ -e $f ] && seen[$f]=1; done
pairs() { for f in $S/gal2/new/*_lantern_play*.png; do b=$(basename $f); b=${b%%_lantern_play*}; ls $S/gal2/old/${b}_lantern_play*.png >/dev/null 2>&1 && echo $b; done | sort -u; }
had=$(pairs)
while true; do
  [ $((n%12)) = 0 ] && { now=$(pairs); more=$(comm -13 <(echo "$had") <(echo "$now")); [ $(wc -w <<< "$more") -ge 4 ] && { echo "old and new photographed: $(tr '\n' ' ' <<< "$more")"; had=$now; }; }
  d2=$(cat $S/runtime/done.log 2>/dev/null | wc -l); [ "$d2" -gt "$d" ] && { echo "runtime: $(tail -n $((d2-d)) $S/runtime/done.log | tr '\n' ';')"; d=$d2; }
  r2=$(wc -l < $S/work/run_q4.log); tail -n $((r2-r)) $S/work/run_q4.log | grep -a "FAILED\|empty" | cut -c1-200; r=$r2
  v2=$(wc -l < $S/work/logs/saver.log); tail -n $((v2-v)) $S/work/logs/saver.log | grep -a "FAULT\|refused\|fail" | cut -c1-200; v=$v2
  for f in $S/work/logs/*.order; do [ -e $f ] && [ -z "${seen[$f]}" ] && { seen[$f]=1; echo "order done: $(basename $f .order): $(tail -n 1 $f | cut -c1-150)"; }; done
  n=$((n+1)); if [ -n "$sha" ] && [ $ci = 0 ] && [ $((n%12)) = 0 ]; then
    a=$(gh api "repos/DroDigital/seventy_steps/commits/$sha/check-runs?per_page=100" --jq '.check_runs[]|"\(.name)=\(.status)=\(.conclusion)"' 2>/dev/null)
    b=$(grep -v "=success$\|=null$\|=skipped$" <<< "$a"); [ -n "$b" ] && [ "$b" != "$old" ] && echo "CI not green: $b"; old=$b
    [ -n "$a" ] && ! grep -q "=queued=\|=in_progress=" <<< "$a" && { echo "CI finished on ${sha:0:8}: $(grep -vc '=success$' <<< "$a") not success"; ci=1; }
  fi
  sleep 5
done

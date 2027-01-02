#!/bin/bash
# mine: for the one who waits on a single small picture (1.3 GB): begins when there is room for it in memory, or when one of the three places of slot.sh is free; never two of these at once.
P=/tmp/claude-0/s/642189531854/scratchpad/.slot
exec 6>${P}_mine; flock 6
for try in $(seq 1 6000); do
  free=$(awk '/MemAvailable/ {print int($2/1024)}' /proc/meminfo)
  if [ $free -gt 2900 ]; then "$@"; exit $?; fi
  for i in 1 2 3; do exec 9>$P$i; if flock -n 9; then "$@"; exit $?; fi; done
  exec 9>&-
  sleep 0.2
done
exit 75

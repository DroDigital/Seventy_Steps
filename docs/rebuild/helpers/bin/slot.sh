#!/bin/bash
# slot.sh <kind> <command ...>: runs the command when one of the few places of its kind is free AND there is memory for it, and gives the place back when it ends.
#   kinds: browser (2 places: anything that opens Chromium), heavy (2 places: vitest over several files, tsc), bake (2 places: tools/props/bake.py with at most 3 jobs, under nice -n 10), blender (1 place), pages (1 place: the making of surfaces' pages, one worker, under nice -n 10)
# The machine has 4 cores: more at once makes every one of them slower than waiting does. The lock is held by the command and all it started, and falls when the last of them ends.
# 2027-01-02: all that the hands start shares 13.4 GB, and the kernel kills the largest browser when that is full (eight times in one evening). So whoever comes waits until there is room for what its kind takes, at most
# twelve minutes; then it goes on, and says so.
S=/tmp/claude-0/s/191717298338/scratchpad
kind=$1; shift
case "$kind" in browser) n=2; need=3000;; heavy) n=2; need=2200;; blender) n=1; need=1800;; pages) n=1; need=1800;; bake) n=2; need=2600;; *) echo "slot.sh: browser, heavy, bake, blender or pages?" >&2; exit 2;; esac
[ $# -gt 0 ] || { echo "slot.sh $kind <command ...>" >&2; exit 2; }
group=/sys/fs/cgroup/memory$(sed -n 's/^[0-9]*:memory://p' /proc/self/cgroup)
left() { # megabytes that are not in use (what the kernel keeps of files counts as free)
  awk -v limit="$(cat "$group/memory.limit_in_bytes" 2>/dev/null || echo 14000000000)" '$1=="total_rss"||$1=="total_shmem"{s+=$2} END{printf "%d", (limit-s)/1048576}' "$group/memory.stat" 2>/dev/null || echo 99999
}
began=$(date +%s)
while :; do
  if [ "$(left)" -lt $need ] && [ $(( $(date +%s) - began )) -lt 720 ]; then sleep 3; continue; fi # (it waits for room without holding a place)
  for i in $(seq 1 $n); do
    exec 9>"$S/slots/$kind.$i"
    if flock -n 9; then
      waited=$(( $(date +%s) - began )); [ $waited -gt 5 ] && echo "slot.sh: waited $waited s for a $kind; $(left) MB free" >&2
      "$@" # it holds the lock too: a browser left over by a killed run still counts as one
      code=$?
      exec 9>&-
      exit $code
    fi
    exec 9>&-
  done
  sleep 1
done

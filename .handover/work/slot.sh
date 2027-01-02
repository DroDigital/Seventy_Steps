#!/bin/bash
free_mb() {  # what the shells' own memory group has left (its limit is under the machine's): what counts, or the kernel kills the largest
  C=/sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
  awk -v lim="$(cat $C/memory.limit_in_bytes)" '/^total_rss |^total_shmem /{s+=$2} END{print int((lim-s)/1048576)}' $C/memory.stat
}
# slot.sh <command...>: runs a command that opens a browser; at most two such at once on this machine
L=/tmp/claude-0/s/094454384426/scratchpad/work
while true; do
  if [ -f "$L/galjobs/$$.done" ]; then cat "$L/galjobs/$$.done"; exit 0; fi  # another browser of gallery.mjs has carried out this order meanwhile
  for n in 1 2; do
    exec 9>"$L/browser$n.lock"
    if flock -n 9; then
      while [ "$(free_mb)" -lt 4200 ]; do sleep 3; done
      "$@"; exit $?
    fi
  done
  sleep 1
done

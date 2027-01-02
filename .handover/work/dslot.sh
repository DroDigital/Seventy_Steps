#!/bin/bash
free_mb() {  # what the shells' own memory group has left (its limit is under the machine's): what counts, or the kernel kills the largest
  C=/sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3)
  awk -v lim="$(cat $C/memory.limit_in_bytes)" '/^total_rss |^total_shmem /{s+=$2} END{print int((lim-s)/1048576)}' $C/memory.stat
}
# dslot.sh <command...>: runs a dressing (or another job that takes a processor for minutes); at most two such at once on this machine, and not while memory is short.
# A dressing told to write `--out .../worn` writes into a folder of its own meanwhile (since 21:55): two at once took each other's pictures away.
S=/tmp/claude-0/s/094454384426/scratchpad; L=$S/work
[ -s "$L/notice.txt" ] && cat "$L/notice.txt" >&2
own=$L/dout_$$; args=(); last=
for a in "$@"; do
  [ "$last" = --out ] && [ "${a%/}" = "$S/worn" ] && a=$own
  args+=("$a"); last=$a
done
while true; do
  for n in 1 2; do
    exec 8>"$L/dress$n.lock"
    if flock -n 8; then
      while [ "$(free_mb)" -lt 2600 ]; do sleep 3; done
      mkdir -p "$own"
      "${args[@]}"; code=$?
      if [ $code = 0 ]; then
        ls "$own"/textures/*.jpg > /dev/null 2>&1 && mv "$own"/textures/*.jpg /home/user/Seventy_Steps/public/creatures/textures/
        ls "$own"/*.s7m > /dev/null 2>&1 && mv "$own"/*.s7m "$S/worn/"
      fi
      rm -rf "$own"
      exit $code
    fi
  done
  sleep 1
done

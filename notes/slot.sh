#!/bin/bash
# slot: runs a command that draws in software or runs tests while holding one of three places, so that the machine's four cores are not overrun. The whole game in a page
# (tools/*_shots.mjs) is two to four gigabytes, and the container kills what it has no room for: such a run holds two places, and one such run gathers them at a time.
P=/tmp/claude-0/s/642189531854/scratchpad/.slot
case "$*" in
  *_shots.mjs*)
    exec 7>${P}_game; flock 7
    for try in $(seq 1 3000); do
      for i in 1 2 3; do
        exec 9>$P$i
        if flock -n 9; then
          for again in $(seq 1 3000); do
            for k in 1 2 3; do
              [ $k = $i ] && continue
              exec 8>$P$k
              if flock -n 8; then "$@"; exit $?; fi
            done
            sleep 1
          done
        fi
      done
      sleep 1
    done;;
  *)
    for try in $(seq 1 3000); do
      for i in 1 2 3; do
        exec 9>$P$i
        if flock -n 9; then "$@"; exit $?; fi
      done
      sleep 1
    done;;
esac
exit 75

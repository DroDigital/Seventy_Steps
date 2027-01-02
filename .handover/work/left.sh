#!/bin/bash
# left.sh: megabytes the shells' memory group still has
C=/sys/fs/cgroup/memory/$(grep ':memory:' /proc/self/cgroup | cut -d: -f3); awk -v lim="$(cat $C/memory.limit_in_bytes)" '/^total_rss |^total_shmem /{s+=$2} END{print int((lim-s)/1048576)}' $C/memory.stat

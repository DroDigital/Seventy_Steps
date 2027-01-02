#!/bin/bash
# g.sh <git arguments>: git in the repository, never at the same moment as the saver
exec flock /tmp/claude-0/s/094454384426/scratchpad/work/git.lock git -C /home/user/Seventy_Steps "$@"

#!/bin/bash
# t.sh <name> tests... : a run of tests in the background, its result in hz/<name>.log
cd /home/user/Seventy_Steps; n=$1; shift
timeout 900 npx vitest run "$@" 2>&1 | grep -E "×|FAIL|Tests|Error:|Duration|Files|^\s+[-+] " | cut -c1-220 > /tmp/claude-0/s/642189531854/scratchpad/hz/$n.log

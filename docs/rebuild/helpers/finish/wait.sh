#!/bin/bash
# wait.sh <file> <pattern> [seconds]: until the pattern is in the file
for i in $(seq ${3:-110}); do grep -qE "$2" "$1" 2>/dev/null && break; sleep 1; done; cut -c1-900 "$1" | tail -${4:-25}

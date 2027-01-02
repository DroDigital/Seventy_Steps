#!/bin/bash
# wt.sh <name> [base]: a worktree of the repository for one hand, with node_modules of its own (hard links, so vite's cache is its own)
set -e
S=/tmp/claude-0/s/191717298338/scratchpad
cd /home/user/Seventy_Steps
base="${2:-claude/busy-ritchie-urt4uf}"
[ -d "$S/wt/$1" ] && { echo "$S/wt/$1 exists"; exit 0; }
git worktree add -q -b "wip/$1" "$S/wt/$1" "$base"
cp -al node_modules "$S/wt/$1/node_modules"
rm -rf "$S/wt/$1/node_modules/.vite" "$S/wt/$1/node_modules/.vite-temp"
echo "$S/wt/$1 on wip/$1"

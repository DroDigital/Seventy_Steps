#!/bin/bash
# ks.sh <out name> <args...>: a kit studio run on 5182
S=/tmp/claude-0/s/191717298338/scratchpad; o=$1; shift; mkdir -p $S/kitwork/$o
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
cd $S/wt/kit && $S/bin/slot.sh browser node tools/kit_studio.mjs $S/kitwork/$o --url http://127.0.0.1:5182 --count "$@" 2>&1 | tail -40

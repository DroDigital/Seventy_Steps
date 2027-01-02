#!/bin/bash
# ks.sh <out name> <args...>: a kit studio run on 5182
S=$S; o=$1; shift; mkdir -p $S/kitwork/$o
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
cd $S/wt/kit && $S/bin/slot.sh browser node tools/kit_studio.mjs $S/kitwork/$o --url http://127.0.0.1:5182 --count "$@" 2>&1 | tail -40

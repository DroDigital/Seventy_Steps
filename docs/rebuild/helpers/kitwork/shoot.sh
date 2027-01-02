#!/bin/bash
# shoot.sh <out> args...
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
S=$S
cd $S/wt/kit && $S/bin/slot.sh browser node tools/kit_studio.mjs $S/kitwork/$1 --url http://localhost:5182 "${@:2}" 2>&1 | cut -c1-500

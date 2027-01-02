#!/bin/bash
# newlight.sh: waits until nobody photographs in the studio copy, then gives it the settled light
S=/tmp/claude-0/s/094454384426/scratchpad; A=/home/user/Seventy_Steps; B=/home/user/check_copy
while pgrep -f "gallery.mjs .* 5175 " >/dev/null || pgrep -f "shots.py|pose.*5175" >/dev/null; do sleep 1; done
for f in src/data/creatureFx.ts src/render/spriteTone.ts src/render/models/modelViews.ts; do cp "$A/$f" "$B/$f"; done
touch $S/work/light.txt; date -u +%H:%M:%S

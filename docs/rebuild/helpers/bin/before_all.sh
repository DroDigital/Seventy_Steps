#!/bin/bash
# waits for the photo job that runs, then photographs every arena, then every dungeon's outside and first room, from the game as it was (5174)
S=/tmp/claude-0/s/191717298338/scratchpad
export PLAYWRIGHT_MODULE=/opt/node-tools/node_modules/playwright/index.mjs
tail --pid=$1 -f /dev/null
cd $S/before || exit 1
echo "arenas from $(date -u +%T)"
timeout 3400 node tools/boss_shots.mjs $S/shots/before_arena --quick --views approach,fight,high --info $S/shots/before_arena.jsonl --url http://localhost:5174 2>&1 | tail -5
echo "outsides from $(date -u +%T)"
IDS=$(sed 's/ .*//' $S/dungeons.txt | sed "s/\$/\/${2:-first}/")
timeout 3000 node tools/room_shots.mjs $S/shots/before_out --quick --views out,in --info $S/shots/before_out.jsonl --url http://localhost:5174 $(cat $S/work/first_rooms.txt) 2>&1 | tail -5
echo "done $(date -u +%T)"

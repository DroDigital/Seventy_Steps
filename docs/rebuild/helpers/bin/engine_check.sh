#!/bin/bash
# engine_check.sh <place id> [--walk a,b] [--out <dir>]: a designer's plan ($S/plans/<id>.json) turned into the engine's own plan file and laid by the game's engine: prints each chamber with its
# ways and how far it is on foot, and every fault the game's validator finds. Nothing in the repository changes.
S=/tmp/claude-0/s/191717298338/scratchpad
id=$1; shift
python3 "$S/bin/plankit/to_engine.py" "$id" --to "$S/plans/ts" --types "$S/wt/joined/src/data/chambers" || exit 1
cd "$S/wt/joined" && node tools/dungeon_map.mjs --plan "$S/plans/ts/$id.ts" "$@" | grep -v "there is no skin "

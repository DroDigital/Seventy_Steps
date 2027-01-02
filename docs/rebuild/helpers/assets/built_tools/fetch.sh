#!/bin/bash
# fetch.sh <id> <export_id> [whole|parts]: bring a file home and unpack it; keep the sha beside it
S=$S; id=$1; ex=$2; k=${3:-whole}
mkdir -p $S/raw/$id; cd $S/wt/assets
$S/venv/bin/python -I $S/bin/grab.py file $ex $S/raw/$id/$k.glb | tee $S/raw/$id/$k.said | sed 's/.*scratchpad.raw.//'
node tools/creatures/glb_plain.mjs $S/raw/$id/$k.glb $S/raw/$id/${k}_plain.glb | tail -2 | cut -c1-300
ls -la $S/raw/$id | awk '{print $5,$9}' | tail -n +4 | tr '\n' ' '; echo

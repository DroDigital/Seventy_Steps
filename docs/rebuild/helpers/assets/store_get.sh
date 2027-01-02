#!/bin/bash
# store_get.sh <id> <whole|parts> <export_id>
S=$S
cd $S/wt/assets
mkdir -p $S/raw/$1
$S/venv/bin/python -I $S/bin/grab.py file $3 $S/raw/$1/$2.glb && node tools/creatures/glb_plain.mjs $S/raw/$1/$2.glb $S/raw/$1/$2_plain.glb && ls -l $S/raw/$1/$2_plain.glb | awk '{print $5}'

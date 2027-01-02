#!/bin/bash
# store_view.sh <id>[:tN] <model_id>
S=$S
mkdir -p $S/raw/$1
$S/venv/bin/python -I $S/bin/grab.py view $2 $S/raw/$1/view${3}.webp

#!/bin/bash
# v.sh id=model ... : fetch the views and lay them on one sheet, now.png
S=$S; a=()
for p in "$@"; do i=${p%%=*}; m=${p#*=}; $S/venv/bin/python -I $S/bin/grab.py view $m $S/raw/$i/view.webp; a+=("$i=$S/raw/$i/view.webp"); done
$S/venv/bin/python -I $S/bin/sheet.py $S/work/furniture/now.png "${a[@]}"

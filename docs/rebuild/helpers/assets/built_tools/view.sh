#!/bin/bash
# view.sh out.png id:model[:suffix] ...: grab views and set them on one sheet
S=$S; out=$1; shift; a=()
for x in "$@"; do IFS=: read id m sfx <<< "$x"; f=$S/raw/$id/view${sfx:+_$sfx}.webp; [ -n "$m" ] && $S/venv/bin/python -I $S/bin/grab.py view $m $f >/dev/null; a+=("$id${sfx:+ $sfx}=$f"); done
$S/venv/bin/python -I $S/bin/sheet.py $out "${a[@]}"

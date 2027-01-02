S=/tmp/claude-0/s/642189531854/scratchpad; cd /home/user/Seventy_Steps
for n in "$@"; do python3 $S/s7view.py public/wonders/$n.s7m $S/stairs/v_$n.png 1 0:5 35:20 150:15 & done; wait

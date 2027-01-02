cd /home/user/Seventy_Steps
S=/tmp/claude-0/s/642189531854/scratchpad
(python3 -I tools/wonders/bake.py skunk_cabbage nurse_log abyss_garden cycad_stump calamite cave_grove > $S/bk1.txt 2>&1) &
(python3 -I tools/wonders/bake.py fungus_rods croziers wrack_cedar sea_lilies rime_crag black_roots > $S/bk2.txt 2>&1) &
wait

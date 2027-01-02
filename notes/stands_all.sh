#!/bin/bash
# stands_all <suffix>: every sculpted stand on its own land, in the light studio, one sheet of twelve
S=/tmp/claude-0/s/642189531854/scratchpad; cd /home/user/shot; mkdir -p $S/stands/$1
for w in arkham:skunk_cabbage vermont:nurse_log rlyeh:abyss_garden,s:sea_lilies pnakotus:cycad_stump,s:calamite kn_yan:cave_grove yuggoth:fungus_rods dreamlands:croziers innsmouth:wrack_cedar mountains:rime_crag black_wood:black_roots; do
  r=${w%%:*}; timeout 400 node tools/ground_studio.mjs $S/stands/$1/$r.png --url http://127.0.0.1:5175 --views s:${w#*:} --cols 1 --width 960 --scale 2 --nth 1 $r
done
echo all done

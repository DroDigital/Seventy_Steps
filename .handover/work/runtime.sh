#!/bin/bash
# the looks at the running game that no gallery gives: limbs cut off, falls, the sky's visitors, the title, the menus, changes of phase, arrivals
S=/tmp/claude-0/s/094454384426/scratchpad; O=$S/runtime; mkdir -p $O
export PLAYWRIGHT_MODULE="$(node -p "require.resolve('playwright').replace(/js$/, 'mjs')")"
cd /home/user/test_copy
one() { n=$1; shift; [ -f $O/$n.ok ] && return; $S/work/slot.sh timeout 1000 "$@" > $O/$n.log 2>&1 && touch $O/$n.ok; echo "$(date -u +%H:%M) $n $? $(tail -n 1 $O/$n.log | cut -c1-120)" >> $O/done.log; }
one cut_new node tools/impact_shots.mjs $O/cut_new --url http://127.0.0.1:5177 --frames 0,8,20,40,90 --cols 5 cut:ghoul:axe:heavy1:90 cut:deep_one:axe:heavy1:0 cut:gnoph_keh:axe:heavy1:90 cut:moon_beast:axe:heavy1:90 cut:cthulhu_cultist:axe:heavy1:0
one phase_new node tools/phase_shots.mjs $O/phase_new --url http://127.0.0.1:5177 --jobs 1 bokrug hypnos umr_at_tawil
one menus node tools/menu_shots.mjs $O/menus --jobs 2 journal_beasts journal_horror journal_shy people people_doors arms coop title
one title_new node tools/title_shots.mjs $O/title_new --url http://127.0.0.1:5177 open:1.2 open:8 page:1.0
one cut_old node tools/impact_shots.mjs $O/cut_old --url http://127.0.0.1:5176 --frames 0,8,20,40,90 --cols 5 cut:ghoul:axe:heavy1:90 cut:deep_one:axe:heavy1:0
one sky_new node tools/life_shots.mjs $O/sky_new --url http://127.0.0.1:5177 --frames 4 sky:vermont:700:700:mi_go sky:dreamlands:700:700:night_gaunt
one arrive_new node tools/moment_shots.mjs $O/arrive_new --url http://127.0.0.1:5177 arrive:azathoth arrive:great_ones fall:gnoph_keh
one cut_new2 node tools/impact_shots.mjs $O/cut_new2 --url http://127.0.0.1:5177 --frames 0,8,20,40,90 --cols 5 cut:elder_thing:axe:heavy1:90 cut:zoog:axe:heavy1:0 cut:innsmouth_hybrid:axe:heavy1:90
echo ALL >> $O/done.log

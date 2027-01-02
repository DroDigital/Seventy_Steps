S=/tmp/claude-0/s/094454384426/scratchpad; cd /tmp; D=$S/work/dslot.sh
$D python3 -I $S/work/see.py $S/shots/lk_go.png --views front,20 --box=-0.25,0.25,0.25,0.60 --h 600 great_ones
$D python3 -I $S/work/see.py $S/shots/lk_cult.png --views front,back --h 700 old:cthulhu_cultist cthulhu_cultist
$D python3 -I $S/work/see.py $S/shots/lk_hyp.png --views front,left,right --box=-0.14,0.14,0.80,1.0 --h 520 hypnos
$D python3 -I $S/work/see.py $S/shots/lk_wamp.png --views front,q,back --h 420 old:wamp wamp
$D python3 -I $S/work/see.py $S/shots/lk_yeb.png --views front,q --h 700 old:yeb yeb
echo looks done >> $S/runtime/done.log

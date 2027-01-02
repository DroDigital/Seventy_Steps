#!/bin/bash
# shoot_people.sh: all the people by moon and lantern, old and new, with my dressing jobs paused meanwhile
S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
P="zadok akeley carter curtis dyer gilman johansen kuranes morgan nathaniel peaslee willett wilmarth zamacona"
./hush.sh stop
for l in moon lantern; do
  timeout 420 node folk.mjs $S/shots/folk_new 5173 $l whole,back,bust $P > logs/folk_new_$l.log 2>&1 &
  timeout 420 node folk.mjs $S/shots/folk_old 5174 $l whole,back,bust $P > logs/folk_old_$l.log 2>&1 &
  wait
done
./hush.sh cont
echo done > logs/shoot_people.done

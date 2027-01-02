#!/bin/bash
# up.sh: (re)starts my own server on 5183, without watching
S=$S
[ -f $S/finish/serve.pid ] && kill $(cat $S/finish/serve.pid) 2>/dev/null && sleep 0.5
node $S/finish/serve.mjs $S/wt/finish 5183 > $S/finish.log 2>&1 &
echo $! > $S/finish/serve.pid
for i in $(seq 40); do curl -s -o /dev/null localhost:5183/ && break; sleep 0.3; done

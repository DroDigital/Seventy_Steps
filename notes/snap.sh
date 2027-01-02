#!/bin/bash
# snap: copies the working tree's sources to /home/user/shot, whose own dev server (5175) is photographed while the work goes on
cd /home/user/Seventy_Steps
tar cf - --exclude=node_modules --exclude=dist --exclude=.git --exclude=release --exclude=public --exclude=docs --exclude=tests . | tar xf - -C /home/user/shot
sleep 3; until curl -s -o /dev/null -m 5 http://127.0.0.1:5175/; do sleep 1; done

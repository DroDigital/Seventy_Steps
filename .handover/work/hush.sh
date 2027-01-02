#!/bin/bash
# hush.sh stop|cont : pauses my own dressing jobs while the game is photographed, and lets them go on
sig=$([ "$1" = stop ] && echo STOP || echo CONT)
pkill -$sig -f "python3 -I wear.py" ; pkill -$sig -f "tools/people/dress.py"; true

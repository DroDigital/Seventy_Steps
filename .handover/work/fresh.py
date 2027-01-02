"""python3 fresh.py: which forms' photographs in the new game are newer than their model and the settled light; and which are due"""
import os, sys
sys.path.insert(0, '/tmp/claude-0/s/094454384426/scratchpad/work')
import gal
W = gal.W; light = os.path.getmtime(W + '/light.txt'); ok, due = [], []
for spec, asset in gal.specs():
    m, p = f'{gal.S}/worn/{asset}.s7m', gal.last('new', spec)
    if not os.path.exists(m): continue
    first = p.replace('_lantern_play', '_moon_front')
    fine = os.path.exists(p) and os.path.exists(first) and os.path.getmtime(first) > max(os.path.getmtime(m), light)
    (ok if fine else due).append(spec)
print('FRESH', *ok); print('DUE', *due)

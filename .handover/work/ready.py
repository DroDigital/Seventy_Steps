"""python3 ready.py: which forms have photographs newer than their last dressing, and which have not; '-' marks those dressed before the tool was put right."""
import os, sys
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work']
from gal import S, W, specs
at=lambda p: os.path.getmtime(p) if os.path.exists(p) else 0
ok,no=[],[]
for spec,asset in specs():
    k=spec.replace(':','-'); m=at(f'{S}/worn/{asset}.s7m')
    pics=[at(f'{S}/gal/new/{k}_{l}_{v}.png') for l in ('moon','lantern') for v in ('front','q34b','back','play')]
    (ok if m and min(pics)>m else no).append(spec)
print(len(ok),'ready:',' '.join(ok)); print(len(no),'not:',' '.join(no))

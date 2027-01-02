"""two.py <out.png> <spec> ...: the pairs of several creatures under one another, to be looked at in one picture (full size)"""
import subprocess, sys, os
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/'
out,specs=sys.argv[1],sys.argv[2:]
subprocess.run([sys.executable,S+'work/pair12.py',*specs],env={**os.environ,'GAL':'gal2','PACKS':'packs2'},stdout=subprocess.DEVNULL)
ims=[Image.open(S+f'packs2/{n.replace(":","-")}_game.png').convert('RGB') for n in specs]
o=Image.new('RGB',(max(i.width for i in ims),sum(i.height+10 for i in ims))); y=0
for i in ims: o.paste(i,(0,y)); y+=i.height+10
o.save(out); print(o.size)

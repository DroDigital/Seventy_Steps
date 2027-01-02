"""python3 -I mends_worn.py [piece …]: does each worn picture of a mended piece hold what its mend gives today? The bytes written anew into a folder of their own against those in the repository."""
import os,sys,glob,hashlib
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/'
sys.path[:0]=[R+'tools/creatures']
import wear_source, wear_sheet, wear_retouch, numpy as np
from PIL import Image
real=wear_sheet.TEXTURES; own=S+'/work/mends_now'; os.makedirs(own,exist_ok=True); wear_sheet.TEXTURES=own
import json
worn=set()
import s7m
for f in glob.glob(S+'/worn/*.s7m'):
    for p in s7m.unpack(open(f,'rb').read())[0].get('sheet',{}).get('pieces',[]): worn.add(p['texture'])
for piece in sys.argv[1:] or sorted(wear_retouch.MENDED):
    names=[w for w in worn if w==piece or (w.startswith(piece+'_') and w[len(piece)+1:].isdigit())]
    for w in names:
        wear_sheet.shipped(piece, wear_sheet.FULL if w==piece else int(w[len(piece)+1:]))
        a,b=open(f'{own}/{w}.jpg','rb').read(),open(f'{real}/{w}.jpg','rb').read()
        if a!=b:
            A,B=[np.asarray(Image.open(f'{d}/{w}.jpg').convert('RGB')).astype(int) for d in (own,real)]
            d=np.abs(A-B).max(-1) if A.shape==B.shape else None
            print(w,'DIFFERS', 'shape' if d is None else f'{100*(d>6).mean():.2f} % by more than 6, most {d.max()}',flush=True)
        else: print(w,'same',flush=True)
    os.system(f'rm -f {own}/*.jpg')
print('done')

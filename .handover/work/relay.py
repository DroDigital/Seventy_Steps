"""relay.py <kept .pkl> <out dir>: the laid picture of a body laid again from its pictures as they are mended now (the places kept by wear_quick.py with RELAY=)."""
import sys, pickle, os; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_anew as A, wear_sheet; from PIL import Image
k=pickle.load(open(sys.argv[1],'rb')); out=sys.argv[2]; tri,_=A.raster(np.concatenate(k['places'][::-1]),k['size']); on=tri>=0; n=int(on.sum()); ink=np.zeros((n,3),np.float32); found=np.zeros(n,bool); seen={}; kept=iter(k['kept'])
for i in range(0,n,A.AT_ONCE):
    m,src,uv,per=next(kept); off=np.flatnonzero(src<0)
    if len(off): _,s2,u2,p2=next(kept); src[off],uv[off],per[off]=s2,u2,p2
    found[i:i+m]=src>=0
    for j in np.unique(src[src>=0]):
        mine=src==j; piece=k['pieces'][j]; seen.setdefault(piece,A.Seen(piece)); ink[i:i+m][mine]=seen[piece](uv[mine],per[mine]*A.FULL/k['per'])
o=np.zeros((*on.shape,3),np.float32); there=on.copy(); o[on],there[on]=ink,found
Image.fromarray(np.clip(np.round(A._filled(o,on,there)),0,255).astype(np.uint8)).save(f"{out}/{k['texture']}.jpg",quality=95,subsampling=0,optimize=True); print('laid',k['texture'],k['size'])

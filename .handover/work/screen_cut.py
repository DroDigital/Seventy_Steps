import sys
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R,S+'/work']
import numpy as np, s7m, wear_source, wear, wear_sheet, wear_fit
from PIL import Image
def part(path):
    m,b=s7m.unpack(open(path,'rb').read()); k=[x['name'] for x in m['bones']].index('screen'); L=wear.level(m,b,0,0.0)
    print(len(m['bones']), k, np.asarray(L['bi']).shape, np.asarray(L['bi']).max())
    on=wear_fit.borne(L['bi'],L['bw'],[k]); return m,b,L,L['tris'][on[L['tris']].all(1)]
m,b,L,T=part(S+'/worn/nyarlathotep.s7m'); print('tris',len(T), sorted(x['name'] for x in m['bones'])[:8] if not len(T) else '')
if len(T):
    uv=L['uv'][np.unique(T)]; W,H=m['sheet']['size']; x=uv[:,0]*W; y=(1-uv[:,1])*H; print('box',x.min(),x.max(),y.min(),y.max(),(W,H))
    c=wear_sheet.Sheet.read(m,b).composed(None)[int(y.min()):int(y.max())+1,int(x.min()):int(x.max())+1]; print(c.shape,c[...,3].min(),c[...,3].max(),c[...,3].mean()); Image.fromarray(c[...,:3]).save(S+'/shots/screen_new.png')
m,b,L,T=part(S+'/bare/nyarlathotep.s7m'); print('old',len(T))
uv=L['uv'][np.unique(T)]; p=m['pages'][0]; n=p['size']; pal=np.frombuffer(b,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); im=pal[np.frombuffer(b,np.uint8,n*n,p['texels']).reshape(n,n)]
x=uv[:,0]*n; y=(1-uv[:,1])*n; print(x.min(),x.max(),y.min(),y.max(),n); c=im[int(y.min()):int(y.max())+1,int(x.min()):int(x.max())+1]; print(c[...,3].min(),c[...,3].max(),c[...,3].mean()); Image.fromarray(c[...,:3]).resize((c.shape[1]*4,c.shape[0]*4),0).save(S+'/shots/screen_old.png')

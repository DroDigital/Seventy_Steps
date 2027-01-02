"""laidgrain.py <s7m> : of level 0, each piece: share of skin by worst-way texels/m against the piece's usual"""
import sys; S='/tmp/claude-0/s/094454384426/scratchpad'; path=sys.argv[1]; sys.argv=['posesee.py','x','gug','rest:0','--eye','0,0,1','--at','0,0,0']; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import numpy as np, s7m, wear, posesee as V
meta,blob=s7m.unpack(open(path,'rb').read()); lv=wear.level(meta,blob,0,0.0); uv=lv['uv'].astype(float).copy(); uv[:,1]=1-uv[:,1]; T=np.asarray(lv['tris'],int); P=np.asarray(lv['pos'],float); sheet=meta['sheet']; size=np.array(sheet['size'],float); of=V.piece_of(sheet,uv,T); lo,hi,area=V.grain(P,T,uv,size)
for k in np.unique(of):
    m=of==k; u=np.sort(lo[m]); w=area[m]; o=np.argsort(lo[m]); c=np.cumsum(w[o])/w.sum(); q=[lo[m][o][np.searchsorted(c,x)] for x in (.05,.1,.25,.5,.9)]
    print(sheet['pieces'][k]['texture'] if k>=0 else 'patch',int(m.sum()),'tris',round(100*w.sum()/area.sum(),1),'% of skin; worst-way texels/m at 5/10/25/50/90 %:',[round(x) for x in q],'under 120:',round(100*w[lo[m]<120].sum()/area.sum(),1),'% of skin')

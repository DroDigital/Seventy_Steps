"""python3 -I meanpage.py <file.s7m>…: the mean brightness of a person's own page (the menus' exposure goes by it), its darker and lighter tenth, by the area of the faces"""
import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m
for path in sys.argv[1:]:
    meta,blob=s7m.unpack(open(path,'rb').read()); b=bytes(blob); l=meta['lods'][0]
    box=np.array(meta['box']); q=np.frombuffer(b,'<i2',l['verts']*3,l['pos']).reshape(-1,3); P=box[:3]+(q+32768.0)/65535*(box[3:]-box[:3])
    uv=np.frombuffer(b,'<u2',l['verts']*2,l['uv']).reshape(-1,2)/65535.0; T=np.frombuffer(b,s7m.named(l['verts']),l['tris']*3,l['idx']).reshape(-1,3).astype(int)
    pg=meta['pages'][0]; s=pg['size'] if isinstance(pg['size'],int) else pg['size'][0]
    pal=np.frombuffer(b,np.uint8,pg['colours']*4,pg['palette']).reshape(-1,4) if 'colours' in pg else None
    tex=np.frombuffer(b,np.uint8,s*s,pg['texels']).reshape(s,s); c=pal[tex][...,:3]/255.0
    a=np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); m=uv[T].mean(1)
    px=c[np.clip(((1-m[:,1])*s).astype(int),0,s-1),np.clip((m[:,0]*s).astype(int),0,s-1)]; lum=px@[.299,.587,.114]
    o=np.argsort(lum); w=np.cumsum(a[o])/a.sum(); at=lambda k: lum[o][np.searchsorted(w,k)]
    print(path.split('/')[-1][:-4].ljust(14),'page',s,'mean %.3f'%((lum*a).sum()/a.sum()),'p10 %.3f p50 %.3f p90 %.3f'%(at(.1),at(.5),at(.9)),'rgb',np.round((px*a[:,None]).sum(0)/a.sum(),3))

"""python3 -I what.py <asset> [...]: what a dressed creature ($S/worn/<asset>.s7m) wears: each picture on its sheet, how much of the body it covers and where; and the
largest patches its painter or code made (what is NOT the generator's picture). Heights and widths in metres on the model; +x is the creature's own left, +z ahead."""
import sys
sys.path[:0]=['/tmp/claude-0/s/094454384426/scratchpad/work','/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from view import model
S='/tmp/claude-0/s/094454384426/scratchpad'
for name in sys.argv[1:]:
    meta,blob,l=model(f'{S}/worn/{name}.s7m',0); s=meta['sheet']; W,H=s['size']; P,T,UV=l['pos'],l['tris'].astype(int),l['uv']
    mid=UV[T].mean(1)*[W,H]; mid[:,1]=H-mid[:,1]; A=0.5*np.linalg.norm(np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]),axis=1); c=P[T].mean(1)
    print(f'{name}: height {meta["height"]:.2f} m, triangles {[int(v["tris"]["count"]) if isinstance(v.get("tris"),dict) and "count" in v["tris"] else len(T) for v in meta["lods"][:1]]}, sheet {W}x{H}, skins {list(meta.get("skins",{}))}, eyes', {a['name']:a['at'] for a in meta['anchors'] if a['name'].lower().startswith('eye')})
    def say(label,on):
        if on.any():
            q=c[on]; lo,hi=np.percentile(q,2,axis=0),np.percentile(q,98,axis=0)
            print(f'  {label}: {A[on].sum()/A.sum()*100:.1f}% of the body, {int(on.sum())} triangles, x {lo[0]:.2f}..{hi[0]:.2f}, y {lo[1]:.2f}..{hi[1]:.2f}, z {lo[2]:.2f}..{hi[2]:.2f}')
    inside=lambda r:(mid[:,0]>=r['at'][0])&(mid[:,0]<r['at'][0]+r['size'][0])&(mid[:,1]>=r['at'][1])&(mid[:,1]<r['at'][1]+r['size'][1])
    left=np.ones(len(T),bool); base=[p for p in s['patches'] if 'skins' not in p or 'base' in p['skins']]
    b=bytes(blob); ps=[]
    for p in base:
        x,y=(mid-p['at']).astype(int).T; on=inside(p)&left
        if on.any():
            pal=np.frombuffer(b,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); w,h=p['size']; tx=np.frombuffer(b,np.uint8,w*h,p['texels']).reshape(h,w)
            ps.append((A[on].sum(),p,on,pal[tx][...,3].max()))
    for p in s['pieces']: 
        if 'skins' not in p:
            on=inside(p)
            for _,q,o,_ in ps:
                if q['at'][0]>=p['at'][0] and q['at'][1]>=p['at'][1] and q['at'][0]<p['at'][0]+p['size'][0] and q['at'][1]<p['at'][1]+p['size'][1]: pass
            say(f'picture {p["texture"]} ({p["size"][0]} px)',on)
        else: print('  another skin\'s picture', p['texture'], p['size'], p['skins'])
    print(f'  {len(s["patches"])} patches, {len(s.get("glows",[]))} glow maps; the largest patches:')
    for a,p,on,lit in sorted(ps,key=lambda v:-v[0])[:8]: say(f'  patch {p["size"]} lit {lit}',on)

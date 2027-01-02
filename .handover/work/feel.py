import sys, numpy as np
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import s7m, wear
for d in ('bare','worn'):
    meta,blob=s7m.unpack(open(f'/tmp/claude-0/s/094454384426/scratchpad/{d}/moon_beast.s7m','rb').read())
    l=wear.level(meta,blob,0,0.0); H=meta['height'] if 'height' in meta else l['pos'][:,1].max()
    tri=l['tris']; mid=l['pos'][tri].mean(1)
    b=(np.abs(mid[:,0])<0.2*H)&(mid[:,1]>0.68*H)&(mid[:,1]<0.9*H)&(mid[:,2]>0)
    names=[x['name'] if isinstance(x,dict) else x for x in meta.get('bones',[])]
    bone=l['bi'][tri[:,0],0]
    print(d,H,len(tri),b.sum()); u,c=np.unique(bone[b],return_counts=True); print([(names[k] if names else k,int(n)) for k,n in zip(u,c)])
    if d=='worn':
        ps=meta['sheet']['pieces']; S_=meta['sheet']['size']; uv=l['uv'][tri].mean(1)
        W,Hh=S_ if isinstance(S_,(list,tuple)) else (S_,S_)
        x,y=uv[:,0]*W,(1-uv[:,1])*Hh
        of=np.full(len(tri),-1)
        for k,p in enumerate(ps):
            w=p['size'] if isinstance(p['size'],(list,tuple)) else (p['size'],p['size'])
            of[(x>=p['at'][0])&(x<p['at'][0]+w[0])&(y>=p['at'][1])&(y<p['at'][1]+w[1])]=k
        print([p['texture'] for p in ps])
        f=np.array([names[k].startswith('feel') or 'feel' in names[k].lower() for k in bone])
        u,c=np.unique(of[f],return_counts=True); print('feelers wear',dict(zip(u.tolist(),c.tolist())))
        bad=f&(of==[i for i,p in enumerate(ps) if p['texture'].startswith('moon_beast') and 'feel' not in p['texture'] and 'laid' not in p['texture']][0]); print('body on feelers',bad.sum(), mid[bad][:12].round(3)/1)

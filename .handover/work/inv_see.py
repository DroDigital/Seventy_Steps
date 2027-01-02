# inv_see.py <out.png> <yaws> <low> <high> <x0> <x1> <thing…>: him unlit; a thing is old, new, gen (the generator's), mend (its picture mended as the code is now) or a folder dressed into
import sys,io,re; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend; from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad'; out,yaws,lo,hi,x0,x1=sys.argv[1],[float(v) for v in sys.argv[2].split(',')],*map(float,sys.argv[3:7]); things=[a for a in sys.argv[7:] if a!='--wide']
src=open(S+'/work/inv_parts.py').read().split('\nfor n,(f,t)')[0]; exec(src)
H=900; rows=[]
for t in things:
    if t in ('gen','mend'):
        z=np.load(S+'/work/inv_src.npz'); P,T,UV,im=z['P'],z['T'],z['UV'],z['tex']
        if t=='mend': im=np.asarray(Image.open(io.BytesIO(mend.mended('investigator',P,T,UV,im,None))).convert('RGB'))
    else:
        f,tx={'old':('/home/user/before_copy/public/people/investigator.s7m',None),'new':('/home/user/Seventy_Steps/public/people/investigator.s7m','/home/user/Seventy_Steps/public/people/textures')}.get(t,(t+'/investigator.s7m',t+'/textures'))
        m,l,im=load(f,tx); P,T,UV=l['pos'],l['tris'],l['uv'][l['tris']]
    k=H/(hi-lo); ims=[]
    for y in yaws:
        d=mend.drawn(P,T,UV,im,y,height=H,low=lo,high=hi); w=d.shape[1]//2; a,b=int(w+x0*k),int(w+x1*k); ims.append(d[:,max(a,0):b])
    rows.append(np.concatenate(ims,1))
w=min(r.shape[1] for r in rows); im=np.concatenate([r[:,:w] for r in rows],1 if len(yaws)==1 or '--wide' in sys.argv else 0); Image.fromarray(im).save(out); print(im.shape)

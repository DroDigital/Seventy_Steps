import sys,glob,os,numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); import s7m
WIDE={'pos':6,'uv':4,'ao':1,'bi':4,'bw':4,'part':1}
for f in sorted(glob.glob(S+'/work/before_refit/*.s7m')):
    n=os.path.basename(f)[:-4]; m,b=s7m.unpack(open(f,'rb').read()); q,c=s7m.unpack(open(f'{S}/worn/{n}.s7m','rb').read())
    g=lambda M,B,at,size: bytes(B[at:at+size])
    for l,k in zip(m['lods'],q['lods']):
        assert l['verts']==k['verts'] and l['tris']==k['tris']
        for key,w in WIDE.items(): assert g(m,b,l[key],l['verts']*w)==g(q,c,k[key],l['verts']*w),(n,key)
        i=l['tris']*3*(4 if l['verts']>=65536 else 2); assert g(m,b,l['idx'],i)==g(q,c,k['idx'],i),n
    for x,y in zip(m['clips'],q['clips']):
        for t,u in zip(x['tracks'],y['tracks']):
            assert g(m,b,t['times'],t['keys']*2)==g(q,c,u['times'],t['keys']*2) and g(m,b,t['values'],t['keys']*2*s7m.WIDE[t['kind']])==g(q,c,u['values'],t['keys']*2*s7m.WIDE[t['kind']]),n
    for x,y in zip(m['pages'],q['pages']): assert g(m,b,x['texels'],x['size']**2)==g(q,c,y['texels'],x['size']**2),n
    for x,y in zip(m['sheet']['patches'],q['sheet']['patches']): assert g(m,b,x['texels'],x['size'][0]*x['size'][1])==g(q,c,y['texels'],x['size'][0]*x['size'][1]),n
    for x,y in zip(m.get('morphs',[]),q.get('morphs',[])):
        for l,k,v in zip(x['lods'],y['lods'],m['lods']): assert g(m,b,l['d'],l['n']*6)==g(q,c,k['d'],l['n']*6) and g(m,b,l['idx'],l['n']*2)==g(q,c,k['idx'],l['n']*2),n
print('nothing else changed')

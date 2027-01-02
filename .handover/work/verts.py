import sys,glob,os,statistics as st,numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); import s7m
rows=[]; lost=[]
for f in sorted(glob.glob(S+'/worn/*.s7m')):
    n=os.path.basename(f)[:-4]; w,wb=s7m.unpack(open(f,'rb').read()); m,mb=s7m.unpack(open(f'{S}/bare/{n}.s7m','rb').read()); wb,mb=bytes(wb),bytes(mb)
    row=[n]
    for k in range(len(w['lods'])):
        a,b=m['lods'][k],w['lods'][k]
        idx=np.frombuffer(mb,s7m.named(a['verts']),a['tris']*3,a['idx'])
        P=np.frombuffer(mb,'<u2',a['verts']*3,a['pos']).reshape(-1,3); Q=np.frombuffer(wb,'<u2',b['verts']*3,b['pos']).reshape(-1,3)
        key=lambda p:(p[:,0].astype(np.int64)<<32)|(p[:,1].astype(np.int64)<<16)|p[:,2]
        kp,kq=key(P),key(Q); there=np.isin(kp[np.unique(idx)],kq)
        uniq=len(np.unique(kp[np.unique(idx)]))
        row+= [(a['verts'],b['verts'],uniq,float(there.mean()))]
    rows.append(row)
for k,name in enumerate(('near','mid','far')):
    a=[r[k+1][0] for r in rows if len(r)>k+1]; b=[r[k+1][1] for r in rows if len(r)>k+1]; u=[r[k+1][2] for r in rows if len(r)>k+1]; t=[r[k+1][3] for r in rows if len(r)>k+1]
    print(name,'vertices: old median',st.median(a),'now',st.median(b),'places',st.median(u),'| sum',sum(a),sum(b),sum(u),'| found least %.4f'%min(t),'bodies with all found',sum(x==1 for x in t),'of',len(t))
bad=sorted((min(x[3] for x in r[1:]),r[0]) for r in rows)[:14]; print(bad)

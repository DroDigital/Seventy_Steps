import sys,glob,os,hashlib
S='/tmp/claude-0/s/094454384426/scratchpad'; sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures'); import s7m
n=0; names=sys.argv[1:] or sorted(glob.glob(S+'/worn/*.s7m'))
for f in names:
    st=os.stat(f).st_mtime_ns; m,b=s7m.unpack(open(f,'rb').read())
    if 'selfHit' not in m: continue
    d=hashlib.sha256(bytes(b)).hexdigest()[:16]
    if m['selfHit'].get('digest')!=d:
        m['selfHit']={**m['selfHit'],'digest':d}; out=s7m.Blob(); out.parts=[bytes(b)]; out.size=len(b); data=s7m.pack(m,out)
        if os.stat(f).st_mtime_ns==st: open(f+'.new','wb').write(data); os.replace(f+'.new',f); n+=1
print(n,'of',len(names),'set right')

import os,sys; S='/tmp/claude-0/s/094454384426/scratchpad'; os.environ['SELFHIT_JOBS']='1'; os.environ['OPENBLAS_NUM_THREADS']='1'
T='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[T,T+'/creatures',S+'/work/fast']
import fasthit, rehit, s7m
name,clips,*paths=sys.argv[1:]
for p in paths:
    raw=open(p,'rb').read(); m,_=s7m.unpack(raw); g=rehit.Gate(name,raw,only=set(clips.split(',')))
    print(p.replace(S,''),'record worst',m.get('selfHit',{}).get('worst'))
    for n,pairs in g.hit.items(): print('  ',n,sorted([(round(100*r[0],1),r[1],r[2],k) for k,r in pairs.items() if r[0]>.02],reverse=True)[:8])

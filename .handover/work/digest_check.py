import sys, hashlib, glob, os, importlib
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']
import s7m, reclip
bad=[]; n=0
for p in sorted(glob.glob('/tmp/claude-0/s/094454384426/scratchpad/worn/*.s7m')):
    m,b=s7m.unpack(open(p,'rb').read()); n+=1
    d=hashlib.sha256(bytes(b)).hexdigest()[:16]
    rec=(m.get('selfHit') or m.get('formHit') or {}).get('digest')
    if rec!=d: bad.append((os.path.basename(p),rec,d))
    try: reclip.carried_over(m,b,{m['clips'][0]['name']})
    except SystemExit as e: bad.append((os.path.basename(p),str(e)))
print(n,'files; not in order:',bad[:8],len(bad))

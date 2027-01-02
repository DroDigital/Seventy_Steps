"""curios_turn.py <out.png> <id>=<turn> ...: each thing turned by its `turn` and drawn with its front at +x, to check the turn."""
import sys, subprocess, math, json, struct
import numpy as np
S='/tmp/claude-0/s/191717298338/scratchpad'
l=[]
for a in sys.argv[2:]:
    i,t=a.split('=')
    b=bytearray(open(f'{S}/raw/{i}/whole_plain.glb','rb').read())
    n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); base=28+n
    th=math.radians(float(t)+90); c,s=math.cos(th),math.sin(th)
    done=set()
    for m in j['meshes']:
        for p in m['primitives']:
            for k in ('POSITION','NORMAL'):
                x=p['attributes'].get(k)
                if x is None or x in done: continue
                done.add(x); ac=j['accessors'][x]; v=j['bufferViews'][ac['bufferView']]
                assert ac['componentType']==5126, ac
                off=base+v.get('byteOffset',0)+ac.get('byteOffset',0); st=v.get('byteStride',12)//4
                f=np.frombuffer(b,dtype='<f4',count=st*(ac['count']-1)+3,offset=off)
                X,Z=f[0::st].copy(),f[2::st].copy()
                f[0::st]=c*X+s*Z; f[2::st]=-s*X+c*Z
                if k=='POSITION':
                    q=[f[d::st] for d in range(3)]; ac['min']=[float(u.min()) for u in q]; ac['max']=[float(u.max()) for u in q]
    js=json.dumps(j).encode(); js+=b' '*(-len(js)%4); rest=bytes(b[20+n:])
    out=struct.pack('<III',0x46546C67,2,20+len(js)+len(rest))+struct.pack('<II',len(js),0x4E4F534A)+js+rest
    p=f'{S}/raw/{i}/turned.glb'; open(p,'wb').write(out); l.append(f'{i}={p}')
r=subprocess.run([S+'/venv/bin/python','-I',S+'/assets/store_look.py',sys.argv[1],*l],capture_output=True,text=True)
print(r.stdout[-300:] or r.stderr[-800:])

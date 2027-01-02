"""python3 trail.py <agent file> [from row] [to row] [chars]: what an agent did: its words, its commands and the ends of their answers."""
import json, sys
f=sys.argv[1]; a=int(sys.argv[2]) if len(sys.argv)>2 else 0; b=int(sys.argv[3]) if len(sys.argv)>3 else 10**9; n=int(sys.argv[4]) if len(sys.argv)>4 else 600
rows=[json.loads(l) for l in open(f) if l.strip()]
for i,r in enumerate(rows):
    if not a<=i<b: continue
    m=r.get('message') or {}; c=m.get('content')
    if isinstance(c,str): c=[{'type':'text','text':c}]
    for x in c or []:
        t=x.get('type')
        if t=='text': print(f'[{i}] {m.get("role")}:',x['text'][:n*2])
        elif t=='thinking' and x.get('thinking'): print(f'[{i}] THINKS:',x['thinking'][:n*3])
        elif t=='tool_use':
            s=x['input']; print(f'[{i}] {x["name"]}:',(s.get('description','')+' | '+(s.get('command') or json.dumps(s)))[:n])
        elif t=='tool_result':
            y=x.get('content'); y=y if isinstance(y,str) else ' '.join(z.get('text','<img>') for z in y or [])
            print(f'[{i}] ->',(y[:n//3]+' ... '+y[-n:] if len(y)>n*4//3 else y))

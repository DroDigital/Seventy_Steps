import sys,re
f=sys.argv[1]; pats=[p for p in open(sys.argv[2]).read().split('\n') if p.strip()]
t=open(f,encoding='utf-8',errors='replace').read()
sents=[]
for n,l in enumerate(t.split('\n'),1):
    for q in re.split(r'(?<=[.!?])["”]?\s+(?=[A-Z"“])',l): sents.append((n,q.strip()))
seen=set()
for p in pats:
    r=re.compile(p,re.I)
    for i,(n,q) in enumerate(sents):
        if r.search(q) and i not in seen: seen.add(i)
for i in sorted(seen): print(sents[i][0],sents[i][1][:700])

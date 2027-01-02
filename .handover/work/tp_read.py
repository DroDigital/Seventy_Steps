import json,sys,collections
for f in sys.argv[1:]:
    d=json.load(open(f)); t=d['told']; p=d['profile']; print('==',f.split('/')[-1],'menu',round(t['menu'] or 0),'now',round(t['now']))
    print('jobs', ' '.join(f'{n}:{a/1000:.1f}-{b/1000:.1f}' for n,a,b in t['readied']))
    print('longest', sorted(t['long'],key=lambda x:-x[1])[:14]); print('behind the menu', sorted([x for x in t['long'] if t['menu'] and x[0]+x[1]>t['menu']],key=lambda x:-x[1])[:10])
    nodes={n['id']:n for n in p['nodes']}; par={c:n['id'] for n in p['nodes'] for c in n.get('children',[])}
    self_=collections.Counter(); 
    T=p['startTime']; seg=[]; cur=None
    for s,dt in zip(p['samples'],p['timeDeltas']):
        T+=dt; n=nodes[s]['callFrame']['functionName']
        if n in('(idle)','(program)','(root)'):
            if cur: seg.append(cur); cur=None
            continue
        if not cur: cur=[T,T,collections.Counter()]
        cur[1]=T; x=s; seen=[]
        while x in par:
            cf=nodes[x]['callFrame']; seen.append(f"{cf['functionName'] or 'anon'}@{cf['url'].split('/')[-1].split('?')[0]}:{cf['lineNumber']+1}"); x=par[x]
        cur[2][' < '.join(seen[:7])]+=dt
    if cur: seg.append(cur)
    seg.sort(key=lambda s:s[0]-s[1])
    for a,b,c in seg[:9]:
        print(f'  {(a-p["startTime"])/1e6:6.1f}s  {(b-a)/1e3:6.0f} ms'); 
        for k,v in c.most_common(3): print(f'        {v/1e3:5.0f} {k[:230]}')

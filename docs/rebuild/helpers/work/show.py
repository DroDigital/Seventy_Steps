import json,sys,re
p=sys.argv[1]
want=sys.argv[2]
ids={}
n=0
for line in open(p,encoding='utf8'):
    try: o=json.loads(line)
    except Exception: continue
    m=o.get('message') or {}
    c=m.get('content')
    if not isinstance(c,list): continue
    for b in c:
        if b.get('type')=='tool_use' and want in b.get('name',''): ids[b['id']]=b['input']
        if b.get('type')=='tool_result' and b.get('tool_use_id') in ids:
            t=b.get('content')
            if isinstance(t,list): t=' '.join(x.get('text','') for x in t if isinstance(x,dict))
            t=re.sub(r'(https://[^"?]+)\?[^"]*',r'\1?<signed>',t)
            print(json.dumps(ids[b['tool_use_id']])); print(t[:900]); print(); n+=1
            if n>2: sys.exit()

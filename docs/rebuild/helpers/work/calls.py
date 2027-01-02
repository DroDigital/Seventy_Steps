import json,sys
p=sys.argv[1]
want=sys.argv[2]
out=[]
res={}
for line in open(p,encoding='utf8'):
    try: o=json.loads(line)
    except Exception: continue
    m=o.get('message') or {}
    c=m.get('content')
    if not isinstance(c,list): continue
    for b in c:
        if b.get('type')=='tool_use' and want in b.get('name',''):
            out.append((b['id'],b['name'],b['input']))
        if b.get('type')=='tool_result':
            t=b.get('content')
            if isinstance(t,list): t=' '.join(x.get('text','') for x in t if isinstance(x,dict))
            res[b.get('tool_use_id')]=t
seen=set()
for i,n,inp in out:
    if i in seen: continue
    seen.add(i)
    if n.endswith(('text_to_model','segment_model','export_model')):
        print('##',n.split('__')[-1]); print(json.dumps(inp,ensure_ascii=False)); print('->',(res.get(i) or '')[:420]); print()

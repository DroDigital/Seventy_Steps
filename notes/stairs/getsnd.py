import json,sys,os,urllib.request,ssl
t=open(sys.argv[1]).read(); out=sys.argv[2]
d=json.loads(t[t.index('{'):t.rindex('}')+1])
ctx=ssl.create_default_context(cafile='/root/.ccr/ca-bundle.crt')
op=urllib.request.build_opener(urllib.request.ProxyHandler({'https':os.environ.get('HTTPS_PROXY','')}),urllib.request.HTTPSHandler(context=ctx)) if os.environ.get('HTTPS_PROXY') else urllib.request.build_opener(urllib.request.HTTPSHandler(context=ctx))
for g in d['generation_links']:
    p=f"{out}/{g['generation_id']}.mp3"
    if os.path.exists(p): continue
    for k in ('download_url','fallback_download_url'):
        try:
            b=op.open(g[k],timeout=60).read(); open(p,'wb').write(b); print(g['generation_id'],len(b)); break
        except Exception as e: print(g['generation_id'],k,type(e).__name__,getattr(e,'code',''))
print('done',d.get('all_completed'),d.get('has_failures'))

import time,sys,json,urllib.request,urllib.parse,re
for t in sys.argv[1:]:
    u='https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&format=json&redirects=1&titles='+urllib.parse.quote(t)
    r=urllib.request.Request(u,headers={'User-Agent':'reference-reader/1.0'})
    time.sleep(4)
    try:
        d=json.load(urllib.request.urlopen(r,timeout=30))
        p=next(iter(d['query']['pages'].values())); x=p.get('extract','')
        open(re.sub(r'\W+','_',t)+'.txt','w').write(x); print(t,len(x))
    except Exception as e: print(t,'ERR',e)

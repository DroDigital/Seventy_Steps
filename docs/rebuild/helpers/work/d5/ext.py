import json,sys,re
for f in sys.argv[1:]:
    d=json.load(open(f)); p=list(d['query']['pages'].values())[0].get('extract','')
    out=[s for s in re.split(r'(?<=[.!?])\s+',p) if re.search(r'\d+(\.\d+)?\s?(m|metres|meters|ft|feet|cm)\b|well|tower|machicol|bridge|moat|cellar|vault|chapel|stair',s)]
    print('##',f,len(p)); print('\n'.join(out)[:3800]); print()

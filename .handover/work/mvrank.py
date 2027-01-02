import json,glob,os,sys,numpy as np
S='/tmp/claude-0/s/094454384426/scratchpad'; d=sys.argv[1] if len(sys.argv)>1 else S+'/work/moving'; R=[]
for f in glob.glob(d+'/*.json'):
    d_=json.load(open(f)); h=d_['height']; r=d_['rows']; m=r[1:]; w=max(m,key=lambda v:v['side']); q=np.mean([v['quarter'] for v in m]); R.append((np.mean([v['share'] for v in m]),os.path.basename(f)[:-5],np.mean([v['moving'] for v in m]),r[0]['share'],q,w['side']*100,w['side']/.0072,w['pose'],w['bad'],w['rest'],w['piece']))
for v in sorted(R,reverse=True): print('%-25s all %5.2f pose %5.2f rest %5.2f quarter %5.2f | %4.0f cm %4.0f px %-24s %.2f (rest %.2f) %s'%(v[1],v[0],*v[2:]))
print('mean all',round(np.mean([v[0] for v in R]),2),'pose',round(np.mean([v[2] for v in R]),2),'rest',round(np.mean([v[3] for v in R]),2),'n',len(R))

import json,glob,sys,statistics as st
S='$S/work/pen/'
def load(k):
    d={}
    for f in glob.glob(S+f'cmp_{k}_*.jsonl'):
        for l in open(f):
            r=json.loads(l); d[(r['id'],r['seed'])]=r
    return d
o,n=load('old'),load('new'); K=[k for k in o if k in n]
print(len(K),'falls in both;', sum(o[k]!=n[k] for k in K),'differ;', sum(o[k]['wild']>0 for k in K),'had a step gone wrong (old),', sum(n[k]['wild']>0 for k in K),'(new); steps wrong', sum(o[k]['wild'] for k in K), sum(n[k]['wild'] for k in K))
D=[k for k in K if o[k]!=n[k]]
f=lambda d,q,ks:[d[k][q] for k in ks]
for q in ('share','still','high','far','top'): print(q,'old mean',round(st.mean(f(o,q,D)),3),'max',max(f(o,q,D)),'| new mean',round(st.mean(f(n,q,D)),3),'max',max(f(n,q,D)))
print('all falls: share max old',max(f(o,'share',K)),'new',max(f(n,'share',K)),'| never at rest old',sum(o[k]['still']==0 for k in K),'new',sum(n[k]['still']==0 for k in K))
for k in sorted(D,key=lambda k:-o[k]['share'])[:int(sys.argv[1]) if len(sys.argv)>1 else 16]: print(k,'old',{q:o[k][q] for q in('share','at','wild','still','high')},'new',{q:n[k][q] for q in('share','at','wild','still','high')})

import json
N="cartoon, stylised, toy, glowing, text, letters, ground plane, pedestal, base plate, "
def own(id,what,words,no,size,count,where,weight=2,breaks=False,moves=None): return dict(id=id,what=what,words=words,size=size,count=count,where=where,breaks=breaks,moves=moves,weight=weight,**{'not':N+no})
def lib(id,count,where): return dict(id=id,count=count,where=where)
def save(id,L): json.dump(L,open(f'$S/assets/needs/{id}.json','w'),indent=1)

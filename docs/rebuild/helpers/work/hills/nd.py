import json
S='$S/assets/needs/'
def own(id,what,words,not_,size,count,where,breaks=False,moves=None,weight=2,many=None):
    base='cartoon, stylised, toy, glowing, text, letters, ground plane, pedestal, base plate, several '+(many or what.split(',')[0])
    return dict(id=id,what=what,words=words,**{'not':base+', '+not_},size=size,count=count,where=where,breaks=breaks,moves=moves,weight=weight)
def com(id,count,where): return dict(id=id,count=count,where=where)
def save(pid,items): json.dump(items,open(S+pid+'.json','w',encoding='utf8'),ensure_ascii=False,indent=1); print(pid,len(items))

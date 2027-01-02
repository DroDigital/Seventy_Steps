import json, os
S='$S'
B='cartoon, stylised, toy, glowing, text, letters, ground plane, pedestal, base plate, '
def own(id, what, words, no, size, count, where, weight, breaks=False, moves=None):
    return dict(id=id, what=what, words=words, **{'not': B+no}, size=size, count=count, where=where, breaks=breaks, moves=moves, weight=weight)
def lib(id, count, where): return dict(id=id, count=count, where=where)
def save(name, L):
    json.dump(L, open(f'{S}/assets/needs/{name}.json','w'), indent=1, ensure_ascii=False)
    print(name, 'own', sum('words' in n for n in L), 'library', sum('words' not in n for n in L))

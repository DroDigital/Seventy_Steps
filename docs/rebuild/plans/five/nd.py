import json
NOT = 'cartoon, stylised, toy, glowing, text, letters, ground plane, pedestal, base plate'
def own(id, what, words, not_, size, count, where, breaks=False, moves=None, weight=2):
    return dict(id=id, what=what, words=words, **{'not': NOT + ', ' + not_}, size=size, count=count, where=where, breaks=breaks, moves=moves, weight=weight)
def lib(id, count, where): return dict(id=id, count=count, where=where)
def save(place, L):
    ids = [n['id'] for n in L]; assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
    json.dump(L, open(f'$S/assets/needs/{place}.json', 'w'), indent=1, ensure_ascii=False)

"""own(...) and lib(...) make a place's list; write(id) checks and writes it"""
import json, re, glob
S='$S/'
NOT='cartoon, stylised, toy, glowing, text, letters, ground plane, pedestal, base plate, '
def lib(id, count, where): return dict(id=id, count=count, where=where)
def own(id, what, words, no, size, count, where, weight, breaks=False, moves=None):
    if 'Photographic realism' not in words: raise ValueError(id)
    return dict(id=id, what=what, words=words, **{'not': NOT+no}, size=size, count=count, where=where, breaks=breaks, moves=moves, weight=weight)
def write(place, items):
    ids=[i['id'] for i in items]; assert len(set(ids))==len(ids), [i for i in ids if ids.count(i)>1]
    known=set()
    for f in glob.glob(S+'assets/lists/*.md'): known|=set(re.findall(r'\b[a-z]+(?:_[a-z0-9]+)+\b', open(f).read()))
    for i in items:
        if 'words' in i:
            n=len(i['words']); 
            if not 250<=n<=2000: print('  length',i['id'],n)
            for bad in ('tentacle','magenta','purple','bright green','glow'):
                if bad in i['words'].lower(): print('  word',i['id'],bad)
            assert len(i['size'])==3
        elif i['id'] not in known: print('  not in the library:',i['id'])
    json.dump(items, open(S+f'assets/needs/{place}.json','w'), indent=1, ensure_ascii=False)
    print(place, sum('words' in i for i in items),'own', sum('words' not in i for i in items),'library')

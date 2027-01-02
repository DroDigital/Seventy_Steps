import re
def fix(key, blocks, reps=()):
    p=f'draft/{key}.src.md'; s=open(p,encoding='utf8').read()
    D=re.findall(r'\{\{DRAW .*?\)\}\}(?=\n)',s); assert len(D)==len(blocks),(len(D),len(blocks))
    for d,b in zip(D,blocks): s=s.replace(d,'```\n'+b+'\n```')
    for a,b in reps:
        assert s.count(a)==1,(s.count(a),a[:80]); s=s.replace(a,b)
    open(p,'w',encoding='utf8').write(s)

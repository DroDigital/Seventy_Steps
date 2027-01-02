"""cover.py: which forms have their photographs, old and new, taken after the body was last dressed (the new ones)."""
import os, glob
S='/tmp/claude-0/s/094454384426/scratchpad/'
forms=open(S+'work/judge2.txt').read().split()+open(S+'work/sample2.txt').read().split()
forms=list(dict.fromkeys(forms))
def t(side,f):
    p=S+f'gal2/{side}/{f.replace(":","-")}_lantern_play.png'
    return os.path.getmtime(p) if os.path.exists(p) else 0
both=[];need={'old':[],'new':[],'stale':[]}
for f in forms:
    a=f.split(':')[0]; v=f.split(':')[1] if ':' in f else ''
    b=next((x for x in (f'{a}_{v}',a) if v and os.path.exists(S+f'worn/{x}.s7m')),a)
    m=os.path.getmtime(S+f'worn/{b}.s7m') if os.path.exists(S+f'worn/{b}.s7m') else 0
    o,n=t('old',f),t('new',f)
    if not o: need['old'].append(f)
    if not n: need['new'].append(f)
    elif n<m: need['stale'].append(f)
    if o and n and n>=m: both.append(f)
print('both',len(both),*both); [print(k,len(v),*v) for k,v in need.items()]

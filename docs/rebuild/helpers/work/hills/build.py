"""build.py <id>: draft/<key>.src.md + tables + drawings -> docs/places/<id>.md, checked, quotes proved against the tale's text."""
import sys,re,io,contextlib,importlib,json,os
import oldplan as plan
S='$S'; W=S+'/work/hills/'
KEY={'hound_churchyard':('hound',['h1.txt']),'swamp_tomb':('swamp',['src.txt']),'sentinel_hill':('hill',['dh1.txt']),'whateley_farm':('farm',['dh1.txt']),'akeley':('akeley',['wid1.txt'])}
pid=sys.argv[1]; key,src=KEY[pid]; D=W+'draft/'+key
rd=lambda f:open(f,encoding='utf8').read().rstrip('\n')
tab,ways,cl=rd(D+'_tables.md'),rd(D+'_ways.md'),rd(D+'_climbs.md')
open(D+'.md','w').write(tab+'\n\n'+ways+'\n\n'+cl+'\n')
plan.check(D+'.md')
if not os.path.exists(D+'.src.md'): sys.exit()
t=rd(D+'.src.md')
def draw(m):
    b=io.StringIO()
    with contextlib.redirect_stdout(b): eval(m.group(1),{'plan':plan.plan,'section':plan.section,'p':D+'.md'})
    ls=[l for l in b.getvalue().rstrip('\n').split('\n')]
    head=ls[0]; body=[l for l in ls[1:]]
    while body and not body[0].strip(): body.pop(0)
    while body and not body[-1].strip(): body.pop()
    ind=min((len(l)-len(l.lstrip()) for l in body if l.strip()),default=0)
    return head+'\n```\n'+'\n'.join(l[ind:].rstrip() for l in body)+'\n```'
t=t.replace('{{TABLE}}',tab).replace('{{WAYS}}',ways).replace('{{CLIMBS}}',cl)
t=re.sub(r'\{\{DRAW (.*?\))\}\}(?=\n)',draw,t,flags=re.S)
out=S+'/wt/design/docs/places/'+pid+'.md'; os.makedirs(os.path.dirname(out),exist_ok=True)
open(out,'w',encoding='utf8').write(t+'\n')
# quotes
norm=lambda s:re.sub(r'\s+',' ',s.replace('’',"'").replace('‘',"'").replace('“','"').replace('”','"').replace('—','-').replace('–','-')).lower()
T=''.join(norm(rd(W+f)) for f in src)
sec=t.split('## 2.')[0]
bad=0
for q in re.findall(r'“([^”]+)”',t):
    for part in re.split(r'\s*(?:…|\. \. \.|\[[^\]]*\])\s*',q):
        part=norm(part).strip(' .,;:')
        if len(part)>3 and part not in T: print('NOT IN TALE:',part[:140]); bad+=1
print('lines',t.count('\n')+1,'quotes unproved',bad)
ids=set(re.findall(r'^- ([a-z0-9_]+) — ',''.join(open(S+'/assets/lists/'+f).read()+'\n' for f in os.listdir(S+'/assets/lists')),re.M))
nj=S+'/assets/needs/'+pid+'.json'
if os.path.exists(nj):
    N=json.load(open(nj)); own=[n for n in N if 'words' in n]; com=[n for n in N if 'words' not in n]
    for n in com:
        if n['id'] not in ids: print('NO SUCH COMMON',n['id'])
    for n in own:
        miss=[k for k in('what','words','not','size','count','where','breaks','moves','weight') if k not in n]
        if miss: print('OWN lacks',n['id'],miss)
        if not 150<=len(n['words'])<=1400: print('WORDS length',n['id'],len(n['words']))
        if n['id'] in ids: print('OWN clashes',n['id'])
    ch=plan.load(D+'.md')[1]
    for n in N:
        w=n['where']
        for c in re.findall(r'(?:^|; )([a-z_]+)(?=[:,])',w):
            if c not in ch: print('where names no chamber:',n['id'],c)
    dup=[n['id'] for n in N]; print('needs own',len(own),'common',len(com),'dups',[d for d in set(dup) if dup.count(d)>1])

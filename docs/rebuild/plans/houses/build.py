"""python3 build.py <id>: template <id>.md.in with {{C:id}}, {{PLAN:f[:step:rows]}}, {{SECTION:axis:at}}, {{WAYS}}, {{N}}, {{F}} -> docs/places/<id>.md; then verifies quotes"""
import sys,re,importlib,json
S='$S'
def norm(t): return re.sub(r'\s+',' ',t.replace('“','"').replace('”','"').replace('’',"'").replace('‘',"'")).strip()
T={}
for k,f in dict(DWH='dwh1',SH='sh1',TD='td1',TOM='tom',SHH='shh1',U='u').items(): T[k]=norm(open(f'{S}/tales_houses/{f}.txt').read())
for id in sys.argv[1:]:
    P=importlib.import_module(id).P; E=P.check()
    for e in E: print(id,'PLAN',e)
    t=open(f'{S}/plans_houses/{id}.md.in').read()
    used=set()
    def rep(m):
        a=m.group(1).split(':')
        if a[0]=='C': used.add(a[1]); return P.measure(a[1])
        if a[0]=='PLAN':
            st=float(a[2]) if len(a)>2 else 1; rw=float(a[3]) if len(a)>3 else 2
            return '```\n'+P.draw(a[1],st,rw)+'\n'+P.key(a[1])+'\n```'
        if a[0]=='SECTION': 
            st=float(a[3]) if len(a)>3 else 1; rw=float(a[4]) if len(a)>4 else 1
            return '```\n'+P.section(a[1],float(a[2]),st,rw)+'\n```'
        if a[0]=='WAYS': return P.ways()
        if a[0]=='N': return str(len(P.order))
        if a[0]=='F': return str(sum(c['foes'] for c in P.C.values()))
        raise SystemExit('?? '+m.group(1))
    o=re.sub(r'\{\{([^}]+)\}\}',rep,t)
    for k in P.order:
        if k not in used: print(id,'no measure for',k)
    # quotes: list items beginning with  - "..." (KEY)
    sec=o.split('\n## ')[1]; n=0
    for m in re.finditer(r'"([^"]+)" \((DWH|SH|TD|TOM|SHH|U)\)',norm(sec) and sec):
        n+=1
        for part in re.split(r'\s*\.\.\.\s*',m.group(1)):
            if norm(part).strip(' ,.;') not in T[m.group(2)]: print(id,'QUOTE not found',m.group(2),':',part[:90])
    open(f'{S}/wt/design/docs/places/{id}.md','w').write(o)
    print(id,'lines',o.count('\n')+1,'quotes',n,'chambers',len(P.order),'foes',sum(c['foes'] for c in P.C.values()))

"""Checks the plan tables of a place's book and draws its floors. usage: plan.py book.md [--draw spec] """
import re, sys, math
from shapely.geometry import Polygon, Point, LineString, box
from shapely import affinity
from shapely.ops import nearest_points

def nums(s): return [float(v) for v in re.findall(r'-?\d*\.?\d+', s.replace('−','-'))]
def rows(text, head):
    out=[]; on=False
    for l in text.split('\n'):
        if l.strip().startswith('|'):
            c=[x.strip() for x in l.strip().strip('|').split('|')]
            if len(c)>=len(head) and all(x.lower().startswith(h) for x,h in zip(c,head)) and c[0].lower()==head[0]: on=True; continue
            if on and set(''.join(c))<=set('-: '): continue
            if on: out.append(c)
        else: on=False
    return out
def outline(s,at,turn):
    s=s.replace('−','-').replace('×','x')
    k=s.split()[0]
    x,z=at if at else (0,0)
    def put(p):  # local u right, v north -> x east, z south
        p=affinity.scale(p,1,-1,origin=(0,0))      # v up -> z negative
        p=affinity.rotate(p,turn,origin=(0,0))     # clockwise from above, with z down the page: shapely's positive turn in x,z(down) is clockwise
        return affinity.translate(p,x,z)
    n=nums(s[len(k):].replace('x',' ')) if k not in('poly','cave') else None
    if k=='rect': w,l=n[:2]; return put(box(-w/2,-l/2,w/2,l/2))
    if k=='apse':
        w,l=n[:2]; r=w/2
        pts=[(-w/2,-l/2),(w/2,-l/2),(w/2,l/2-r)]+[(r*math.cos(a),l/2-r+r*math.sin(a)) for a in [math.pi*i/8 for i in range(1,8)]]+[(-w/2,l/2-r)]
        return put(Polygon(pts))
    if k in('round','ngon'):
        r=n[-1] if k=='ngon' else n[0]; m=24 if k=='round' else int(n[0]); 
        return put(Polygon([(r*math.cos(2*math.pi*i/m),r*math.sin(2*math.pi*i/m)) for i in range(m)]))
    if k=='oval':
        w,l=n[:2]; return put(Polygon([(w/2*math.cos(2*math.pi*i/32),l/2*math.sin(2*math.pi*i/32)) for i in range(32)]))
    if k in('poly','cave'):
        v=nums(s[len(k):]); return Polygon(list(zip(v[0::2],v[1::2])))
    raise SystemExit('shape? '+s)

def load(path):
    t=open(path,encoding='utf8').read()
    ch={}
    for c in rows(t,['id','kind','outline']):
        cid=c[0].strip('`* ').split()[0].strip('`*')
        at=nums(c[3]); at=tuple(at[:2]) if len(at)>=2 else None
        turn=nums(c[4])[0] if nums(c[4]) else 0
        fl,sp,top=[nums(c[i])[0] for i in(5,6,7)]
        foes=nums(c[8])[0] if len(c)>8 and nums(c[8]) else 0
        ch[cid]=dict(id=cid,kind=c[1],shape=c[2],p=outline(c[2],at,turn),floor=fl,spring=sp,top=top,foes=foes)
    ways=[]
    for c in rows(t,['from','to','at']):
        a=c[0].strip('`'); b=c[1].strip('`'); at=nums(c[2]); sill=nums(c[3])[0]; wh=nums(c[4].replace('×','x').replace('x',' '))
        ways.append(dict(a=a,b=b,at=at[:2],sill=sill,w=wh[0],h=wh[1],state=c[5] if len(c)>5 else ''))
    fl=[]
    for c in rows(t,['chamber','climb','from']):
        fl.append((c[0].strip('`'),c[1],nums(c[2])[0],nums(c[3])[0],nums(c[4])[0] if nums(c[4]) else 0,c[5] if len(c)>5 else ''))
    return t,ch,ways,fl

def check(path):
    t,ch,ways,fl=load(path); bad=0
    ids=list(ch)
    for c in ch.values():
        if not c['p'].is_valid: print('INVALID outline',c['id']); bad+=1
        if c['spring']<c['floor'] or c['top']<c['spring']: print('HEIGHTS?',c['id'],c['floor'],c['spring'],c['top']); bad+=1
    for i,a in enumerate(ids):
        for b in ids[i+1:]:
            A,B=ch[a],ch[b]
            d=A['p'].distance(B['p']); 
            gapy=max(A['floor'],B['floor'])-min(A['top'],B['top']) # >0: apart in height
            yover=not(A['floor']-.5>=B['top']+.5-1e-6 or B['floor']-.5>=A['top']+.5-1e-6)
            if d<1-1e-6 and yover: print('MEET',a,b,'plan gap %.2f'%d,'heights',(A['floor'],A['top']),(B['floor'],B['top'])); bad+=1
    for w in ways:
        a=ch.get(w['a']); b=ch.get(w['b']) if w['b'] not in('open air','the open air','—','air') else None
        if a is None or (b is None and w['b'] not in('open air','the open air','—','air')): print('WAY to unknown',w['a'],w['b']); bad+=1; continue
        P=Point(w['at']); da=a['p'].distance(P); 
        if b is not None:
            db=b['p'].distance(P); 
            pa=nearest_points(a['p'],P)[0]; pb=nearest_points(b['p'],P)[0]
            L=pa.distance(pb)
            if a['p'].contains(P) or b['p'].contains(P): print('WAY at inside a chamber',w['a'],w['b'],w['at']); bad+=1
            if L>4.01: print('LONG way %.1f m'%L,w['a'],w['b']); bad+=1
            body=LineString([pa,pb]).buffer(w['w']/2+.3,cap_style=2) if L>.05 else P.buffer(.3)
            for c in ch.values():
                if c['id'] in(w['a'],w['b']): continue
                if c['p'].intersects(body) and not(c['floor']-.5>w['sill']+w['h'] or c['top']+.5<w['sill']): print('WAY crosses',w['a'],w['b'],'third',c['id']); bad+=1
            for c in(a,b):
                if not(c['floor']-.46<=w['sill']<=c['top']): print('SILL out of',c['id'],w['a'],w['b'],w['sill']); bad+=1
                if w['sill']+w['h']>c['top']+.05: print('HEAD above roof',c['id'],w['a'],w['b'],w['sill']+w['h'],c['top']); bad+=1
        else:
            if da>1.6: print('OUTER way off wall',w['a'],da); bad+=1
        walked=not re.search('window|balcony|seen',w['state'])
        if walked and (w['w']<1.1 or w['h']<2.2): print('SMALL way',w['a'],w['b']); bad+=1
    # reach
    g={i:set() for i in ids}
    for w in ways:
        if w['a'] in g and w['b'] in g and not re.search('window|balcony|seen',w['state']): g[w['a']].add(w['b']); g[w['b']].add(w['a'])
    seen={ids[0]}; st=[ids[0]]
    while st:
        for n in g[st.pop()]:
            if n not in seen: seen.add(n); st.append(n)
    if set(ids)-seen: print('UNREACHED',set(ids)-seen); bad+=1
    for f in fl:
        rise=abs(f[3]-f[2]); run=f[4]
        if run:
            s=math.degrees(math.atan2(rise,run)); lim=24.1 if 'ramp' in f[1] else 38.05
            flag='' if s<=lim else '  TOO STEEP'
            if flag: bad+=1
            print('  climb %-14s %-10s %6.1f ->%6.1f run %5.1f  %.1f deg%s'%(f[0],f[1][:10],f[2],f[3],run,s,flag))
        elif 'ladder' in f[1] and rise>12: print('LADDER too long',f); bad+=1
        if f[0] not in ch: print('climb in unknown',f[0]); bad+=1
        else:
            c=ch[f[0]]
            for y in f[2:4]:
                if not(c['floor']-.01<=y<=c['top']): print('climb out of chamber',f,c['floor'],c['top']); bad+=1
    xs=[b for c in ch.values() for b in c['p'].bounds]
    print('chambers',len(ch),'ways',len(ways),'foes',sum(c['foes'] for c in ch.values()),'area %.0f'%sum(c['p'].area for c in ch.values()),'faults',bad)
    ups=[c for c in ch.values() if c['top']>0.6]
    print('surface/near-surface extents x %.1f..%.1f z %.1f..%.1f'%(min(c['p'].bounds[0] for c in ups),max(c['p'].bounds[2] for c in ups),min(c['p'].bounds[1] for c in ups),max(c['p'].bounds[3] for c in ups)))
    print('all extents x %.1f..%.1f z %.1f..%.1f y %.1f..%.1f'%(min(c['p'].bounds[0] for c in ch.values()),max(c['p'].bounds[2] for c in ch.values()),min(c['p'].bounds[1] for c in ch.values()),max(c['p'].bounds[3] for c in ch.values()),min(c['floor'] for c in ch.values()),max(c['top'] for c in ch.values())))
    return ch,ways

def plan(path,ids,sx=1.5,sz=3.0,marks={}):
    """A plan of the chambers named, seen from above, north up."""
    _,ch,ways,_=load(path); C=[ch[i] for i in ids]
    x0=min(c['p'].bounds[0] for c in C)-sx; x1=max(c['p'].bounds[2] for c in C)+sx
    z0=min(c['p'].bounds[1] for c in C)-sz; z1=max(c['p'].bounds[3] for c in C)+sz
    W=int((x1-x0)/sx)+1; H=int((z1-z0)/sz)+1
    G=[[' ']*W for _ in range(H)]
    def cell(x,z): return int((x-x0)/sx),int((z-z0)/sz)
    for c in C:
        for j in range(H):
            for i in range(W):
                if c['p'].buffer(.01).contains(Point(x0+(i+.5)*sx,z0+(j+.5)*sz)): G[j][i]='.'
        # edge
    for c in C:
        ins=lambda i,j:c['p'].contains(Point(x0+(i+.5)*sx,z0+(j+.5)*sz))
        for j in range(H):
            for i in range(W):
                if ins(i,j) and not(ins(i-1,j) and ins(i+1,j) and ins(i,j-1) and ins(i,j+1)): G[j][i]='#'
    for w in ways:
        if w['a'] in ids and (w['b'] in ids or w['b'] in('open air','the open air')):
            i,j=cell(*w['at']); 
            if 0<=i<W and 0<=j<H: G[j][i]='+' if not re.search('window|balcony|seen',w['state']) else '='
    for c in C:
        q=c['p'].representative_point(); m=c['p'].centroid; q=m if c['p'].contains(m) else q
        i,j=cell(q.x,q.y); n=c['id']; b=c['p'].bounds; room=int((b[2]-b[0])/sx)-2
        n=marks.get(c['id'],n)[:max(3,room)]
        for k,chh in enumerate(n):
            ii=i-len(n)//2+k
            if 0<=ii<W: G[j][ii]=chh
    for k,(x,z,s) in marks.get('@',{}).items() if isinstance(marks.get('@'),dict) else []:
        i,j=cell(x,z)
        for q,chh in enumerate(s):
            if 0<=i+q<W and 0<=j<H: G[j][i+q]=chh
    out=[''.join(r).rstrip() for r in G]
    print('x %.0f (left) to %.0f (right), z %.0f (top, north) to %.0f; one sign is %.1f m across, one line %.1f m'%(x0,x1,z0,z1,sx,sz)); print('\n'.join(out))
def section(path,ids,axis='z',sh=1.5,sv=3.0,marks={},flip=False):
    _,ch,ways,_=load(path); C=[ch[i] for i in ids]; a,b=(1,3) if axis=='z' else (0,2)
    h0=min(c['p'].bounds[a] for c in C)-sh; h1=max(c['p'].bounds[b] for c in C)+sh
    y0=min(c['floor'] for c in C); y1=max(c['top'] for c in C)
    W=int((h1-h0)/sh)+1; H=int((y1-y0)/sv)+2
    G=[[' ']*W for _ in range(H)]
    for c in C:
        i0=int((c['p'].bounds[a]-h0)/sh); i1=int((c['p'].bounds[b]-h0)/sh); j1=int(round((y1-c['floor'])/sv)); j0=min(j1-1,int(round((y1-c['top'])/sv)))
        for i in range(i0,i1+1): 
            G[j1][i]='='; G[j0][i]='-' if G[j0][i]==' ' else G[j0][i]
        for j in range(j0+1,j1): G[j][i0]='|'; G[j][i1]='|'
        n=marks.get(c['id'],c['id'])[:max(3,i1-i0-1)]
        jm=min(j1-1,(j0+j1+1)//2) if j1-j0>1 else j0
        for k,chh in enumerate(n): 
            ii=(i0+i1)//2-len(n)//2+k
            if 0<=ii<W: G[jm][ii]=chh
    lab=lambda j:'%5.0f '%(y1-j*sv)
    print('%s from %.0f (left) to %.0f; one sign %.1f m, one line %.1f m'%(axis,h0,h1,sh,sv)); 
    for j in range(H):
        r=G[j][::-1] if flip else G[j]; print((lab(j)+''.join(r)).rstrip())
if __name__=='__main__':
    p=sys.argv[1]; check(p)

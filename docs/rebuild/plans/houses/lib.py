"""A plan in metres, checked: outlines, storeys, ways, stairs, footprint; and drawn in characters."""
import math, itertools
def rect(x0,x1,z0,z1): return [(x0,z0),(x1,z0),(x1,z1),(x0,z1)]
def ell(cx,cz,rx,rz,n=24): return [(cx+rx*math.cos(2*math.pi*i/n),cz+rz*math.sin(2*math.pi*i/n)) for i in range(n)]
def inside(p,poly):
    x,z=p; c=False; n=len(poly)
    for i in range(n):
        (x1,z1),(x2,z2)=poly[i],poly[(i+1)%n]
        if (z1>z)!=(z2>z) and x<(x2-x1)*(z-z1)/(z2-z1)+x1: c=not c
    return c
def pseg(p,a,b):
    dx,dz=b[0]-a[0],b[1]-a[1]; L=dx*dx+dz*dz
    t=0 if L==0 else max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L))
    return math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz)
def pdist(p,poly): return min(pseg(p,poly[i],poly[(i+1)%len(poly)]) for i in range(len(poly)))
def cross(a,b,c,d):
    o=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0])
    return (o(a,b,c)>0)!=(o(a,b,d)>0) and (o(c,d,a)>0)!=(o(c,d,b)>0)
def polydist(P,Q):
    if any(inside(p,Q) for p in P) or any(inside(q,P) for q in Q): return 0
    for i in range(len(P)):
        for j in range(len(Q)):
            if cross(P[i],P[(i+1)%len(P)],Q[j],Q[(j+1)%len(Q)]): return 0
    return min(min(pdist(p,Q) for p in P),min(pdist(q,P) for q in Q))
class Plan:
    def __init__(s,id,foot,border): s.id=id; s.C={}; s.W=[]; s.foot=foot; s.border=border; s.order=[]
    def ch(s,id,poly,y,high,rise=0,levels=(),flights=(),ladders=(),foes=0,floor=None,under=False,pits=(),kind='hall',mark=(),top=None,deep=0):
        s.C[id]=dict(poly=poly,y=y,top=(y+high+rise) if top is None else top,levels=[y]+list(levels),flights=flights,ladders=ladders,foes=foes,floor=floor,under=under,pits=pits,kind=kind,mark=mark,deep=deep,high=high,rise=rise); s.order.append(id)
    def way(s,a,b,at,y,wide=2.4,high=3.0,kind='open',note=''): s.W.append(dict(a=a,b=b,at=at,y=y,wide=wide,high=high,kind=kind,note=note))
    def measure(s,id):
        c=s.C[id]; f=lambda v:('%.1f'%v).rstrip('0').rstrip('.').replace('-','\u2212') if abs(v)>1e-9 else '0'
        xs=[p[0] for p in c['poly']]; zs=[p[1] for p in c['poly']]; x0,x1,z0,z1=min(xs),max(xs),min(zs),max(zs)
        form='outline (x, z): '+' '.join(f"({f(a)}, {f(b)})" for a,b in c['poly']) if not (len(c['poly'])==4 and len(set(xs))==2 and len(set(zs))==2) and len(c['poly'])<20 else ''
        if len(c['poly'])>=20:
            rx,rz=(x1-x0)/2,(z1-z0)/2; form=f"round, radius {f(rx)}" if abs(rx-rz)<.05 else f"oval, {f(2*rx)} by {f(2*rz)}"
        lv=[l for l in c['levels'][1:]]
        t=f"x {f(x0)} to {f(x1)}, z {f(z0)} to {f(z1)} ({f(x1-x0)} by {f(z1-z0)}); middle ({f((x0+x1)/2)}, {f((z0+z1)/2)}); floor {f(c['y'])}"
        if lv: t+=', decks at '+', '.join(f(l) for l in lv)
        t+=f"; {f(c['high'])} high"+(f" and {f(c['rise'])} of roof over it" if c['rise'] else '')
        if form: t+='; '+form
        return f"`{c['kind']}`; "+t
    def ways(s):
        f=lambda v:('%.1f'%v).rstrip('0').rstrip('.').replace('-','\u2212') if abs(v)>1e-9 else '0'
        L=['| From, to | At (x, z), sill | Broad, high | Kind | Form and leaf |','|---|---|---|---|---|']
        for w in s.W: L.append(f"| `{w['a']}` \u2192 "+(f"`{w['b']}`" if w['b'] else 'the open air')+f" | ({f(w['at'][0])}, {f(w['at'][1])}), {f(w['y'])} | {f(w['wide'])} by {f(w['high'])} | {w['kind']} | {w['note']} |")
        return '\n'.join(L)
    def key(s,floor):
        ids=[k for k in s.order if s.C[k]['floor'] and floor in (s.C[k]['floor'] if isinstance(s.C[k]['floor'],(list,tuple)) else [s.C[k]['floor']])]
        return ' · '.join(f"{s.order.index(k)+1} {k}" for k in ids)
    def check(s):
        E=[]
        for a,b in itertools.combinations(s.order,2):
            A,B=s.C[a],s.C[b]
            v=max(B['y']-B['deep']-A['top'],A['y']-A['deep']-B['top'])
            if v>=1.0-1e-6: continue
            d=polydist(A['poly'],B['poly'])
            if d<1.0-1e-6: E.append(f'MEET {a} / {b}: {d:.2f} m apart in plan, {v:.2f} m in height')
        for w in s.W:
            nm=f"{w['a']}>{w['b']}"
            if w['kind']=='drop' and all(inside(w['at'],s.C[k]['poly']) for k in (w['a'],w['b'])): continue
            for k in (w['a'],w['b']):
                if k is None: continue
                c=s.C[k]; d=pdist(w['at'],c['poly'])
                if d>2.9: E.append(f'WAY {nm}: {d:.1f} m from the wall of {k}')
                if inside(w['at'],c['poly']) and d>.35: E.append(f'WAY {nm}: inside {k} by {d:.1f}')
                if min(abs(w['y']-l) for l in c['levels'])>.45 and not (w['kind'] in('drop','window','balcony')): E.append(f"WAY {nm}: sill {w['y']} meets no floor of {k} {c['levels']}")
                if w['y']+w['high']>c['top']+.05 and w['kind']!='drop': E.append(f"WAY {nm}: head {w['y']+w['high']:.1f} over the roof of {k} ({c['top']:.1f})")
                if w['y']<c['y']-c['deep']-.5: E.append(f"WAY {nm}: sill under {k}")
            if w['kind'] in('open','shortcut') and (w['wide']<1.1 or w['high']<2.2): E.append(f'WAY {nm}: too small')
            if w['b']:
                for k in s.order:
                    if k in (w['a'],w['b']): continue
                    c=s.C[k]
                    if c['y']-c['deep']-.5<w['y']+w['high'] and c['top']+.5>w['y']-.5 and (inside(w['at'],c['poly']) or pdist(w['at'],c['poly'])<w['wide']/2*.0+.3): E.append(f'WAY {nm}: runs into {k}')
        for k in s.order:
            c=s.C[k]
            for f in c['flights']:
                run,rise,lim=f[0],f[1],(24 if len(f)>2 and f[2]=='ramp' else 38)
                a=math.degrees(math.atan2(abs(rise),run))
                if a>lim+.05: E.append(f'FLIGHT in {k}: {a:.1f} deg ({run}x{rise})')
            for l in c['ladders']:
                if abs(l)>12: E.append(f'LADDER in {k}: {l} m')
            xs=[p[0] for p in c['poly']]; zs=[p[1] for p in c['poly']]
            box=s.border if (c['under'] or c['top']<=-.4) else s.foot
            if min(xs)<box[0]-.01 or max(xs)>box[1]+.01 or min(zs)<box[2]-.01 or max(zs)>box[3]+.01: E.append(f"{k}: outside {'border' if box is s.border else 'footprint'} x {min(xs):.1f}..{max(xs):.1f} z {min(zs):.1f}..{max(zs):.1f}")
        # reach
        seen={s.order[0]}; todo=[s.order[0]]
        while todo:
            q=todo.pop()
            for w in s.W:
                if w['kind'] in('window','balcony') or w['b'] is None: continue
                for a,b in((w['a'],w['b']),(w['b'],w['a'])):
                    if a==q and b not in seen: seen.add(b); todo.append(b)
        for k in s.order:
            if k not in seen: E.append(f'{k}: not reached')
        return E
    def draw(s,floor,step=1.0,rows=2.0,box=None,labels=True):
        ids=[k for k in s.order if s.C[k]['floor'] and floor in (s.C[k]['floor'] if isinstance(s.C[k]['floor'],(list,tuple)) else [s.C[k]['floor']])]
        P=[p for k in ids for p in s.C[k]['poly']]
        x0,x1=min(p[0] for p in P)-step,max(p[0] for p in P)+step; z0,z1=min(p[1] for p in P)-rows,max(p[1] for p in P)+rows
        nx=int(math.ceil((x1-x0)/step)); nz=int(math.ceil((z1-z0)/rows)); G=[[' ']*nx for _ in range(nz)]
        for j in range(nz):
            for i in range(nx):
                p=(x0+(i+.5)*step,z0+(j+.5)*rows)
                for k in ids:
                    c=s.C[k]
                    if inside(p,c['poly']):
                        G[j][i]='.'
                        for pit in c['pits']:
                            if inside(p,pit): G[j][i]='~'
                    else:
                        # wall cell: within one cell of outline
                        q=pdist(p,c['poly'])
                        if q<max(step*.75,rows*.55) and G[j][i]==' ':
                            G[j][i]='#'
        for k in ids:
            for (mx,mz,ch) in s.C[k]['mark']:
                i,j=int((mx-x0)/step),int((mz-z0)/rows)
                for n,cc in enumerate(ch):
                    if 0<=j<nz and 0<=i+n<nx: G[j][i+n]=cc
        for w in s.W:
            band=getattr(s,'bands',{}).get(floor,(-999,999))
            if (w['a'] in ids or w['b'] in ids) and band[0]<=w['y']<=band[1]:
                i,j=int((w['at'][0]-x0)/step),int((w['at'][1]-z0)/rows)
                lev=[k for k in (w['a'],w['b']) if k in ids]
                if 0<=j<nz and 0<=i<nx: G[j][i]={'open':'+','shortcut':'X','drop':'v','window':'"','balcony':'"'}[w['kind']]
        if labels:
            for n,k in enumerate(ids):
                c=s.C[k]; xs=[p[0] for p in c['poly']]; zs=[p[1] for p in c['poly']]
                num=str(s.order.index(k)+1)
                best=None
                for j in range(nz):
                    for i in range(nx-len(num)):
                        if all(G[j][i+m]=='.' for m in range(len(num))):
                            p=(x0+(i+.5+len(num)/2)*step,z0+(j+.5)*rows)
                            if inside(p,c['poly']):
                                d=pdist(p,c['poly'])
                                if best is None or d>best[0]: best=(d,i,j)
                if best:
                    for m,cc in enumerate(num): G[best[2]][best[1]+m]=cc
        L=[''.join(r).rstrip() for r in G]
        while L and not L[0]: L.pop(0)
        while L and not L[-1]: L.pop()
        return f'x {x0+step:.0f} to {x1-step:.0f} (left to right), z {z0+rows:.0f} to {z1-rows:.0f} (top to bottom); one character = {step:g} m across, one line = {rows:g} m\n'+'\n'.join(L)
    def section(s,axis,at,step=1.0,rows=1.0,half=3.0,ids=None):
        """cut along x (axis='x', at a z) or along z (axis='z', at an x)"""
        ids=ids or s.order; R=[]
        for k in ids:
            c=s.C[k]
            ts=[]
            vals=[p[0 if axis=='x' else 1] for p in c['poly']]
            for t10 in range(int(min(vals)*2)-1,int(max(vals)*2)+2):
                t=t10/2
                for off in ([0]):
                    p=(t,at+off) if axis=='x' else (at+off,t)
                    if inside(p,c['poly']): ts.append(t)
            if ts: R.append((k,min(ts),max(ts),c['y']-c['deep'],c['top']))
        if not R: return ''
        a0=min(r[1] for r in R)-1; a1=max(r[2] for r in R)+1; y0=min(r[3] for r in R)-1; y1=max(r[4] for r in R)+1
        nx=int((a1-a0)/step)+1; ny=int((y1-y0)/rows)+1
        G=[['#' if y1-(j+.5)*rows<0 else ' ']*nx for j in range(ny)]
        for k,b0,b1,l,h in R:
            for j in range(ny):
                y=y1-(j+.5)*rows
                if l<=y<=h:
                    for i in range(nx):
                        t=a0+(i+.5)*step
                        if b0<=t<=b1: G[j][i]='.'
        for k,b0,b1,l,h in R:
            num=str(s.order.index(k)+1); j=int((y1-(l+h)/2)/rows); i=int(((b0+b1)/2-a0)/step)-len(num)//2
            for m,cc in enumerate(num):
                if 0<=j<ny and 0<=i+m<nx: G[j][i+m]=cc
        out=[]
        for j,r in enumerate(G):
            y=y1-(j+.5)*rows
            lab=f'{y:6.0f} ' if j%4==0 else '       '
            out.append(lab+''.join(r).rstrip())
        return f"{axis} {a0+1:.0f} to {a1-1:.0f} (left to right) at {'z' if axis=='x' else 'x'} {at:g}; one character = {step:g} m across, one line = {rows:g} m up; heights at the left\n"+'\n'.join(out)
    def report(s):
        E=s.check(); print('==',s.id,len(s.order),'chambers',sum(c['foes'] for c in s.C.values()),'foes; peopled',sum(1 for c in s.C.values() if c['foes']))
        for e in E: print('  ',e)
        if not E: print('   sound')

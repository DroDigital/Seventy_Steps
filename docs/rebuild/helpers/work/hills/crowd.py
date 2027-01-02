"""crowd.py <id>: do two things stand in one another, in a doorway, in the ring, or a creature in a thing? (boxes stand with their backs to the near wall)"""
import sys, re, json, glob, math, importlib
from shapely.geometry import Polygon, Point, box
from shapely import affinity
S='$S'; id=sys.argv[1]
m=importlib.import_module(id); size={}
for f in glob.glob(S+'/assets/lists/*.md'):
    for l in open(f,encoding='utf8'):
        q=re.match(r'- `?([a-z0-9_]+)`? — ',l); d=re.search(r'— ([\d.]+) ?× ?([\d.]+) ?× ?([\d.]+)',l)
        if q and d: size[q[1]]=[float(v) for v in d.groups()]
for q in json.load(open(f'{S}/assets/needs/{id}.json')):
    if 'size' in q: size[q['id']]=q['size']
no={t[1] for t in m.THINGS if t[1] not in size}
if no: print('no size known:',sorted(no))
def foot(t):
    c=m.P.ch[t[0]]; w,h,d=size.get(t[1],[.5,.5,.5]); P=Point(t[2],t[3]); e=c.poly.exterior; dist=e.distance(P)
    if dist < d/2+.9:
        q=list(e.coords); k=min(range(len(q)-1), key=lambda i: __import__('shapely').geometry.LineString([q[i],q[i+1]]).distance(P))
        a=math.degrees(math.atan2(q[k+1][1]-q[k][1],q[k+1][0]-q[k][0]))
        b=affinity.rotate(box(t[2]-w/2,t[3]-d/2,t[2]+w/2,t[3]+d/2),a,origin=(t[2],t[3]),use_radians=False)
        # push it clear of the wall, as the builder will
        nx,nz=(c.poly.centroid.x-t[2],c.poly.centroid.y-t[3]); L=math.hypot(nx,nz) or 1
        out=b.difference(c.poly).area
        return b,h,out/b.area
    return P.buffer(min(w,d)/2),h,0
F=[(t,*foot(t)) for t in m.THINGS]
over={'beam'}
for i,(t,a,h,out) in enumerate(F):
    if out>.35: print(f'  in the wall {out:.0%}: {t[1]} {t[0]} ({t[2]},{t[3]})')
    for (u,b,g,_) in F[i+1:]:
        if t[0]!=u[0] or t[4]+h<=u[4]+.02 or u[4]+g<=t[4]+.02: continue
        o=a.intersection(b).area/min(a.area,b.area)
        if o>.2: print(f'  {o:.0%} in one another: {t[1]} ({t[2]},{t[3]}) and {u[1]} ({u[2]},{u[3]}) in {t[0]} | {t[5][:40]} | {u[5][:40]}')
    R=getattr(m,'RING',None)
    if R and t[0]==R['chamber'] and a.distance(Point(R['x'],R['z']))<R['r']-.05: print(f'  in the ring: {t[1]} ({t[2]},{t[3]}) {a.distance(Point(R["x"],R["z"])):.1f}')
    for w in m.P.ways:
        if w.kind in('window',) or t[0] not in (w.a,w.b): continue
        c=m.P.ch[t[0]]; e=c.poly.exterior; q=e.interpolate(e.project(Point(w.at)))
        if t[4]<w.y+w.high and t[4]+h>w.y+.3 and a.distance(q)<min(.7,w.wide/2-.1): print(f'  in the door {w.a}-{w.b}: {t[1]} ({t[2]},{t[3]}) {t[5][:50]}')
for f in m.FOES:
    for (t,a,h,_) in F:
        if t[0]==f[0] and abs(t[4]-f[4])<1.5 and h>.4 and a.buffer(.35).contains(Point(f[2],f[3])): print(f'  {f[1]} stands in {t[1]} at ({f[2]},{f[3]}) of {f[0]}')

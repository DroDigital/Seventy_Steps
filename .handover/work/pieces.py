# how many triangles each piece of a worn model's sheet has taken, level by level, beside what the shipped model had there (by area)
import sys, os, numpy as np
R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R,R+'/creatures']
import s7m, repaint
S='/tmp/claude-0/s/094454384426/scratchpad'
def lods(path):
    meta, blob = s7m.unpack(open(path,'rb').read())
    return meta, [repaint.level({**meta,'lods':[meta['lods'][k]]}, blob, np.zeros(3)) for k in range(len(meta['lods']))]
def area(l):
    p=l['pos'][l['tris']]; return 0.5*np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)
names=sys.argv[1:] or sorted(f[:-4] for f in os.listdir(S+'/worn') if f.endswith('.s7m'))
rows=[]
for n in names:
    try: meta, L = lods(f'{S}/worn/{n}.s7m'); bm, B = lods(f'{S}/bare/{n}.s7m')
    except Exception as e: print(n,'?',e); continue
    if 'sheet' not in meta: continue
    W,H = meta['sheet']['size']; out=[]
    for k,p in enumerate(meta['sheet']['pieces']+[{'texture':'(code)','at':[0,0],'size':[0,0]}]):
        cells=[]
        for lv,(l,b) in enumerate(zip(L,B)):
            mid=l['uv'][l['tris']].mean(1); x,y=mid[:,0]*W,(1-mid[:,1])*H; a=area(l)
            on=np.zeros(len(mid),bool)
            inn=lambda q:(x>=q['at'][0])&(x<q['at'][0]+q['size'][0])&(y>=q['at'][1])&(y<q['at'][1]+q['size'][1])
            if p['texture']=='(code)': on=~np.any([inn(q) for q in meta['sheet']['pieces']],0)
            else: on=inn(p)
            cells.append((int(on.sum()), a[on].sum()/a.sum(), on.sum()/max(1,len(b['tris'])*a[on].sum()/a.sum())))
        out.append((p['texture'],cells))
    total=[len(l['tris']) for l in L]; was=[len(b['tris']) for b in B]
    rows.append((total[0],n,total,was,out))
for _,n,total,was,out in sorted(rows,reverse=True):
    print(f'{n}: {"/".join(map(str,was))} -> {"/".join(map(str,total))}')
    for t,c in out:
        if c[0][0] or c[2][0]: print(f'    {t:30s} '+'  '.join(f'{a:6d} ({s*100:4.1f}% of the skin, x{g:4.1f})' for a,s,g in c))

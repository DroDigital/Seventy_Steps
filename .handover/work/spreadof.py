"""spreadof.py <id>...: of each worn model, per level: how many triangles lie on each piece of its sheet, and how many the bare model had nearest to it"""
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, s7m, repaint, wear
S='/tmp/claude-0/s/094454384426/scratchpad/'
for name in sys.argv[1:]:
    m,b=s7m.unpack(open(f'{S}worn/{name}.s7m','rb').read())
    sh=m['sheet']; W,H=sh['size']
    print(name,sh['size'],[ (p['texture'],p['size'][0]) for p in sh['pieces']],len(sh['patches']))
    for k in range(3):
        l=wear.level(m,b,k,np.zeros(3))
        mid=l['uv'][l['tris']].mean(1)*[W,1]; y=(1-l['uv'][l['tris']].mean(1)[:,1])*H; x=mid[:,0]
        p=l['pos'][l['tris']]; area=0.5*np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)
        out=[]
        for q in sh['pieces']:
            on=(x>=q['at'][0])&(x<q['at'][0]+q['size'][0])&(y>=q['at'][1])&(y<q['at'][1]+q['size'][1])
            out.append(f"{q['texture']} {on.sum()} ({area[on].sum():.1f} m2)")
        print('  level',k,len(l['tris']),'; '.join(out))

"""gk_reach.py [clip ...]: how far what strikes is from the game's hit sphere on each active frame, and where the ice leaves the claw."""
import sys, os, json
S='/tmp/claude-0/s/094454384426/scratchpad'; R='/home/user/Seventy_Steps/tools/creatures'
sys.path[:0]=[R, R+'/creatures']
import numpy as np
import gnoph_keh as mod, keykit
from rig import qrot
sk=mod.skeleton(); game=json.load(open(R+'/build/game.json'))['gnoph_keh']
want=sys.argv[1:] or list(mod.STRIKES)+list(mod.LOOSES)
def at(rot,pos,f,anchor):
    wq,wp=sk.world({n:rot[f,j] for j,n in enumerate(sk.names)},{n:pos[f,j] for j,n in enumerate(sk.names)})
    bone,a=mod.ANCHORS[anchor]; b=sk.index(bone)
    return wp[b]+qrot(wq[b],np.asarray(a)-sk.head[b])
for c in mod.clips(sk):
    if c.name not in want: continue
    rot,pos,notes=keykit.solve_clip(mod,sk,c); mv=game['moves'][c.name]
    for l in sorted(notes)+keykit.qa(mod,sk,c,rot,pos): print('WARN',l)
    if 'hit' in mv and c.name in mod.STRIKES:
        h=mv['hit']; w0,w1=h['window']
        for f in range(w0,w1+1):
            arc=np.radians(h['arc'][0]+(h['arc'][1]-h['arc'][0])*(f-w0)/(w1-w0))
            m=np.array([-np.sin(arc)*h['reach'],h['height'],np.cos(arc)*h['reach']])
            best=min(((float(np.linalg.norm(at(rot,pos,f,a)-m)-h['radius']),a) for a in mod.STRIKES[c.name]))
            p=at(rot,pos,f,best[1])
            print(f"{c.name} {f}: {best[1]} {best[0]*100:+.0f} cm; it is at {np.round(p,2).tolist()}, the sphere at {np.round(m,2).tolist()}")
    if c.name in mod.LOOSES:
        f=mv['volley']['frame']; leaves=np.array([0.0,game.get('aim') or game['height']*0.6,game['radius']+0.3]); p=at(rot,pos,f,mod.LOOSES[c.name])
        print(f"{c.name} {f}: {mod.LOOSES[c.name]} {np.linalg.norm(p-leaves)*100:.0f} cm off, by {np.round(p-leaves,2).tolist()}")

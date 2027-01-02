"""which download (of several with one picture) a piece was made from, and which way it was brought in"""
import os,sys,json,subprocess
sys.path.insert(0,'/tmp/claude-0/s/094454384426/scratchpad/work')
import numpy as np, glbread
from bring import world
S='/tmp/claude-0/s/094454384426/scratchpad/'; B='/home/user/Seventy_Steps/tools/creatures/build/'
who=json.load(open(S+'work/which_glb.json'))
os.makedirs(S+'work/plain',exist_ok=True)
for n in sys.argv[1:]:
    d=np.load(f'{B}{n}/body.npz'); P=d['P']; rig=len(d['names'])
    for t in who[n]:
        pl=f'{S}work/plain/{n}.glb'
        subprocess.run(['node','/home/user/Seventy_Steps/tools/creatures/glb_plain.mjs',f'{S}tripo/glb/{t}/model.glb',pl],check=True,stdout=subprocess.DEVNULL,cwd='/home/user/Seventy_Steps')
        js,b=glbread.load(pl); pts=[]
        for i,m in world(js,None).items():
            for pr in js['meshes'][js['nodes'][i]['mesh']]['primitives']:
                pts.append(glbread.acc(js,b,pr['attributes']['POSITION']).astype(float)@m[:3,:3].T+m[:3,3])
        p=np.concatenate(pts); os.remove(pl)
        if rig: print(n,t,'rig of',rig,'bones; skins in it:',len(js.get('skins',[])),'points',len(p),'against',len(P)); continue
        if len(p)!=len(P): print(n,t,len(p),'points, not',len(P)); continue
        q=np.stack([p[:,0],-p[:,2],p[:,1]],1)
        for how,ah in {'x':(1.,0,0),'-x':(-1.,0,0),'y':(0,1.,0),'-y':(0,-1.,0)}.items():
            up=np.array([0.,0,1.]); r=q@np.stack([np.cross(up,ah),up,np.array(ah)]).T; r[:,1]-=r[:,1].min()
            e=np.abs(r-P).max()
            if e<1e-3: print(n,t,how,'off',e)

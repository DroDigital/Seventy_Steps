import sys,io; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, s7m, wear_source, wear; from PIL import Image
P=['head','upper','legR','legL','seat','gloveR','gloveL','skirtR','skirtL','liningR','liningL','hemR','hemL']
def load(path,tex):
    m,b=s7m.unpack(open(path,'rb').read()); bb=bytes(b); l=wear.level(m,b,0,0.0)
    if 'sheet' in m:
        w,h=m['sheet']['size']; im=np.zeros((h,w,3),np.uint8)
        for p in m['sheet']['pieces']:
            a=np.asarray(Image.open(f'{tex}/{p["texture"]}.jpg').convert('RGB')); x,y=p['at']; im[y:y+p['size'][1],x:x+p['size'][0]]=a
        for p in m['sheet']['patches']:
            pal=np.frombuffer(bb,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); t=np.frombuffer(bb,np.uint8,p['size'][0]*p['size'][1],p['texels']).reshape(p['size'][1],p['size'][0]); x,y=p['at']; im[y:y+p['size'][1],x:x+p['size'][0]]=pal[t][...,:3]
    else:
        p=m['pages'][0]; pal=np.frombuffer(bb,np.uint8,p['colours']*4,p['palette']).reshape(-1,4); im=pal[np.frombuffer(bb,np.uint8,p['size']**2,p['texels']).reshape(p['size'],-1)][...,:3]
    return m,l,im
for n,(f,t) in {'old':('/home/user/before_copy/public/people/investigator.s7m',None),'new':('/home/user/Seventy_Steps/public/people/investigator.s7m','/home/user/Seventy_Steps/public/people/textures')}.items():
    m,l,im=load(f,t); h,w=im.shape[:2]; T=l['tris']; uv=l['uv'][T]; part=l['part'][T[:,0]].astype(int)
    c=uv.mean(1); col=im[np.clip(((1-c[:,1])*h).astype(int),0,h-1),np.clip((c[:,0]*w).astype(int),0,w-1)].astype(float)
    a=l['pos'][T]; ar=np.linalg.norm(np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),axis=1)
    print(n,im.shape,[k['name'] for k in m.get('parts',[])][:20])
    for k in range(part.max()+1):
        s=part==k
        if s.any(): i=np.argsort(col[s].sum(1)); cs=np.cumsum(ar[s][i]); q=[col[s][i][np.searchsorted(cs,f*cs[-1])].round().astype(int).tolist() for f in (.1,.5,.9)]; print(k,(P+['g%d'%j for j in range(9)])[k],q)
# a flat look at him from the front, unlit, old beside new
sys.path.insert(0,'/home/user/Seventy_Steps/tools/people')
if len(sys.argv)>1:
    import mend
    ims=[]
    for f,t in (('/home/user/before_copy/public/people/investigator.s7m',None),('/home/user/Seventy_Steps/public/people/investigator.s7m','/home/user/Seventy_Steps/public/people/textures')):
        m,l,im=load(f,t)
        for yaw in (0,150): ims.append(mend.drawn(l['pos'],l['tris'],l['uv'][l['tris']],im,yaw,height=1100,low=0.45,high=0.9))
    ims=[ims[0],ims[2],ims[1],ims[3]]
    Image.fromarray(np.concatenate(ims,1)).save(sys.argv[1]); print(ims[0].shape)

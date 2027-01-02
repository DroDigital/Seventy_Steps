import json,sys,numpy as np
from PIL import Image, ImageDraw
d=sys.argv[1]; out=sys.argv[2]
m=json.load(open(d+'/meta.json'))
ims=[]
for k,v in m.items():
    n=v['n']; a=np.fromfile(f'{d}/{k}.rgba',np.uint8).reshape(n,n,4)[::-1,:,:3]
    Image.fromarray(a).save(f'{d}/{k}.png')
    if v['form']:
        h=np.fromfile(f'{d}/{k}.h',np.float32).reshape(n,n)[::-1]
        np.save(f'{d}/{k}_h.npy',h)
    l=(a/255.)@[.2126,.7152,.0722]
    v['mean']=[round(float(x),3) for x in (a/255.).mean((0,1))]; v['luma']=round(float(l.mean()),3); v['sd']=round(float(l.std()),3)
    print(k,v)
    im=Image.fromarray(a).resize((256,256),Image.NEAREST); ImageDraw.Draw(im).text((4,4),k,fill=(255,255,0)); ims.append(im)
json.dump(m,open(d+'/meta2.json','w'))
c=8; W=Image.new('RGB',(c*260,((len(ims)+c-1)//c)*260))
for i,im in enumerate(ims): W.paste(im,(i%c*260,i//c*260))
W.save(out)

import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np, mend; from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
a=np.asarray(Image.open(S+'iv_legs.png').convert('RGB')).astype(float)/255; H=900
def m(n,im,box):
    for k,t in enumerate(('old','gen','new')):
        x0,x1,y0,y1=box; c=im[k*900+y0:k*900+y1,x0:x1].reshape(-1,3); c=c[np.abs(c-0.2).max(1)>.012]; o=mend.lab(c*255); L=o[:,0]
        print(n,t,'rgb',(np.median(c,0)*255).round(),'L',np.percentile(L,[5,50,95]).round(3),'tint',np.median(o[:,1:]/L[:,None],0).round(3))
m('trousers',a,(340,565,570,700)); m('boots',a,(345,560,800,880)); m('boots back',a,(1240,1480,730,880)); m('hem',a,(300,580,500,545)); m('coat',a,(330,520,150,400))
f=np.asarray(Image.open(S+'iv_face.png').convert('RGB')).astype(float)/255
m('hair back',f,(3100,3750,480,720)); m('hair side',f,(1800,1980,490,520)); m('cheek',f,(1600,1800,560,760)); m('band',f,(300,800,350,440)); m('crown',f,(1550,2100,80,250)); m('chin/nose',f,(430,560,600,830))

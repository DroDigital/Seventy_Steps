import sys; S='/tmp/claude-0/s/094454384426/scratchpad'
import numpy as np
from PIL import Image, ImageDraw
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures',S+'/work']
import wear_sheet
a=Image.open(S+'/trial_gug2/textures/gug.jpg').convert('RGB'); print(a.size)
orig=None
spots=[[[2.2,1417.5],[12.3,1432.8],[18.2,1429.1]],[[117.9,1973.8],[111.2,1929.5],[97.3,1970.1]],[[512.2,496.5],[516.4,475.0],[509.6,469.8]],[[266.7,1385.1],[293.4,1368.5],[292.3,1367.1]],[[274.8,1346.3],[262.2,1342.6],[260.0,1354.6]],[[1465.4,98.0],[1460.7,123.2],[1464.6,125.9]]]
W=Image.new('RGB',(6*420,420))
for i,t in enumerate(spots):
    c=np.mean(t,0); r=35; b=(int(c[0]-r),int(c[1]-r)); im=a.crop((b[0],b[1],b[0]+2*r,b[1]+2*r)).resize((420,420),0)
    im=Image.fromarray(np.clip(np.asarray(im,float)*1.9,0,255).astype(np.uint8)); ImageDraw.Draw(im).polygon([tuple((np.array(p)-b)*6) for p in t],outline=(255,40,40)); W.paste(im,(i*420,0))
W.save(S+'/shots/shards.png')

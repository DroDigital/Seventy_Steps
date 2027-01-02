import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures','/home/user/Seventy_Steps/tools/creatures/mends']
import numpy as np, wear_source, wear_sheet, wear_retouch as w
from PIL import Image
for n in ('zann_frame','zann_boards'):
    raw=np.asarray(Image.open(wear_sheet.downloaded(n)).convert('RGB')); p=w.Picture(n,raw.copy())
    L=p.L[p.laid]; print(n,'L',np.percentile(L,[5,25,50,75,90,97]).round(2),'strength',np.percentile(p.strength[p.laid],[50,90]).round(3),'hue',np.percentile(np.degrees(np.arctan2(p.ab[...,1],p.ab[...,0]))[p.laid],[10,50,90]).round(0))

import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, wear_source, wear_sheet, wear_retouch as w, os
from PIL import Image
d='/home/user/Seventy_Steps/public/creatures/textures/'
print([ (f,Image.open(d+f).size) for f in sorted(os.listdir(d)) if f.startswith('hypnos')])

import glob, sys
import numpy as np
from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)
    b=np.concatenate([a[:100].reshape(-1,3), a[260:].reshape(-1,3)])  # away from the words
    print(f.split('/')[-1], 'mean rgb', b.mean(0).round(3), 'lit', round(float((b.max(1)>24).mean()*100),2))

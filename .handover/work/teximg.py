import sys,io
sys.path.insert(0,'/tmp/claude-0/s/094454384426/scratchpad/work')
import glbread
from PIL import Image
for p in sys.argv[1:]:
    js,b=glbread.load(p)
    for i,(mt,name,data) in enumerate(glbread.images(js,b)):
        open(p.replace('plain.glb',f'color{i}.jpg'),'wb').write(data)

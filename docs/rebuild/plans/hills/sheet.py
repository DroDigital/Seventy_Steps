import sys
from PIL import Image
ns=sys.argv[2:]
W=640;H=360
im=Image.new('RGB',(W*2,H*((len(ns)+1)//2)))
for i,n in enumerate(ns):
    a=Image.open(n).convert('RGB').resize((W,H))
    im.paste(a,((i%2)*W,(i//2)*H))
im.save(sys.argv[1])

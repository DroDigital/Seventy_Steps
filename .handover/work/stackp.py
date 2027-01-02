import sys; from PIL import Image
out,w,*ids=sys.argv[1:]; S='/tmp/claude-0/s/094454384426/scratchpad/judge/'; ims=[]
for a in ids:
    i=Image.open(f'{S}{a}_rest.jpg'); i=i.crop((0,0,i.width,i.height//2)); import numpy as np; v=np.asarray(i.convert('RGB'),int); m=(np.abs(v-58).max(2)>14); m[:30]=False; r=np.flatnonzero(m.sum(1)>3); i=i.crop((0,max(r[0]-16,0),i.width,min(r[-1]+12,i.height))); ims.append(i.resize((int(w),int(i.height*int(w)/i.width)),Image.LANCZOS))
o=Image.new('RGB',(int(w),sum(i.height+4 for i in ims))); y=0
for i in ims: o.paste(i,(0,y)); y+=i.height+4
o.save(out); print(o.size)

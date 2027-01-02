import sys; from PIL import Image
out,w,*ids=sys.argv[1:]; S='/tmp/claude-0/s/094454384426/scratchpad/judge/'; ims=[]
for a in ids: i=Image.open(f'{S}{a}_rest.jpg'); ims.append(i.resize((int(w),int(i.height*int(w)/i.width)),Image.LANCZOS))
o=Image.new('RGB',(int(w),sum(i.height for i in ims))); y=0
for i in ims: o.paste(i,(0,y)); y+=i.height
o.save(out); print(o.size)

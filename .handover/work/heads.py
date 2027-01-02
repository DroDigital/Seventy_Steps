import subprocess,glob,os
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/'; P='/home/user/Seventy_Steps/public/people/'
ids=[os.path.basename(f)[:-4] for f in sorted(glob.glob(P+'*.s7m')) if 'investigator' not in f]
for k in range(0,len(ids),5):
    subprocess.run(['python3','-I',S+'work/see.py',S+f'shots/heads{k//5}.png','--views','ql,front,q','--box=-0.11,0.11,0.82,1.0','--h','330']+[P+i+'.s7m' for i in ids[k:k+5]],check=True,stdout=subprocess.DEVNULL)
ims=[Image.open(S+f'shots/heads{k}.png') for k in range((len(ids)+4)//5)]
print([i.size for i in ims])
O=Image.new('RGB',(sum(i.width for i in ims)+20,max(i.height for i in ims))); x=0
for i in ims: O.paste(i,(x,0)); x+=i.width+10
O.save(S+'shots/heads.png'); print(O.size,ids)

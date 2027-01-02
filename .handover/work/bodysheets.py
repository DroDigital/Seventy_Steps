import glob,os,sys
from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad'; W=2560
only=sys.argv[1:] 
fs=[f for f in sorted(glob.glob(S+'/work/bodies/*.png')) if not only or os.path.basename(f)[:-4] in only]
rows=[];row=[];w=0
for f in fs:
    a=Image.open(f)
    if w+a.width>W and row: rows.append(row);row=[];w=0
    row.append(a);w+=a.width+6
rows.append(row)
for k in range(0,len(rows),3):
    im=Image.new('RGB',(W,406*len(rows[k:k+3])),(20,20,20))
    for i,r in enumerate(rows[k:k+3]):
        x=0
        for a in r: im.paste(a,(x,406*i)); x+=a.width+6
    im.save(f'{S}/shots/{"bodies" if not only else "some"}_{k//3}.png')
print(len(fs),len(rows),-(-len(rows)//3))

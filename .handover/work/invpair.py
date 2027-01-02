import sys; from PIL import Image; S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
rows=[]
for l in ('moon','lantern'):
    r=[]
    for v in ('whole','q34','back','bust'):
        for s in ('old','new'):
            try: im=Image.open(f'{S}inv_{s}/player_{l}_{v}.png').convert('RGB')
            except Exception: im=Image.new('RGB',(400,400),(90,0,0))
            r.append(im.resize((int(im.width*420/im.height),420),0))
    rows.append(r)
w=max(sum(i.width+4 for i in r) for r in rows); out=Image.new('RGB',(w,len(rows)*424),(120,120,0)); y=0
for r in rows:
    x=0
    for i in r: out.paste(i,(x,y)); x+=i.width+4
    y+=424
out.save(S+'inv_pair.png'); print(out.size)

"""inv3pair.py <out> <light> <who> <views,>: old over new"""
import sys; from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad/shots/'
out,l,who,views=sys.argv[1:5]; rows=[]
for s in ('old','new'):
    r=[]
    for v in views.split(','):
        try: im=Image.open(f'{S}inv3_{s}/{who}_{l}_{v}.png').convert('RGB')
        except Exception: im=Image.new('RGB',(640,360),(90,0,0))
        w,h=im.size; k=300 if v!='play' else 200; im=im.crop((w//2-k//2,0,w//2+k//2,h)) if v!='play' else im.crop((w//2-100,h//2-90,w//2+100,h//2+135)); im=im.resize((int(im.width*720/im.height),720),0); r.append(im)
    rows.append(r)
w=max(sum(i.width+4 for i in r) for r in rows); O=Image.new('RGB',(w,1448),(120,120,0)); y=0
for r in rows:
    x=0
    for i in r: O.paste(i,(x,y)); x+=i.width+4
    y+=724
O.save(S+out); print(O.size)

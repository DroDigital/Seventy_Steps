S=/tmp/claude-0/s/094454384426/scratchpad; cd $S/work
(SKIN=eldritch timeout 60 python3 -I close.py $S/shots/eph_a.png 620 0 -0.08,0.08,0.75,0.91 $S/bare/ephraim_waite.s7m $S/work/try/ephraim_waite.s7m) & (SKIN=eldritch timeout 60 python3 -I close.py $S/shots/eph_b.png 620 40 -0.08,0.08,0.75,0.91 $S/bare/ephraim_waite.s7m $S/work/try/ephraim_waite.s7m) & (SKIN=eldritch timeout 60 python3 -I close.py $S/shots/eph_c.png 900 0 -0.25,0.25,0.0,0.95 $S/bare/ephraim_waite.s7m $S/work/try/ephraim_waite.s7m) & wait
python3 -I -c "
from PIL import Image
S='$S/shots/'
a,b,c=(Image.open(S+f'eph_{k}.png') for k in 'abc'); w=a.width+c.width+6; o=Image.new('RGB',(w,a.height+b.height+6)); o.paste(a,(0,0)); o.paste(b,(0,a.height+6)); o.paste(c,(a.width+6,0)); o.save(S+'eph.png'); print(o.size)"

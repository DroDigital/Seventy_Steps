# usage: sheet_way.py <dir of frames> <out.png> [step ms] [from ms] [to ms] [columns] [width]
import os,subprocess,sys
d,out=sys.argv[1:3]
step,fr,to,cols,w=[int(x) for x in (sys.argv[3:]+['300','-200','9000','6','420'][len(sys.argv)-3:])]
fs=sorted([f for f in os.listdir(d) if f.endswith('.jpg')], key=lambda f:(-1 if f[0]=='m' else 1)*int(f[1:7]))
t=[(-1 if f[0]=='m' else 1)*int(f[1:7]) for f in fs]
args=['montage']
x=fr
while x<=to:
    c=[i for i,y in enumerate(t) if y<=x]
    if c: args+=['-label',f'{x/1000:.1f}s ({fs[c[-1]][:7]})',os.path.join(d,fs[c[-1]])]
    x+=step
args+=['-tile',f'{cols}x','-geometry',f'{w}x+3+3','-background','#222','-fill','white',out]
subprocess.run(args,check=True)

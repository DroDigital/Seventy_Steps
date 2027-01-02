import sys,io,os; sys.path[:0]=['/home/user/Seventy_Steps/tools/people','/home/user/Seventy_Steps/tools/creatures']
import numpy as np; import mend; from source import BUILD,Source; from PIL import Image
S='/tmp/claude-0/s/094454384426/scratchpad'; f=S+'/work/inv_src.npz'
if not os.path.exists(f):
    b=Source(BUILD/'investigator.glb'); np.savez(f,P=b.P,T=b.T,UV=b.UV,tex=b.tex); open(S+'/work/inv_src.jpg','wb').write(b.picture)
z=np.load(f); P,T,UV,tex=z['P'],z['T'],z['UV'],z['tex']
print('height',P[:,1].max(),P.min(0),P.max(0))
now=np.asarray(Image.open(io.BytesIO(mend.mended('investigator',P,T,UV,tex,None))).convert('RGB'))
ims=[mend.drawn(P,T,UV,t,y,height=1000,low=0.52,high=0.92) for y in (0,35) for t in (tex,now)]
ims=[i[:,i.shape[1]//2-420:i.shape[1]//2+420] for i in ims]
im=Image.fromarray(np.concatenate(ims,1)); im.save(S+'/shots/inv_front.png'); print(im.size)

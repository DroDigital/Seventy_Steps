# what each take holds: loudness over time, its spectral centre, how much of it is in the voice's band, and how steady it is
import sys,subprocess,numpy as np,glob,os
names={'DK8':'gulf1','ZdP':'gulf2','yF0':'stones1','Aiq':'stones2','ApyJ':'stones3','1DD':'stones4','1Jm':'laugh1','GQ9':'laugh2','OKP':'laugh3','E5R':'laugh4','9MF':'rift1','8r4':'rift2','F69':'sphere1','FML':'sphere2','zbb':'sphere3'}
import shutil
ff=shutil.which('ffmpeg')
for f in sorted(glob.glob(sys.argv[1]+'/*.mp3')):
    b=os.path.basename(f)[:-4]; n=next((v for k,v in names.items() if b.startswith(k)),b)
    a=np.frombuffer(subprocess.run([ff,'-v','error','-i',f,'-ac','1','-ar','22050','-f','f32le','-'],capture_output=True).stdout,np.float32)
    if not len(a): print(n,'empty'); continue
    w=2205*2; fr=a[:len(a)//w*w].reshape(-1,w); db=20*np.log10(np.sqrt((fr**2).mean(1))+1e-6)
    sp=np.abs(np.fft.rfft(fr*np.hanning(w),axis=1))**2; fq=np.fft.rfftfreq(w,1/22050)
    tot=sp.sum(0); c=(tot*fq).sum()/tot.sum()
    band=lambda lo,hi: 100*tot[(fq>=lo)&(fq<hi)].sum()/tot.sum()
    print(f"{n:8s} {len(a)/22050:5.1f}s centre {c:6.0f} Hz  <150 {band(0,150):3.0f}% 150-700 {band(150,700):3.0f}% .7-3k {band(700,3000):3.0f}% >3k {band(3000,11025):3.0f}%  dB:",' '.join(f'{int(v)}' for v in db[::max(1,len(db)//24)]))

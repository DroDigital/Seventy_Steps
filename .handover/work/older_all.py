import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures','/home/user/Seventy_Steps/tools/creatures/creatures']
import os,s7m,repaint
import importlib.util
src=open('/home/user/Seventy_Steps/tools/creatures/wear.py').read()
i=src.index('def clips_of('); j=src.index('def wear(')
ns={'s7m':s7m,'repaint':repaint,'os':os}; exec(src[i:j],ns)
B='/tmp/claude-0/s/094454384426/scratchpad/bare/'; W='/tmp/claude-0/s/094454384426/scratchpad/worn/'
bad=0
for f in sorted(os.listdir(B)):
    m,b=s7m.unpack(open(B+f,'rb').read()); lost=ns['older'](f[:-4],m,b)
    if lost: print('bare',f,lost); bad+=1
repaint.MODELS=W[:-1]
for f in sorted(os.listdir(W)):
    m,b=s7m.unpack(open(B+f,'rb').read()); lost=ns['older'](f[:-4],m,b)
    if lost: print('worn against bare',f,lost); bad+=1
m,b=s7m.unpack(open(B+'ghoul.s7m','rb').read()); 
m2=dict(m); m2['clips']=m['clips'][:-1]
print('a missing clip is told:', ns['older']('ghoul',m2,b), m['clips'][-1]['name']); print('done, faults',bad)

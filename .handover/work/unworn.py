"""python3 unworn.py: the pictures in git's index that no model in the index wears (names, one a line)."""
import subprocess, sys
R='/home/user/Seventy_Steps'; sys.path.insert(0,R+'/tools/creatures')
import s7m
ls=lambda p: subprocess.run(['git','-C',R,'ls-files',p],capture_output=True,text=True).stdout.split('\n')[:-1]
worn=set()
for f in ls('public/creatures/models'):
    if f.endswith('.s7m'):
        meta,_=s7m.unpack(subprocess.run(['git','-C',R,'show',':'+f],capture_output=True).stdout)
        worn|={p['texture'] for p in meta.get('sheet',{}).get('pieces',())}
there={f.rsplit('/',1)[1][:-4]:f for f in ls('public/creatures/textures')}
missing=sorted(worn-set(there))
print('missing:',missing,file=sys.stderr)
for n in sorted(set(there)-worn): print(there[n])

import subprocess, os, json, sys, glob
sys.path.insert(0,'/home/user/Seventy_Steps/tools/creatures')
R='/home/user/Seventy_Steps'
def tree(ref,path):
    out=subprocess.run(['git','-C',R,'ls-tree','-r','-l',ref,'--',path],capture_output=True,text=True).stdout
    return {l.split('\t')[1]:int(l.split()[3]) for l in out.splitlines()}
for path in ('public/creatures/models','public/creatures/textures','public/people'):
    a=tree('origin/main',path); print(path,'main: %d files %.1f MB'%(len(a),sum(a.values())/1e6))
import importlib.util
spec=importlib.util.spec_from_file_location('s7m',R+'/tools/creatures/s7m.py'); s7m=importlib.util.module_from_spec(spec); spec.loader.exec_module(s7m)
worn=set(); tot=0; tri=[[0]*3,[0]*3]; n=0; side=[]
for f in sorted(glob.glob(R+'/public/creatures/models/*.s7m')):
    d=open(f,'rb').read(); tot+=len(d); meta,blob=s7m.unpack(d)
    if 'sheet' in meta:
        n+=1; s=meta['sheet']; side.append(s['size'][0]*s['size'][1]*4*4/3/1e6)
        for p in s['pieces']:
            worn.add(p['texture'])
print('models now: %.1f MB, with a sheet %d'%(tot/1e6,n))
miss=[w for w in worn if not os.path.exists(f'{R}/public/creatures/textures/{w}.jpg') and not os.path.exists(f'{R}/public/creatures/textures/{w}')]
size=sum(os.path.getsize(p) for w in worn for p in (f'{R}/public/creatures/textures/{w}.jpg',f'{R}/public/creatures/textures/{w}') if os.path.exists(p))
print('pictures worn: %d files %.1f MB, not found %s'%(len(worn),size/1e6,miss[:4])); lie=os.listdir(R+'/public/creatures/textures'); print('lying there: %d files %.1f MB'%(len(lie),sum(os.path.getsize(R+'/public/creatures/textures/'+x) for x in lie)/1e6))
side.sort(); print('a sheet on the card: median %.1f MB, most %.1f, all %.0f'%(side[len(side)//2],side[-1],sum(side)))
print('people now: %.1f MB'%(sum(os.path.getsize(os.path.join(a,x)) for a,_,c in os.walk(R+'/public/people') for x in c)/1e6))
import statistics as st
a=[];b=[]
for f in sorted(glob.glob('/home/user/before_copy/public/creatures/models/*.s7m')):
    m,_=s7m.unpack(open(f,'rb').read()); w,_=s7m.unpack(open(R+'/public/creatures/models/'+os.path.basename(f),'rb').read())
    if 'sheet' in w: a.append([l['tris'] for l in m['lods']]); b.append([l['tris'] for l in w['lods']])
for k,far in enumerate(('near','past 14 m','past 30 m')):
    x=[i[k] for i in a if len(i)>k]; y=[i[k] for i in b if len(i)>k]; print('triangles',far,'median',st.median(x),'->',st.median(y),'most',max(x),'->',max(y))

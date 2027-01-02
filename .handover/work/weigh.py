"""weigh.py <file.s7m>...: what a model's bytes are"""
import sys
sys.path[:0]=['/home/user/Seventy_Steps/tools/creatures']
import s7m
for f in sys.argv[1:]:
    raw=open(f,'rb').read(); m,b=s7m.unpack(raw)
    print(f.split('/')[-1],len(raw)//1000,'kB; head',(len(raw)-b.nbytes)//1000)
    L=m['lods']; print('  keys',list(L[0].keys()),'morphs',len(m.get('morphs',[]) or []), [k for k in m.keys()])
    for l in L:
        print('  level verts',l['verts'],'tris',l['tris'], {k:(v if not isinstance(v,(list,dict)) else (len(v) if isinstance(v,list) else list(v)[:6])) for k,v in l.items() if k not in('verts','tris')})

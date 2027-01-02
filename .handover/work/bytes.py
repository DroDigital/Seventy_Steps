import sys; R='/home/user/Seventy_Steps/tools/creatures'; sys.path[:0]=[R]
import s7m, collections
for p in sys.argv[1:]:
    meta, blob = s7m.unpack(open(p,'rb').read()); n=len(blob.bytes()) if hasattr(blob,'bytes') else len(bytes(blob))
    print(p.split('/')[-1], n//1000,'kB', 'morphs', [(m['name'],[l['n'] for l in m['lods']]) for m in meta.get('morphs',[])][:12], 'verts',[l['verts'] for l in meta['lods']], 'patches', sum(q['size'][0]*q['size'][1] for q in meta.get('sheet',{}).get('patches',[]))//1000,'k', 'pages', [(q['name'],q['size']) for q in meta['pages']])

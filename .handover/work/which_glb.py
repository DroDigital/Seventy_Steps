import os,json,hashlib,mmap
S='/tmp/claude-0/s/094454384426/scratchpad/'; B='/home/user/Seventy_Steps/tools/creatures/build/'
by={}
for i in sorted(os.listdir(S+'tripo/glb')):
    p=f'{S}tripo/glb/{i}/model.glb'
    if not os.path.exists(p): continue
    with open(p,'rb') as f:
        m=mmap.mmap(f.fileno(),0,access=mmap.ACCESS_READ)
        n=int.from_bytes(m[12:16],'little'); js=json.loads(m[20:20+n]); at0=20+n+8
        try:
            t=js['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
            im=js['images'][js['textures'][t]['source']]
            v=js['bufferViews'][im['bufferView']]; o=v.get('byteOffset',0)
            by.setdefault(hashlib.sha1(m[at0+o:at0+o+v['byteLength']]).hexdigest(),[]).append(i)
        except (KeyError,IndexError): pass
rows={l.split()[0]:l.split()[1:] for l in open(S+'work/manifest.txt') if l.strip()}
bad=[]; out={}
for n in sorted(os.listdir(B)):
    for e in ('jpg','png'):
        p=f'{B}{n}/original.{e}'
        if os.path.exists(p):
            h=hashlib.sha1(open(p,'rb').read()).hexdigest(); who=by.get(h,[])
            out[n]=who
            if n in rows:
                if not any(w.startswith(rows[n][0]) for w in who): bad.append((n,rows[n],who))
            else: print('new:',n,who)
print(len(out),'pieces; differing from the list:',bad)
json.dump(out,open(S+'work/which_glb.json','w'))

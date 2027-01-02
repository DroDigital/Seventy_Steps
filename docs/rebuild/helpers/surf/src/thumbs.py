import json,subprocess,sys,os
from concurrent.futures import ThreadPoolExecutor
p=sys.argv[1]
d=json.load(open(p+'/_lists/ph.json'))
skip={'moon','fabric','asphalt','sand','snow'}
ids=[k for k,v in d.items() if not (set(v['categories'])&{'collection: moon','asphalt','snow'}) and not ('fabric' in v['categories'] and v['dimensions'][0]<600)]
A=json.load(open(p+'/_lists/acg_all.json'))
cats={'Bark','Bricks','Clay','Concrete','Gravel','Ground','Granite','Ice','Lava','Marble','Metal','Moss','Onyx','Paving Stones','Planks','Plaster','Painted Plaster','Rock','Rocks','Roofing Tiles','Rust','Shells','Surface Imperfections','Tiles','Travertine','Wallpaper','Wood','Wood Floor','Wood Siding','Painted Wood','Ivory','Mosaic','Metal Plates','Smear'}
aid=[k for k,v in A.items() if v['displayCategory'] in cats]
def ph(k):
    o=f'{p}/_thumbs/ph/{k}.jpg'
    if not os.path.exists(o): subprocess.run(['curl','-s','-f','-m','60','--retry','3','-A','texture-fetch/1.0','-o',o,f'https://cdn.polyhaven.com/asset_img/thumbs/{k}.png?width=256&height=256&format=jpg'])
def ac(k):
    o=f'{p}/_thumbs/acg/{k}.jpg'
    if not os.path.exists(o):
        u=A[k]['previewImage']; u=u.get('256-JPG-FFFFFF') or u.get('256-PNG') or list(u.values())[0]
        subprocess.run(['curl','-s','-f','-L','-m','60','--retry','3','-A','texture-fetch/1.0','-o',o,u])
with ThreadPoolExecutor(12) as e: list(e.map(ph,ids)); list(e.map(ac,aid))
print(len(ids),len(aid),len(os.listdir(p+'/_thumbs/ph')),len(os.listdir(p+'/_thumbs/acg')))

import json,glob,re,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor
d='$S/surf/lists/'
have=set(json.load(open('$S/wt/surfaces/tools/surfaces/sources.json')))
ph=json.load(open(d+'ph.json'))
ac={}
for f in sorted(glob.glob(d+'ac*.json')):
    for a in json.load(open(f)).get('foundAssets',[]): ac[a['assetId']]=a
want_ph='''decrepit_wallpaper dirty_carpet coral_stone_wall coral_ground_02 coral_gravel coral_fort_wall_02 tiger_rock cliff_side knotted_pine_bark japanese_zelkova_bark volcanic_rock_tiles rock_wall_12 rock_wall_03 rusty_painted_metal weathered_pvc_tank painted_plaster_wall concrete_wall_004 concrete_wall_006 concrete_wall_007 concrete_wall_008 preconcrete_wall_001 brushed_concrete brown_leather leather_red_02 leather_red_03 fabric_leather_01 fabric_leather_02 bitumen tarred_gravel red_mud_stones snow_floor old_linoleum_flooring_01 byzantine_stone_wall marble_cliff_01 marble_cliff_02 marble_cliff_03 worn_shutter factory_wall japanese_wooden_wall wood_inlaid_stone_wall slumped_mortar_brick riet_01 wood_floor_deck japanese_camphor_bark palm_bark eucalyptus_bark quatrefoil_jacquard_fabric floral_jacquard velour_velvet wool_boucle painted_concrete terry_cloth rough_linen'''.split()
pick_ac=[]
for k in sorted(ac):
    m=re.match(r'([A-Za-z]+?)(\d+.*)$',k)
    if not m or k in have: continue
    g=m.group(1)
    if g in ('Leaking','SurfaceImperfections','Smear','Lava','Ice','Logs','Moss','Porcelain','GlazedTerracotta','Clay','Bark','Ivory','Carpet','ThatchedRoof','Shells','Paper','Painting','Rust','Foil'): pick_ac.append(k)
    elif g=='Leather' and int(m.group(2)[:3])%3==0: pick_ac.append(k)
    elif re.search(r'burn|char|scorch|soot|fossil|skull|bone|meat|flesh|algae|slime|fung|mushroom|barnacle|reptil|scale',' '.join(a for a in ac[k].get('tags',[])) ,re.I): pick_ac.append(k)
print(len(pick_ac)); print(ac['Lava002'].keys()); print(json.dumps(ac['Lava002'].get('previewImage',{}))[:300])
json.dump([want_ph,pick_ac],open('thumbs.json','w'))
os.makedirs('th',exist_ok=True)
def go(j):
    name,url=j; p=f'th/{name}.png'
    if os.path.exists(p) and os.path.getsize(p)>500: return
    subprocess.run(['curl','-sSL','--fail','-m','60','-A','texture-fetch/1.0','-o',p,url],capture_output=True)
jobs=[(k,f'https://cdn.polyhaven.com/asset_img/thumbs/{k}.png?width=256&height=256') for k in want_ph if k in ph]
for k in pick_ac:
    im=ac[k].get('previewImage',{}); u=im.get('256-PNG') or im.get('256-JPG-FFFFFF') or next(iter(im.values()),None)
    if u: jobs.append((k,u))
with ThreadPoolExecutor(12) as p: list(p.map(go,jobs))
from PIL import Image,ImageDraw
names=[j[0] for j in jobs if os.path.exists(f'th/{j[0]}.png') and os.path.getsize(f'th/{j[0]}.png')>500]
print(len(jobs),len(names))
W=14; c=128
for s in range(0,len(names),W*9):
    part=names[s:s+W*9]; im=Image.new('RGB',(W*c,-(-len(part)//W)*(c+11)),(20,20,20)); dr=ImageDraw.Draw(im)
    for i,n in enumerate(part):
        x,y=i%W*c,i//W*(c+11)
        try: t=Image.open(f'th/{n}.png').convert('RGBA'); b=Image.new('RGBA',t.size,(70,70,70,255)); b.alpha_composite(t); im.paste(b.convert('RGB').resize((c,c)),(x,y+11))
        except Exception as e: print(n,e)
        dr.text((x+1,y),n[-21:],fill=(255,255,120))
    im.save(f'th_sheet{s//(W*9)}.jpg',quality=88)

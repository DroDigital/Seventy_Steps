import json,glob
d='$S/surf/lists/'
p='$S/wt/surfaces/tools/surfaces/sources.json'
src=json.load(open(p)); ph=json.load(open(d+'ph.json')); ac={}
for f in sorted(glob.glob(d+'ac*.json')):
    for a in json.load(open(f)).get('foundAssets',[]): ac[a['assetId']]=a
PH='decrepit_wallpaper dirty_carpet coral_stone_wall coral_ground_02 coral_gravel coral_fort_wall_02 tiger_rock cliff_side knotted_pine_bark volcanic_rock_tiles painted_plaster_wall concrete_wall_006 concrete_wall_007 preconcrete_wall_001 brushed_concrete brown_leather leather_red_02 fabric_leather_01 fabric_leather_02 bitumen red_mud_stones snow_floor byzantine_stone_wall marble_cliff_01 marble_cliff_03 japanese_wooden_wall slumped_mortar_brick riet_01 japanese_camphor_bark eucalyptus_bark velour_velvet wool_boucle painted_concrete terry_cloth rough_linen japanese_zelkova_bark'.split()
AC='Leaking012C Leaking013C Leaking014C Leaking016C Leaking017C Leaking018C Leaking019B SurfaceImperfections008 SurfaceImperfections014 SurfaceImperfections017 SurfaceImperfections019 SurfaceImperfections011 Carpet015 Carpet016 Moss001 Leather033B Lava004 Lava005 Bark012 Bark014 Bark016 Ice001 Ice004 Foil002 Paper005'.split()
new=[]
print(src['castle_brick_07'], src['MetalPlates013'])
for k in PH:
    if k in src: continue
    v=ph[k]; src[k]={'site':'polyhaven','metres':round(v['dimensions'][0]/1000,3),'by':', '.join(v['authors'])}; new.append(k)
for k in AC:
    if k in src: continue
    src[k]={'site':'ambientcg','metres':round((ac[k].get('dimensionX') or 0)/100,3),'by':'Lennart Demes (ambientCG)'}; new.append(k)
json.dump(src,open(p,'w'),indent=1,ensure_ascii=False); print(len(new),{k:src[k]['metres'] for k in new})
open('new.txt','w').write(' '.join(new))

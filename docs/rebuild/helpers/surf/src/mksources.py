import json,sys
p='$S/dl/surfaces/_lists/'
d=json.load(open(p+'ph.json')); A=json.load(open(p+'acg_all.json'))
ph='''church_bricks_02 medieval_red_brick red_bricks_04 castle_brick_07 castle_brick_02_red large_red_bricks brick_wall_006 whitewashed_brick painted_worn_brick worn_brick_wall mossy_brick brick_wall_001 brick_wall_003 brick_wall_10 worn_brick_floor factory_brick
medieval_blocks_03 rock_wall_16 rock_wall_08 stone_wall_04 japanese_stone_wall stone_brick_wall_001 castle_wall_slates castle_wall_varriation medieval_wall_02 broken_wall stone_wall rustic_stone_wall_02 stacked_stone_wall rabdentse_ruins_wall old_stone_wall_02 monastery_stone_floor rock_tile_floor rock_tile_floor_02 white_sandstone_blocks_02 white_sandstone_bricks_03 sandstone_blocks_08 large_sandstone_blocks_01 seaworn_stone_tiles seaworn_sandstone_brick rock_wall_13 rock_wall_04 rock_wall_05
seaside_rock rock_surface quarry_wall quarry_wall_02 rock_01 dark_rock dark_rock_02 marble_rock_02 stone_wall_02 granite_tile rock_pitted_mossy rock_boulder_dry coral_fort_wall_01 coral_fort_wall_03 mossy_rock lichen_rock rock_face rock_face_03 rock_face_04 rock_wall_02 rock_wall_09 rock_wall_10 sandstone_cracks worn_rock_natural_01 rock_2 rock_3
slate_floor_03 slate_floor_02 slate_driveway stone_tiles_02 slab_tiles cobblestone_floor_02 cobblestone_floor_03 cobblestone_floor_04 cobblestone_floor_07 cobblestone_floor_08 cobblestone_05 cobblestone_01 cobblestone_large_01 mossy_cobblestone patterned_cobblestone herringbone_parquet terracotta_floor_tiles marble_01 large_floor_tiles_02 worn_tile_floor old_mosaic_floor marble_mosaic_tiles square_floor
weathered_planks old_planks_02 wood_planks_grey weathered_brown_planks wood_floor_worn old_wooden_floor_02 old_wood_floor brown_planks_05 planks_brown_10 weathered_plank_siding dark_wooden_planks wood_cabinet_worn_long wood_planks_dirt distressed_painted_planks weathered_peeling_timber wood_peeling_paint_weathered medieval_wood rough_wood white_planks_clean black_painted_planks oak_veneer_01 black_oak_veneer walnut_veneer dark_wood raw_wooden_floor_01 worn_planks wood_shutter green_rough_planks moss_wood fine_grained_wood wood_table_worn stained_pine
roof_slates_02 roof_slates_03 grey_roof_tiles_02 roof_09 reed_roof_04 clay_roof_tiles_02
white_rough_plaster cracked_concrete_wall worn_plaster_wall worn_mossy_plasterwall plaster_grey_04 grey_plaster_03 concrete_wall_003 damaged_plaster beige_wall_002 white_plaster_rough_01 wet_mossy_concrete_wall rough_plaster_broken worn_cracked_plaster red_plaster_weathered
rust_coarse_01 rusty_metal_04 rusty_metal_02 metal_plate_02 rusty_metal_sheet
brown_mud_03 brown_mud_02 dirt dirt_floor forest_ground_06 muddy_tracks mud_forest excavated_soil_wall gravel_floor_02 ganges_river_pebbles floor_pebbles_01 forest_leaves_03 leaves_forest_ground dry_decay_leaves sand_02 sand_03 damp_sand leafy_grass forrest_ground_01 farm_soil shell_floor_01 coral_mud_01 mud_cracked_dry_riverbed_002 pine_bark bark_brown_02 tree_bark_03 rock_ground gray_rocks burned_ground_01 roots snow_02'''.split()
ac='''Rock035 Rock022 Rock023 Rock037 Rock058 Rock060 Rock020 Rock041 Rock001 Rock002 Rock031 Onyx013 Onyx014 Marble006 Marble012 Marble016 Marble017 Marble010 Granite003B Granite005B Granite007B Ice003 Moss002 PaintedPlaster010 PaintedPlaster014 PaintedPlaster015 PaintedPlaster016 Wallpaper001C Wallpaper002C Metal058C Metal058B Metal056A Metal053C Metal048C MetalPlates013 Rust002 Rust004 Ivory002A Tiles131 Shells001 Lava002'''.split()
# what a source measures across where its page does not say (ambientCG gives no size for most): judged from the size of what is in it
SIZE={}
out={}
for k in ph:
    v=d.get(k)
    if not v: print('no',k); continue
    out[k]={'site':'polyhaven','metres':round(v['dimensions'][0]/1000,3),'by':', '.join(v['authors']),'title':v['name']}
for k in ac:
    v=A.get(k)
    if not v: print('no',k); continue
    out[k]={'site':'ambientcg','metres':(v['dimensionX'] or 0)/100,'by':'Lennart Demes (ambientCG)','title':v['displayName']}
json.dump(out,open(sys.argv[1],'w'),indent=1); print(len(out)); print({k:v['metres'] for k,v in out.items() if v['site']=='ambientcg'})

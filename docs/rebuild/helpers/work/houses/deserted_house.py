from hk import *
yard = [(4.6, -39.6), (74, -39), (86, -24), (90, 0), (84, 26), (70, 37), (4.6, 38), (4.6, 21.6), (28.2, 21.6), (28.2, -19.2), (4.6, -19.2)]
ch = [
 R('porch', 'passage', 0, 4.2, -2.1, 2.1, 0, 3, ('beams', 0)),
 R('stair_hall', 'stair', 5.2, 10.2, -4.4, 4.4, 0, 7.1, ('beams', 0), decks=[
   flight((9.3, 3.6), (9.3, -2.3), 0, 4.4, 1.5, under='open'), deck(rect(5.2, -4.4, 10.2, -2.3), 4.4, "the stair's head"), deck(rect(5.2, -2.3, 6.9, 4.4), 4.4, 'the gallery back over the porch door')]),
 R('front_room', 'hall', 5.2, 16.2, -17, -5.4, 0, 3, ('beams', 0)),
 R('kitchen', 'hall', 5.2, 16.2, 5.4, 18.4, 0, 3, ('beams', 0)),
 R('back_room', 'hall', 18.4, 26.8, -7.5, 14, 0, 3, ('slant', 0)),
 R('bedroom', 'hall', 5.2, 16.2, -17, -5.4, 4.4, 2.7, ('beams', 0)),
 R('upstairs', 'hall', 5.2, 16.2, 5.4, 18.4, 4.4, 2.7, ('beams', 0)),
 R('cellar_stair', 'stair', 18.4, 22.6, -17, -8.5, -4.2, 7, decks=[
   deck(rect(18.4, -17, 22.6, -15.2), 0, "the stair's head", SOLID), flight((21.6, -15.2), (21.6, -9.7), 0, -4.2, 1.8)]),
 R('cellar', 'hall', 5.2, 16.2, -17, -2.5, -4.2, 2.7, ('beams', 0), masses=[mass(rect(8.2, -9.6, 9.8, -8.2), -4.2, -1.5, 'a brick pier under the parlour hearth'), mass(rect(8.2, -14.4, 9.8, -13), -4.2, -1.5, 'the second pier')]),
 slope('dug_way', 'passage', (17.7, -5.5), (28.4, -.6), -4.2, -5.4, 2.2, 2.4, 1.2, 1.2, roof='cave'),
 R('crypt', 'hall', 30, 42.4, -4, 5, -5.4, 2.6, ('barrel', 1.8), decks=[ladder((39.6, .5), -5.4, 0)]),
 Ch('burying_ground', 'court', (47, 0, 0), ('poly', yard), 2.4, ('sky', 0), decks=[
   flight((10.9, -37.9), (10.9, -19.6), 0, 8.1, 7, ramp=True), deck(rect(7.4, -19.6, 14.4, -19.2), 8.1, "the slope's head at the attic's sill", SOLID),
   deck(rect(33.4, -2, 37.6, .9), .9, 'the riven tomb, its brick back in the grass: the seat', SOLID)]),
 R('landing', 'hall', 4.6, 17.2, -18, -7, 8.1, 2, ('truss', 8.6), masses=[mass(rect(10.6, -9.6, 16.4, -7), 8.1, 18.7, 'the chimney, 2.6 m thick, a heap of its own bricks at its foot')]),
 R('attic_stair', 'stair', 18.4, 21.2, -17, -8.6, 4.4, 6.2, decks=[
   deck(rect(18.4, -17, 21.2, -15.6), 8.1, 'the head, boarded round', SOLID), flight((19.8, -15.6), (19.8, -10.4), 8.1, 4.4, 2.4)]),
 R('attic', 'hall', 4.6, 26.6, -4.4, 20.4, 8.1, 2, ('truss', 9)),
]
ways = [
 Way('porch', None, (0, 0), 0, 1.4, 2.4, leaf='a studded batten door, hanging inward'),
 Way('porch', 'stair_hall', (4.7, 0), 0, 1.4, 2.4),
 Way('stair_hall', 'front_room', (6.9, -4.9), 0, 1.3, 2.3, leaf='a batten door, open'),
 Way('stair_hall', 'kitchen', (6.9, 4.9), 0, 1.3, 2.3, leaf='a batten door, open'),
 Way('kitchen', 'back_room', (17.3, 10.5), 0, 1.4, 2.3, note='the old back door of the first house, its leaf gone'),
 Way('front_room', 'cellar_stair', (17.3, -16), 0, 1.2, 2.3, leaf='a batten door beside the hearth, open a hand'),
 Way('cellar_stair', 'cellar', (17.3, -10), -4.2, 1.3, 2.3, note='a timber lintel in fieldstone'),
 Way('stair_hall', 'bedroom', (8, -4.9), 4.4, 1.3, 2.3, leaf='a door shut, not locked'),
 Way('stair_hall', 'upstairs', (6.05, 4.9), 4.4, 1.3, 2.3, leaf='a door, open'),
 Way('cellar', 'dug_way', (16.8, -5.7), -4.2, 1.5, 2.2, 'broken', note='the foundation stones taken out, by hand, long ago'),
 Way('dug_way', 'crypt', (29.4, -.2), -5.4, 1.5, 2.3, 'round', note='the bricks pushed inward'),
 Way('burying_ground', 'crypt', (39.6, .5), 0, 2.6, 2.6, kind='hatch', note='"the cavernous rift": one climbs out by the roots, and can go back'),
 Way('burying_ground', 'back_room', (27.5, 10.5), 0, 1.4, 2.3, kind='shortcut', leaf='the back door, a fallen slab leaning on it', note='the slab is dragged off from outside', side='burying_ground'),
 Way('burying_ground', 'landing', (10.9, -18.6), 8.1, 2.4, 2.8, 'broken', note='the window that "had lost its entire frame", and half the gable with it'),
 Way('attic', 'burying_ground', (15.6, 21), 9.1, 1.6, 2, kind='window', leaf='THE LATTICE: a leaded net of diamonds, no glass, that can swing', note='seen from both sides'),
 Way('landing', 'attic', (7.6, -5.7), 8.1, 2.4, 2.8, note='between the chimney and the slope of the roof; the mist stands in it'),
 Way('landing', 'attic_stair', (17.8, -16.3), 8.1, 1.2, 2.3, note='a hole in the boards, boarded round'),
 Way('attic_stair', 'bedroom', (17.3, -9.5), 4.4, 1.2, 2.3, kind='shortcut', leaf='THE LOCKED DOOR: oak, iron-strapped, clawed thin from the stair side', note='broken out from within', side='attic_stair'),
 Way('landing', 'bedroom', (7.8, -13), 8.1, 1.8, 1.8, kind='hatch', note="a hole in the attic floor, over the old man's bed"),
]
P = Plan('deserted_house', ch, ways, limits=(0, -40, 112, 40))
RING = dict(chamber='attic', x=15.6, z=8.6, r=9.5)
FOES = [
 ('front_room', 'moon_bog_wraith', 7, -14.4, 0, 'stands at the casement hole, looking out'),
 ('kitchen', 'reanimated_corpse', 11.6, 14.4, 0, 'bent over the trough'),
 ('back_room', 'rat_swarm', 24.6, 1.6, 0, 'in the loom'),
 ('upstairs', 'moon_bog_wraith', 15, 15.6, 4.4, 'lurks behind the hung gowns'),
 ('cellar', 'moon_bog_wraith', 7, -8.9, -4.2, 'behind the first brick pier, facing the path'),
 ('cellar', 'moon_bog_wraith', 7, -13.7, -4.2, 'behind the second, the same'),
 ('crypt', 'ghoul', 33.4, 3.8, -5.4, 'at the shelves, its back turned'),
 ('burying_ground', 'ghoul', 71, 19, 0, 'at an opened grave'),
 ('burying_ground', 'ghoul', 74.6, 22, 0, 'in it, to the shoulders'),
 ('burying_ground', 'moon_bog_wraith', 58, -7, 0, 'under the willow; it drifts to meet one between the tomb and the sapling'),
 ('landing', 'rat_swarm', 9, -11.4, 8.1, 'in the straw'),
]
FINDS = [
 ('front_room', 'an Echo casket', 15.2, -6.8, 0, 'in the Bible box with its three hasps'), ('burying_ground', 'an Echo casket', 60.6, 5.4, 0, "in the willow's hollow"),
 ('burying_ground', 'an Echo casket', 78.6, -20, 0, 'behind the far table tomb'), ('attic', "the tome *Carter's Account* (Insight 1; in the demo *Keziah's Formulae*)", 15.6, 19.8, 8.1, "on the lattice's sill, beyond the ring"),
]
def on(c, y, *L): return [(c, i, x, z, y, w) for i, x, z, w in L]
THINGS = (
 on('front_room', 0, ('table_plank_a', 10.6, -11, 'a gateleg spread, one plate, one cup, one knife'), ('chair_great_turned', 10.6, -12.4, 'at it; there is no other chair'), ('cupboard_press_oak', 15.4, -12, 'doors open, empty'))
 + on('kitchen', 0, ('table_plank_a', 8.4, 11, 'a trencher for one'), ('trough_oak_gnawed', 11.4, 15.6, 'on the floor before the hearth, its chain to a ring in the stone'), ('bucket_a', 14.8, 9, ''), ('barrel_oak_a', 6.2, 17.4, 'two'))
 + on('back_room', 0, ('loom_barn_web', 24.8, 1.4, 'a grey web half woven on it'), ('cradle_a', 20, -5.6, "bought and never used, the seller's straw still round it"), ('barrel_oak_a', 25.6, 12.4, ''), ('planks_a', 20.4, 12.8, ''))
 + on('bedroom', 4.4, ('bed_posts_gallows', 7.8, -13, 'turned so that who lies in it looks at the locked door'), ('door_attic_locked', 16, -9.5, 'in its frame'), ('candlestick_brass_a', 13.6, -11.2, 'on the floor, by a chair with its back broken'), ('chest_iron_a', 6, -7, ''))
 + on('upstairs', 4.4, ('wheel_spinning_great', 7.4, 9, ''), ('gowns_hung_lace', 14.6, 14.6, 'before the alcove'), ('lantern_tin_pierced', 6, 14, 'under the casement hole, a copy-book by it, and a shoe, one'))
 + on('cellar_stair', -4.2, ('barrel_oak_a', 19.2, -13.8, 'three, of salt'),)
 + on('cellar', -4.2, ('barrel_oak_a', 6, -16, ''), ('candles_a', 15.6, -7.4, 'one dip in a niche by the hole, burning'), ('tools_a', 15.2, -15.6, ''))
 + on('dug_way', -4.8, ('bucket_a', 21.4, -3.2, "at the end of a rope, a spade beside it worn to half its blade"), ('planks_a', 25.4, -1.2, 'props'))
 + on('crypt', -5.4, ('coffin_1710_trestles', 35, .4, 'the middle; its lid thrust off'), ('bones_sack_crypt', 39.2, -1.4, "Carter's sack, burst where it fell, under the rift"), ('roots_rift_ladder', 40.4, .5, 'from the vault down to the rubble: the ladder'), ('rubble_brick_a', 40.6, 2.6, 'under the rift, two'), ('coffin_pine_a', 34, -3.2, 'five on the shelves of both side walls'))
 + on('burying_ground', .9, ('tomb_riven_brick', 35.5, -.6, 'over the crypt; on its top two dents in the moss, side by side'),)
 + on('burying_ground', 0, ('willow_trunk_engulfing', 64, 2, ''), ('slab_slate_blank', 24, 30, 'the grass round it dead; the lattice stands over it'), ('grave_sapling_slab', 36, -27, ''), ('gate_iron_a', 5.4, 30, 'in the wall on the road, rusted shut'), ('wall_drystone_a', 80, 29, 'all round'),
   ('grave_slate_skull_a', 46, 14, 'seventy of these, leaning, in no rows'), ('grave_slate_urn_a', 52, -18, 'fifty'), ('grave_broken_a', 44, -30, 'twenty-four'), ('grave_table_a', 77, -21, 'five'), ('grave_box_a', 66, 24, 'four'), ('ladder_wood_a', 27.4, 24, 'against the house, rotten: the boy brought it'))
 + on('landing', 8.1, ('nest_straw_beast', 9.4, -12, 'four metres across'), ('bones_limb_a', 16, -13, 'fowls, sheep, and a post-rider\'s boot'), ('rubble_brick_a', 11.4, -10.2, ''))
 + on('attic', 8.1, ('casement_lattice_empty', 15.6, 20, 'in the gable'), ('stool_child_chained', 26, 6, ''), ('bones_ribcage_a', 5.4, 13, 'a calf\'s, under the eaves; two'), ('bones_limb_a', 25.6, 14.6, ''), ('candles_a', 25.6, 1.6, 'stubs along a beam, unlit')))
if __name__ == '__main__': report(P, targets=('attic', 'burying_ground', 'crypt'))

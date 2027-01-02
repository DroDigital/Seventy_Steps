from plan import *
SOLID = 'solid'
G1, G2, AT, CE = 1.6, 7.4, 12.6, -3.6           # the three floors and the cellar
ch = [
 Ch('drive', 'court', (0, 0, 17), ('poly', [(-4,.5),(4,.5),(8.6,8),(9,16),(4.4,24),(1.4,30),(5,35.4),(-6.4,35.4),(-8.6,29),(-5,21),(-1,14.6),(-1.6,8.6)]), 7, ('sky',)),
 Ch('lawn', 'court', (0, 0, 46), ('poly', [(-14,37),(16,36.6),(25,42),(25,56),(13.4,56.4),(13.4,53.4),(-13.4,53.4),(-13.4,56.4),(-25,56),(-24,42)]), 13, ('sky',), decks=[
   named(flight((0,50.6),(0,53.2), 0, G1, 14), 'the broad stone steps')]),
 Ch('portico', 'hall', (0, G1, 58), ('rect', 24.6, 7), 10.4, ('flat',), decks=[named(floor(rect(-12.2,58.6,-3,61.4), G2), 'the upper balcony, what holds'), named(ladder((-9.4,57.9), G1, G2), 'its fallen half, aslant, climbed as a ladder')]),
 Ch('hall', 'hall', (0, G1, 72.8), ('apse', 11, 20), 10, ('flat',), turn=180, decks=[
   named(floor(rect(-5.5,62.8,5.5,65.6), G2), 'the gallery over the door'), named(floor(rect(-5.5,65.6,-3,77), G2), 'the west gallery'), named(floor(rect(3,65.6,5.5,77.3), G2), 'the east gallery'),
   named(spiral((0,77.3), 2.5, 5.5, G1, G2, 270, -180), 'the great curved staircase, half round the end of the hall under the Palladian window')]),
 Ch('parlour', 'hall', (12, G1, 68.6), ('rect', 10.6, 11.6), 4.8, ('flat',)),
 Ch('marceline', 'hall', (12, G2, 68.6), ('rect', 10.6, 11.6), 4.2, ('flat',)),
 Ch('corner_room', 'hall', (-12, G2, 68), ('rect', 10.6, 10.4), 4.2, ('flat',)),
 Ch('back_stair', 'stair', (-10.4, CE, 81.4), ('rect', 5.4, 13.4), 19.6, ('flat',), decks=[
   named(flight((-11.8,77.4),(-11.8,85.4), CE, G1, 2.5, False, 'open'), 'cellar to ground'), named(floor(rect(-13.1,85.4,-7.7,88.1), G1), 'the ground landing'),
   named(flight((-9,85.4),(-9,77.6), G1, G2, 2.5, False, 'open'), 'ground to second floor'), named(floor(rect(-13.1,74.7,-7.7,77.6), G2), 'the upper landing'),
   named(flight((-11.8,77.6),(-11.8,85.4), G2, AT, 2.5, False, 'open'), 'the attic steps, several treads missing'), named(floor(rect(-13.1,85.4,-7.7,88.1), AT), 'the attic landing')]),
 Ch('back_passage', 'passage', (-.4, G1, 88), ('rect', 9.6, 7.8), 3.6, ('flat',)),
 Ch('attic_corridor', 'passage', (0, AT, 75.4), ('rect', 2.8, 25.2), 3, ('slant', 1)),
 Ch('studio', 'hall', (-9.2, AT, 68), ('rect', 13, 11), 2.6, ('slant', 4.4)),
 Ch('marsh_room', 'hall', (6.8, AT, 78.6), ('rect', 8, 7), 2.4, ('slant', 1.6)),
 Ch('cellar', 'hall', (4, CE, 74), ('poly', [(-6.4,64),(16,63.4),(16,74),(13.6,74),(13.6,82.4),(-6.4,82.4)]), 3.4, ('beams', .8)),
 Ch('bulkhead', 'stair', (8, CE, 87.7), ('rect', 3.4, 8.4), 6.6, ('flat',), decks=[named(flight((8,84.6),(8,90.2), CE, 0, 3.4), 'the bulkhead steps'), named(floor(rect(6.3,90.2,9.7,91.9), 0, SOLID), 'the head')]),
 Ch('rear_yard', 'court', (0, 0, 109), ('poly', [(-24,94),(-14,92),(-6,93.4),(14,93.4),(22,97),(23.6,108),(21,125.4),(-21,125.4),(-25,112)]), 8, ('sky',), decks=[named(floor(rect(-3,93.4,3,95.6), G1, SOLID), 'the back step'), flight((0,97.8),(0,95.6), 0, G1, 3)]),
 Ch('cabin', 'hall', (30, .4, 108), ('rect', 8, 6.4), 2.5, ('slant', 1.6), turn=90),
]
ways = [
 Way('drive', None, (0,0), 0, 6, 5, note='between the carved stone pillars'),
 Way('drive', 'lawn', (-.6,36.2), 0, 8, 6, 'broken'),
 Way('lawn', 'portico', (0,54), G1, 13, 9, note='the open front, between the columns'),
 Way('portico', 'hall', (0,62.1), G1, 2, 3.6, 'round', leaf='the six-panelled door under its fanlight'),
 Way('portico', 'hall', (-4.2,62.1), G2, 1.4, 2.6, 'flat', 'shortcut', 'the balcony door, its shutter nailed on the inside', side='hall'),
 Way('hall', 'parlour', (6.1,70.6), G1, 2.2, 3, 'flat', leaf='two leaves, one off its hinge'),
 Way('hall', 'back_stair', (-6.6,76), G2, 1.6, 2.6, 'flat') ,
 Way('hall', 'corner_room', (-6.1,69), G2, 1.4, 2.6, 'flat', leaf='a door that is kept locked, and is not'),
 Way('hall', 'marceline', (6.1,70.4), G2, 1.6, 2.6, 'flat'),
 Way('back_stair', 'back_passage', (-6.6,86.8), G1, 1.6, 2.5, 'flat'),
 Way('back_passage', 'hall', (0,83.4), G1, 1.8, 2.4, 'flat', 'shortcut', "the service door under the great stair, bolted on the passage's side", side='back_passage'),
 Way('back_stair', 'attic_corridor', (-4.6,86.6), AT, 1.8, 2.4, 'flat'),
 Way('attic_corridor', 'studio', (-2,66.4), AT, 1.8, 2.5, 'flat', leaf='the last door on the left'),
 Way('attic_corridor', 'marsh_room', (2.1,78.6), AT, 1.4, 2.4, 'flat'),
 Way('studio', None, (-10,62), AT + .9, 5, 1.6, 'segment', 'balcony', note='the dormer lights to the north: the lawn and the drive'),
 Way('back_stair', 'cellar', (-7,76), CE, 1.6, 2.4, 'segment'),
 Way('cellar', 'bulkhead', (8,83), CE, 2.2, 2.6, 'segment'),
 Way('bulkhead', 'rear_yard', (8,92.6), 0, 2.6, 2.6, 'flat', leaf='two sloping doors, thrown back'),
 Way('back_passage', 'rear_yard', (0,92.7), G1, 1.8, 2.6, 'flat', 'shortcut', "the back door, a plank nailed across it on the yard's side", side='rear_yard'),
 Way('rear_yard', 'cabin', (25.4,108), .2, 1.4, 2.2, 'flat', leaf='a plank door on leather hinges'),
 Way('rear_yard', None, (0,126), 0, 8, 4.6, note="the arena's own gate"),
]
P = Plan('medusa_gorgon', ch, ways, limits=(-75,0,60,126))
FOES = [
 ('drive','martense_degenerate',5.4,13,0,"out of the briers at the drive's second bend, close to the ground; it has been licking the pillar's foot"),
 ('lawn','martense_degenerate',-9.6,45,0,"stands among the stone people as still as they, one arm up; it moves when it has been passed"),
 ('lawn','martense_degenerate',15,50,0,"the second, in another row, on all fours beside a stone dog"),
 ('parlour','rat_swarm',14.8,66,1.6,"in the sofa by the long window; comes out through its seat when one is under the stain"),
 ('attic_corridor','rat_swarm',0,70.4,12.6,"under the rotten carpet: the carpet runs"),
 ('studio','reanimated_corpse',-6.6,70.6,12.6,"young, in a travelling coat, with the machete from the wall; stands with his face to the shrouded easel and guards it"),
 ('back_passage','rat_swarm',2.4,89.4,1.6,"in the fallen plaster under the bell board; a bell rings when it is roused"),
 ('cellar','reanimated_corpse',11,79,-3.6,"out of the lime by the wine casks, thin, white with it, a black coil fast about him from throat to knee; he comes slowly, for it drags him back"),
 ('cellar','reanimated_corpse',-3.6,66,-3.6,"tall, old, burnt, on a spade: he turns only if the far grave is trodden on"),
]
FINDS = [
 ('parlour','a box of cartridges',8.4,64.4,1.6,"in the sewing table"),
 ('corner_room','an Echo casket',-15.6,71.6,7.4,"in the planter's secretary, beside the revolver that is gone"),
 ('marsh_room','an Echo casket',9.6,80.8,12.6,"under the painter's cot"),
 ('cellar','a box of cartridges',14.4,64.6,-3.6,"behind the casks"),
 ('cabin','an Echo casket',32.4,105.4,.4,"under the bed, in a cloth, put there for someone"),
 ('rear_yard',"the page The Overseer's Letter",3.4,118,0,'where it lies today, 8 m before the gate'),
]
THINGS = [
 ('drive','gate_pillar_carved',-3.3,1.4,0,'and its fellow at x 3.3'),
 ('drive','linden_dying',7.6,12,0,'one of seven along the bends'),
 ('lawn','stone_guest_woman',-4.6,44,0,'the stone people: nine here, three of each kind, all with the head lifted to one window'),
 ('lawn','stone_guest_man',5.2,42.6,0,''),
 ('lawn','stone_guest_child',-3.4,41.4,0,''),
 ('portico','column_ionic_burnt',-9.8,55.6,1.6,'one of six, 4 m apart; the fifth lies on the lawn'),
 ('hall','console_empire',4.4,66.6,1.6,"with the small lamp, lit"),
 ('hall','pier_glass_empire',-4.9,68,1.6,'turned to the wall'),
 ('parlour','sofa_empire',14.6,66,1.6,'under the long window'),
 ('parlour','chimneypiece_marble_a',12,73.6,1.6,''),
 ('marceline','mirror_long',12.6,73.4,7.4,'against the chimney breast'),
 ('marceline','dressing_table_marceline',16.2,67,7.4,''),
 ('corner_room','secretary_planter',-15.8,69,7.4,''),
 ('corner_room','bed_fourposter_a',-14.6,65.4,7.4,''),
 ('studio','easel_shrouded',-9.4,68.4,12.6,'in the centre of the floor'),
 ('studio','trophy_wall',-15,71,12.6,'on the west knee-wall'),
 ('marsh_room','bed_iron_a',9,77,12.6,''),
 ('cellar','cask_rack_a',14.6,70,-3.6,'three in a row by the wall'),
 ('cellar','grave_lime',10.8,76.4,-3.6,'and hers beside it, 2 m to the north, open and empty'),
 ('rear_yard','storehouse_lime_barrel',-16,103,0,'five before the storehouse\'s ruin'),
 ('rear_yard','wash_kettle',12,101,0,'over a dead fire'),
 ('cabin','rocking_chair_cabin',29,106.4,.4,"by the cold hearth"),
]
if __name__ == '__main__':
    report(P, targets=('rear_yard','hall','cellar'))
    for nm,a,b in [('cellar',-4,-1),('ground',-.5,2),('second',7,8),('attic',12,14)]:
        print('---',nm); print(P.draw(a,b,2)[0])
    print(P.section(['drive','lawn','portico','hall','cellar','studio','attic_corridor','bulkhead','rear_yard'],'z',1.5,1.5))

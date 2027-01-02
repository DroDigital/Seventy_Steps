from plan import *
SOLID = 'solid'
ch = [
 Ch('brook', 'court', (-20, -2.2, 0), ('poly', [(-.5,-8),(-.5,8),(-6,17),(-16,19),(-23,15),(-28,8),(-40,8),(-40,-5),(-37,-16),(-30,-21),(-18,-18),(-8,-19)]), 15, ('sky',), decks=[
   named(floor([(-.4,-8),(-7.5,-18.6),(-7.5,17.2),(-6,17),(-.4,8)], 0, SOLID), 'the bank by the road'),
   named(floor([(-15.5,-18.2),(-15.5,19),(-16,19),(-23,15),(-28,8),(-40,8),(-40,-5),(-37,-16),(-30,-21),(-18,-18)], 0, SOLID), 'the farther bank'),
   named(floor(rect(-7.4,-1.6,-15.6,1.6), 0), 'the rustic bridge'),
   named(floor([(-26.6,-11.2),(-29.4,-17.8),(-34,-17.8),(-34,-11.6),(-29.5,-10.2)], 4, SOLID), 'the landing among the oaks'),
   named(floor([(-34.6,-3),(-40,-3),(-40,8),(-34.6,8)], 8, SOLID), 'the brow'),
   flight((-19.2,-2.5),(-28,-13.2), 0, 4, 3.6, True), flight((-32,-12.4),(-37.2,-2.6), 4, 8, 3.6, True),
   flight((-7.6,7),(-12.8,7), 0, -2.2, 2.6, True), flight((-15.4,12),(-10.2,12), 0, -2.2, 2.6, True) ]),
 Ch('lane', 'court', (-66, 0, 28), ('poly', [(-14,21),(-20,21),(-24,25),(-60,26.5),(-99,25),(-111,21),(-112.5,15),(-119,15),(-117.5,24),(-104,30.5),(-60,32),(-20,31),(-12.5,28)]), 3, ('sky',)),
 Ch('pasture', 'court', (-58, 8, -3), ('poly', [(-41.5,-3),(-41.5,7),(-48,15),(-60,17),(-72,13),(-75.5,6),(-75.5,-12),(-70,-20),(-56,-23),(-46,-15)]), 5, ('sky',)),
 Ch('orchard', 'court', (-85.5, 3.5, 3), ('poly', [(-77,-15),(-77,12),(-79,24),(-91,24),(-94,14),(-94,-15)]), 9.5, ('sky',), decks=[
   named(floor(rect(-76.9,-4,-78.2,4), 8, SOLID), "the path's head"), flight((-78.2,0),(-89.7,0), 8, 3.5, 4.4, True) ]),
 Ch('barn', 'hall', (-85, 3.5, -22.5), ('rect', 14, 12), 4.2, ('truss', 4.6), decks=[
   named(floor(rect(-78,-28.5,-82,-16.5), 6.4), 'the east loft'), named(floor(rect(-88,-28.5,-92,-16.5), 6.4), 'the west loft'),
   named(floor(rect(-82,-28.5,-88,-26.7), 6.4), 'the plank between them'), named(ladder((-82.4,-18.5), 3.5, 6.4), 'up through a trap in the east loft') ]),
 Ch('kitchen', 'hall', (-98, 3.5, 1.5), ('poly', [(-95,-3),(-95,6),(-101,6),(-101,-9.3),(-98.6,-9.3),(-98.6,-3)]), 2.5, ('beams',)),
 Ch('stair', 'stair', (-98.2, .3, 7.8), ('rect', 6.4, 1.6), 9.1, ('flat',), decks=[
   named(floor(rect(-95,7,-96.3,8.6), 3.5), 'the foot, by the kitchen'), flight((-96.3,7.8),(-100.9,7.8), 3.5, 7, 1.6, under='open'), named(floor(rect(-100.9,7,-101.4,8.6), 7), 'the head'),
   named(floor(rect(-100,7,-101.4,8.6), 3.5), "the cellar stair's head"), flight((-100,7.8),(-95.8,7.8), 3.5, .3, 1.6, under='open') ]),
 Ch('attic_hall', 'passage', (-103.3, 3.5, -.35), ('rect', 1.8, 17.9), 5.8, ('flat',), decks=[
   named(floor(rect(-102.4,-3.5,-104.2,8.6), 7, SOLID), 'the hall, over the chimney'), flight((-103.3,-8.1),(-103.3,-3.5), 3.5, 7, 1.8) ]),
 Ch('thaddeus', 'hall', (-97.7, 7, 1), ('rect', 5.4, 8), 1.4, ('slant', 1.6)),
 Ch('nabby', 'hall', (-107.5, 7, 3.5), ('rect', 4.6, 9), 2.1, ('slant', .8)),
 Ch('sitting_room', 'hall', (-107.6, 3.5, -4.15), ('rect', 4.8, 10.3), 2.4, ('beams',)),
 Ch('forecourt', 'court', (-117.4, 0, .5), ('poly', [(-111.5,-12),(-111.5,13),(-123.3,13),(-123.3,-12)]), 7, ('sky',), decks=[
   named(floor(rect(-111.4,-12,-113.6,13), 3.5, SOLID), 'the dooryard'), flight((-113.6,3.4),(-118.4,3.4), 3.5, 0, 3) ]),
 Ch('cellar', 'hall', (-98, -8.2, 1.5), ('rect', 6, 9), 10.7, ('beams',), decks=[
   named(floor(rect(-95,-3,-101,6), .3, SOLID, holes=[rect(-98,-1.6,-101,2)]), 'the cellar floor'), named(ladder((-98.2,1.4), -8.2, .3), 'two farm ladders lashed') ]),
 Ch('culvert', 'passage', (-131, -8.2, -4), ('poly', [(-102.3,-1.4),(-102.3,1.8),(-118.6,-7),(-158.4,1.4),(-158.4,-1.8),(-118.8,-10.4)]), 1.9, ('barrel', 1.2)),
 Ch('well_foot', 'cave', (-168, -8.2, 0), ('round', 8.6), 4.6, ('dome', 1.9), pits=[pit(Point(-168,0).buffer(4.4), 'ooze')]),
 Ch('valve_shaft', 'shaft', (-119, -8.2, -14.8), ('round', 1.7), 11.4, ('flat',), decks=[
   named(floor(Point(-119,-14.8).buffer(1.75), 0, holes=[rect(-119.6,-16.3,-118.4,-15.1)]), 'the valve floor'), ladder((-119,-15.4), -8.2, 0) ]),
]
# (the cellar's solid deck is a ring about its hole: the hole's own floor is the chamber's)
ways = [
 Way('brook', None, (0,0), 0, 4, 4, note="a gap in the north road's stone wall"),
 Way('brook', 'lane', (-17,20), 0, 3, 3, note='the old front road, open'),
 Way('brook', 'pasture', (-40.75,2), 8, 4, 4, 'broken', note='bars let down between two field stones'),
 Way('pasture', 'orchard', (-76.2,0), 8, 4.4, 4, 'broken', note='the path through the fields'),
 Way('pasture', None, (-73.4,-15.4), 9, 7, 3.5, 'broken', 'balcony', note='the brow\'s north-west corner: a tumbled wall one looks over, through the gap between barn and house'),
 Way('orchard', 'barn', (-85,-15.7), 3.5, 3.6, 3.6, note='a pair of barn doors on wooden rails, one fallen'),
 Way('barn', None, (-92.4,-22.5), 6.4, 1.6, 1.9, kind='window', note="the hay door in the gable, over the dam's end"),
 Way('orchard', 'kitchen', (-94.5,3), 3.5, 1.2, 2.2, leaf='the back door, off its latch'),
 Way('kitchen', 'stair', (-95.7,6.5), 3.5, 1.1, 2.2, leaf="the boxed-in staircase's door"),
 Way('kitchen', 'stair', (-100.45,6.5), 3.5, 1.1, 2.2, leaf="the cellar door"),
 Way('kitchen', 'attic_hall', (-101.7,-8.65), 3.5, 1.2, 2.2, kind='shortcut', leaf='a plank door bolted on the stair side', side='attic_hall'),
 Way('stair', 'attic_hall', (-101.9,7.8), 7, 1.1, 2.2),
 Way('stair', 'cellar', (-95.6,6.5), .3, 1.1, 2.2),
 Way('attic_hall', 'thaddeus', (-101.4,-2), 7, 1.1, 2.2, leaf="a low white door, open, beside the chimney"),
 Way('attic_hall', 'nabby', (-104.7,3), 7, 1.1, 2.2, leaf='the low white door, its bolt drawn'),
 Way('nabby', None, (-110.3,4), 7.5, 3, 1.6, 'broken', 'balcony', leaf='a panel of the ash wall with the small barred window in it; it stands until it is leaned on or struck, then goes to dust', note='over the dam, down on the well'),
 Way('attic_hall', 'sitting_room', (-104.7,-8.65), 3.5, 1.2, 2.2),
 Way('sitting_room', 'forecourt', (-110.75,-4), 3.5, 1.2, 2.2, kind='shortcut', leaf='the front door, its heavy extra bar dropped on the inside', side='sitting_room'),
 Way('sitting_room', 'forecourt', (-110.75,-1), 4.3, 1.6, 1.3, kind='window', note='small panes'),
 Way('lane', 'forecourt', (-116,14), 0, 3.4, 3, kind='shortcut', leaf="a five-barred gate, its chain hooked on the yard's side", side='forecourt'),
 Way('cellar', 'culvert', (-101.6,.2), -8.2, 2.2, 2.4, 'segment'),
 Way('culvert', 'valve_shaft', (-119,-11.8), -8.2, 1.2, 2.2, 'segment'),
 Way('valve_shaft', 'forecourt', (-119,-12.5), 0, 1.2, 2.2, kind='shortcut', leaf="an iron door that opens from within", side='valve_shaft'),
 Way('culvert', 'well_foot', (-159,-.2), -8.2, 2.6, 2.8, 'broken'),
 Way('forecourt', None, (-123.8,0), 0, 8, 6.5, note="the arena's own gate, the sluice"),
]
P = Plan('colour_out_of_space', ch, ways, limits=(-178,-60,1,60), keep=[('sign arkham_heath',-68,44,10)])
FOES = [
 ('brook','moon_bog_wraith',-11.6,-11,-2.2,"stands over the water above the bridge like the low mist, and comes along the bed after whoever wades; it leaves the bridge alone"),
 ('pasture','reanimated_corpse',-74.2,-9.6,8,"one of the reservoir's men, sitting against the brow wall with his back to the comer, looking at the farm; rises only when passed"),
 ('pasture','reanimated_corpse',-53,9,8,"another, walking a small round about the dead cattle as if he still had to keep them off the grass"),
 ('orchard','ghoul',-85,19.5,3.5,"digging in the railed plot, and finding only dust; its back to the path"),
 ('orchard','reanimated_corpse',-91.8,-6.6,3.5,"by the open woodshed, splitting nothing on the block, over and over"),
 ('barn','reanimated_corpse',-86,-24,3.5,"in the threshing floor's far end, holding a halter that has nothing in it"),
 ('barn','reanimated_corpse',-90,-20,6.4,"lies in the grey hay of the west loft and gets up when the plank is trodden"),
 ('nabby','reanimated_corpse',-106.6,6.6,7,"in the far corner, low, moving very slowly and crumbling as it moves; it does not come out of the room"),
 ('culvert','reanimated_corpse',-124,-7,-8.2,"one of the gang, still shovelling toward the light"),
 ('culvert','reanimated_corpse',-146,-2.6,-8.2,"another, standing with his face to the light and his back to whoever comes"),
]
FINDS = [
 ('brook','a box of cartridges',-31.5,5.6,0,'in the bramble hollow under the brow, seen from above on the brow and come to by the bank'),
 ('orchard','an Echo casket',-88.6,21.4,3.5,'on the turned earth of the newest grave'),
 ('barn','an Echo casket',-90.6,-26.8,6.4,'in the west loft, by the hay door'),
 ('thaddeus','a box of cartridges',-96.2,3.8,7,"under the boy's bed"),
 ('cellar','a box of cartridges',-95.9,-2.2,.3,'on the potato bin'),
 ('well_foot','an Echo casket',-173.8,-2.4,-8.2,'on the ledge across the ooze, among the small bones'),
 ('forecourt',"the page The Surveyors' Report",-118,-3.6,0,'where it lies today, 8 m before the gate'),
]
THINGS = [
 ('brook','signpost_a',-4.4,5.4,0,"the arm to the farm road broken off"),
 ('brook','tree_orchard_grey_b',-34,-7,0,'and three more on the slope, as the wood gives way'),
 ('lane','sapling_hitching',-104,24.6,0,"the pair the horses were tied to, one torn off"),
 ('pasture','bones_ribcage_a',-52,6,8,"the cattle, fallen in where they stood, four of them about here"),
 ('pasture','hay_wain',-62,-17,8,'on its ruts by the north wall'),
 ('orchard','tree_orchard_grey_a',-83,8,3.5,'the orchard: eight in two rows, four either side of the ramp'),
 ('orchard','beehives_bench',-92.8,11,3.5,'against the wall'),
 ('orchard','pine_boxes_blanket',-92.6,-11.5,3.5,'at the back of the open woodshed'),
 ('barn','cart_farm_a',-85,-19.4,3.5,'on the threshing floor, its shafts down'),
 ('kitchen','hearth_cavernous',-100.4,1.5,3.5,'in the west wall, its back to the stack'),
 ('kitchen','couch_gardner',-96,4.9,3.5,'along the south wall'),
 ('kitchen','table_plank_a',-97.4,-.6,3.5,''),
 ('attic_hall','trunk_steamer_a',-103.7,7.6,7,'at the hall\'s blind end'),
 ('thaddeus','bed_iron_a',-96.4,3.9,7,''),
 ('nabby','window_barred_ash',-109.6,4,7,'fills the opening in the west wall until it falls'),
 ('nabby','bed_iron_a',-108.6,.6,7,'overturned against the door side'),
 ('sitting_room','mantel_gardner',-105.6,-3.2,3.5,'on the east wall'),
 ('sitting_room','settle_a',-106,-6.6,3.5,'drawn before the pantry-side door'),
 ('forecourt','rubble_ashlar_a',-121,-9.4,0,"a spare ring of the works' curbstones, never set"),
 ('valve_shaft','penstock_wheel',-120,-14,0,'the valve pedestal'),
 ('well_foot','bones_skulls_a',-172.6,2.6,-8.2,'two, not grown men\'s, at the ledge\'s far side'),
 ('well_foot','bones_limb_a',-167,-6.4,-8.2,'the deer'),
]
if __name__ == '__main__':
    report(P, targets=('forecourt','well_foot','nabby','barn'))
    for nm,a,b in [('upper',5.5,9),('ground',-2.5,4.5),('under',-9,-5)]:
        print('---',nm); print(P.draw(a,b,2)[0])
    print(P.section(['brook','pasture','orchard','kitchen','thaddeus','attic_hall','nabby','sitting_room','forecourt','cellar','culvert','well_foot'],'x',1.5,1.5))

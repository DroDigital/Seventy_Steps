from plan import *
SOLID = 'solid'
ch = [
 Ch('porch', 'hall', (0, 0, -5.6), ('rect', 18, 10), 5.2, ('beams',)),
 Ch('undercroft', 'hall', (-2, 0, -17.6), ('rect', 20, 11), 4.6, ('groin', .8)),
 Ch('lift_shaft', 'shaft', (2, 0, -27), ('rect', 5, 5), 21.5, ('flat',), decks=[lift((2,-27), 1.5, [0, 12, 17]), named(floor(rect(-.4,-29.45,4.4,-28.5), 12), 'a sill'), named(floor(rect(-.4,-29.45,4.4,-28.5), 17), 'a sill')]),
 Ch('lobby', 'hall', (0, 12, -38.3), ('rect', 24, 15), 10, ('beams',), decks=[ named(ring(2.6, 17), 'the gallery'), named(flight((-1.2,-38.3),(-9.4,-38.3), 12, 17, 3.4, False, 'open'), 'the grand stair')]),
 Ch('ballroom', 'hall', (25.5, 12, -38.3), ('rect', 24, 15), 8, ('barrel', 2), decks=[named(floor(rect(13.6,-45.7,16.4,-30.9), 17), 'the gallery over the doors'), named(flight((16.4,-32.4),(24.6,-32.4), 17, 12, 2.8, False, 'open'), 'its stair'), named(floor(rect(32.6,-45.6,37.4,-34.9), 12.7, SOLID), "the orchestra's stand"), flight((31.6,-38.3),(32.6,-38.3), 12, 12.7, 4)]),
 Ch('veranda', 'hall', (9, 12, -50), ('rect', 58, 6), 5, ('beams',), turn=0),
 Ch('cliff_steps', 'court', (31, 0, -67.2), ('rect', 4.8, 25.4), 16, ('sky',), decks=[
   named(floor(rect(28.6,-57,33.4,-54.5), 12, SOLID), 'the head'), named(flight((31,-57),(31,-65.6), 12, 6, 4.7), 'the upper steps'), named(floor(rect(28.6,-68.2,33.4,-65.6), 6, SOLID), 'the turnstile landing'), named(flight((31,-68.2),(31,-76.8), 6, 0, 4.7), 'the lower steps')]),
 Ch('sands', 'court', (4, 0, -75), ('poly', [(-19,-57),(-8,-55.4),(8,-56.4),(20,-55.6),(26.2,-58),(26.6,-80),(27,-91.4),(-20,-91.4),(-20,-74)]), 8, ('sky',)),
 Ch('kitchens', 'hall', (-20, 12, -37.3), ('rect', 13, 13), 4, ('beams',)),
 Ch('service', 'stair', (-16.4, 0, -18.6), ('rect', 5.6, 13), 15.4, ('flat',), decks=[
   flight((-14.9,-22.4),(-14.9,-14.2), 0, 6, 2.3), named(floor(rect(-19.2,-14.2,-13.6,-12.1), 6), 'the turn'), flight((-17.9,-14.2),(-17.9,-22.4), 6, 12, 2.3), named(floor(rect(-19.2,-25.1,-16.6,-22.4), 12), 'the head')]),
 Ch('tower_suite', 'hall', (-20.2, 17, -34.6), ('rect', 13, 8), 3.4, ('flat',)),
 Ch('tower', 'shaft', (-33, 17, -38), ('round', 4.8), 14, ('dome', 1.6), decks=[
   named(spiral((-33,-38), 2.6, 4.8, 17, 27, 100, 330), 'the winding stair'), named(floor([(-33 + 4.8*math.sin(math.radians(b)), -38 - 4.8*math.cos(math.radians(b))) for b in range(70, -166, -12)] + [(-33 + .4*math.sin(math.radians(b)), -38 - .4*math.cos(math.radians(b))) for b in (-164, 70)], 27), 'the lantern room, r .4 to 4.8, bearings -166° to 70° (0 = north, clockwise)')]),
 Ch('smoking_room', 'hall', (44.4, 12, -38.3), ('rect', 11, 12), 4.4, ('beams',)),
 Ch('cove', 'court', (-29.5, 0, -73), ('poly', [(-37.6,-57),(-30,-55),(-21,-56.6),(-21.4,-76),(-21.4,-90),(-37.8,-90)]), 8, ('sky',), decks=[
   named(floor(rect(-37.7,-86,-34.4,-62), 1.2), 'the hotel wharf'), named(floor(rect(-34.4,-64.6,-28.4,-62), 1.2), 'its foot'), flight((-26.4,-63.3),(-28.4,-63.3), 0, 1.2, 2.4)], pits=[pit([(-34.3,-89.9),(-34.3,-64.7),(-30.4,-64.7),(-27.4,-76),(-26.6,-89.9)], 'deep water')]),
 Ch('museum', 'hall', (-44.6, -1.8, -73), ('poly', [(-39.8,-60),(-40.4,-57.6),(-48.8,-57.6),(-49.4,-60),(-49.6,-73),(-48.6,-82),(-46.2,-87),(-44.6,-88.8),(-43,-87),(-40.6,-82),(-39.6,-73)]), 6.4, ('beams',), decks=[
   named(ring(2.1, 1.2), "the visitors' gallery"), named(flight((-46.9,-60.4),(-42.6,-60.4), -1.8, 1.2, 1.6, False, 'open'), "the keeper's steps")]),
 Ch('sea_cave', 'cave', (-22, 0, -42), ('cave', [(-7.4,-31),(-12,-30),(-22,-31.4),(-33,-35),(-37,-43),(-34,-51),(-27,-53.6),(-20,-51),(-16,-44),(-9.6,-37)]), 6.4, ('cave', 2.4), pits=[pit([(-24,-37),(-31,-40),(-32,-48),(-27.6,-50),(-23,-44)], 'the surge channel')]),
]
ways = [
 Way('porch', None, (0,0), 0, 7, 4, 'segment', note='the carriage arch'),
 Way('porch', 'undercroft', (-1,-11.3), 0, 3.2, 3, 'segment', leaf='two glazed doors, one wedged'),
 Way('undercroft', 'lift_shaft', (2,-23.8), 0, 2, 2.6, 'flat', leaf='a folding brass gate'),
 Way('lift_shaft', 'lobby', (2,-30.2), 12, 2, 2.6, 'flat', leaf='a folding brass gate'),
 Way('lift_shaft', 'lobby', (2,-30.2), 17, 2, 2.6, 'flat', leaf='the same, above'),
 Way('lobby', 'ballroom', (12.7,-38.3), 12, 4, 3.8, 'round', 'shortcut', 'two leaves with etched glass, a chair through their handles on the farther side', side='ballroom'),
 Way('lobby', 'ballroom', (12.7,-43.4), 17, 2, 2.8, 'round', leaf='a glazed door, ajar'),
 Way('lobby', 'veranda', (0,-46.4), 12, 3.6, 3.6, 'segment', leaf='glass doors, locked for the season; opened from the veranda', kind='shortcut', side='veranda'),
 Way('ballroom', 'veranda', (18.5,-46.4), 12, 3, 4, 'round', leaf='french windows, open'),
 Way('ballroom', 'veranda', (30.5,-46.4), 12, 3, 4, 'round', leaf='french windows, open'),
 Way('ballroom', 'smoking_room', (38.2,-33.4), 12, 1.6, 2.6, 'flat', leaf='a baize door'),
 Way('veranda', None, (-12,-53), 13, 10, 3.6, 'segment', 'balcony', note='the open side: post and rail the whole length'),
 Way('veranda', None, (4,-53), 13, 14, 3.6, 'segment', 'balcony'),
 Way('veranda', None, (20,-53), 13, 12, 3.6, 'segment', 'balcony'),
 Way('veranda', 'cliff_steps', (31,-53.8), 12, 3.6, 3.6, 'segment'),
 Way('cliff_steps', 'sands', (27.6,-78.4), 0, 3, 4, 'broken'),
 Way('sands', 'cove', (-20.6,-73), 0, 4, 5, 'broken', note='round the foot of the rock, over weed'),
 Way('cove', 'museum', (-38.7,-70), 1.2, 1.8, 2.4, 'flat', note='the gangway, under a painted board without letters'),
 Way('cove', 'sea_cave', (-27.5,-54.4), 0, 5, 4.4, 'broken'),
 Way('sea_cave', 'undercroft', (-9.2,-27), 0, 1.8, 2.6, 'segment', 'shortcut', "the iron door by which fish and ice came in, barred on the cave's side", side='sea_cave'),
 Way('lobby', 'kitchens', (-12.7,-42.6), 12, 1.8, 2.6, 'flat', leaf='a swing door with a round pane'),
 Way('kitchens', 'service', (-18,-28), 12, 1.8, 2.6, 'flat'),
 Way('service', 'undercroft', (-12.8,-23.2), 0, 1.8, 2.6, 'flat', 'shortcut', "the baggage door, bolted on the stair's side", side='service'),
 Way('lobby', 'tower_suite', (-12.8,-34.6), 17, 1.6, 2.6, 'flat', leaf='a door with a brass number plate, blank'),
 Way('tower_suite', 'tower', (-27.5,-36), 17, 1.5, 2.4, 'round'),
 Way('tower', None, (-35.4,-42.2), 27.9, 5, 2.6, 'round', 'balcony', note='the windows to the sea'),
 Way('sands', None, (0,-92), 0, 8, 4.6, note="the arena's own gate in the sea wall"),
]
P = Plan('martins_beach_horror', ch, ways, limits=(-70,-91.6,70,1), keep=[('sign innsmouth_reef',8,10,8)])
FOES = [
 ('undercroft','innsmouth_hybrid',-8.6,-18.6,0,"in a porter's cap, setting a trunk from one pile on the other; when he has done he sets it back"),
 ('lobby','innsmouth_hybrid',8.8,-34.4,12,"behind the desk, turning the leaves of the register with a wet thumb; it looks up only when the lift's gate has been opened"),
 ('ballroom','innsmouth_hybrid',21,-40.6,12,"in evening clothes that were not made for it, facing the sea windows, swaying backward and forward"),
 ('ballroom','innsmouth_hybrid',25,-36.4,12,"the same, a step behind"),
 ('ballroom','innsmouth_hybrid',28.6,-41,12,"the same; when one is struck the others go on swaying for a breath, then turn together"),
 ('kitchens','deep_one',-22.6,-40.4,12,"at the fish slab, its back to the swing door, eating what the last season left in the ice"),
 ('tower','dagon_priest',-34.6,-39.6,27,"at the telescope, looking at the reefs; there is no one to call from up here, so he fights"),
 ('cove','deep_one',-35.8,-82,1.2,"on the end of the wharf, holding the vessel's stern line as one holds a dog"),
 ('museum','deep_one',-44.6,-78,-1.8,"lying in the cradle, where the infant lay, on its side; it gets up when one is on the keeper's steps"),
 ('sea_cave','deep_one',-18,-41,0,"at the edge of the surge channel, hauling a net in"),
 ('sea_cave','innsmouth_hybrid',-31.6,-37,0,"holding the lamp for it"),
]
FINDS = [
 ('smoking_room','an Echo casket',47.6,-42.4,12,"under the naturalists' table"),
 ('kitchens','a box of cartridges',-15.4,-32.6,12,"in the housekeeper's cupboard"),
 ('tower_suite','an Echo casket',-24.6,-31.8,17,"in Captain Orne's sea chest"),
 ('museum','an Echo casket',-44.6,-84.6,-1.8,"in the guard's bunk, forward"),
 ('sea_cave','a box of cartridges',-13.4,-33,0,'by the iron door'),
 ('sands',"the page The Coastguard's Log",-3.6,-85,0,'where it lies today, 7 m before the gate'),
]
THINGS = [
 ('porch','omnibus_station',5,-5.4,0,"the hotel's omnibus, shafts down"),
 ('undercroft','trunk_steamer_a',-10,-20,0,'a wall of trunks: three stacks of these and crates; the season left without them'),
 ('undercroft','luggage_cart',3.4,-15,0,''),
 ('lift_shaft','lift_cage',2,-27,0,'the car'),
 ('lobby','reception_desk',8.6,-36,12,'against the east wall'),
 ('lobby','palm_jardiniere',-6.4,-44,12,'one of six'),
 ('ballroom','piano_grand',35.2,-36,12.7,''),
 ('ballroom','ballroom_chandelier',25.5,-38.3,12,'over the middle, from the vault'),
 ('veranda','rocking_chair_veranda',-6,-48.4,12,'nineteen in a row, all turned to the sea'),
 ('smoking_room','cast_six_toed',44.4,-38.3,12,"on the long table"),
 ('kitchens','range_iron_a',-25.4,-34,12,'three side by side'),
 ('tower','telescope_brass',-35.4,-40.8,27,''),
 ('cove','ticket_booth',-33.2,-63.3,1.2,"at the wharf's foot"),
 ('museum','cradle_monster',-44.6,-73,-1.8,'fifteen metres of it, along the keel'),
 ('sands','bathing_hut',14,-60,0,'seven in a row under the cliff, and one on its wheels at the tide mark'),
 ('sands','lifeguard_station',6,-80,0,''),
 ('sands','rope_great',0,-86,0,"from the station to the gate, and under it"),
]
if __name__ == '__main__':
    report(P, targets=('sands','cove','veranda'))
    for nm,a,b in [('0',-2,6.5),('12',11.5,13),('17',16.5,18),('27',26,28)]:
        print('---',nm); print(P.draw(a,b,2)[0])
    print(P.section(['porch','undercroft','lift_shaft','lobby','veranda','cliff_steps','sands'],'z',1.5,1.5))

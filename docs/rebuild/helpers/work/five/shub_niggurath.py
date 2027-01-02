from plan import *
SOLID = 'solid'
W = (0, 44)                                     # the well's middle
def pol(b, r, at=W): t = math.radians(b); return (round(at[0] + r * math.sin(t), 2), round(at[1] - r * math.cos(t), 2))   # bearing 0 = north (the wood), 90 = east, 180 = south (the gate)
def sector(r0, r1, b0, b1, at=W, n=10):
    o = [pol(b0 + (b1 - b0) * i / n, r1, at) for i in range(n + 1)]
    return o + [pol(b1 - (b1 - b0) * i / n, r0, at) for i in range(n + 1)]
HT = (15.2, 61.6)                              # the hollow tree
ch = [
 Ch('verge', 'court', (0, 0, 13), ('poly', [(-4,.5),(4,.5),(7,6),(5.2,12),(3,16),(6.6,21),(7,26.4),(-7,26.4),(-6.4,21.6),(-1.4,16.4),(-1,11),(-5.6,7)]), 9, ('sky',)),
 Ch('swamp', 'court', (21, -1.2, 13), ('cave', [(9.4,7),(14,2.4),(23,1.6),(31,6),(34,14),(30,21.6),(21,24),(13,21),(9,14)]), 9, ('sky',), decks=[
   named(floor([(9.4,7),(14,2.4),(18,2.2),(16.4,8),(15,13),(13.6,20.6),(13,21),(9,14)], 0, SOLID), 'the firm side'), named(flight((15.6,9.6),(18.6,9.6), 0, -1.2, 3, True), 'the slope into the wet'), named(floor([(24,8.4),(28.4,8),(29.4,13),(25,14.6)], -.4, SOLID), 'the hummock')]),
 Ch('well', 'court', (0, -30, 44), ('round', 16), 36, ('sky',), decks=[
   named(floor(sector(10.6, 16, -34, 30), 0), 'the brink, a part of a ring, r 10.6 to 16, bearings -34° to 30° (0 = north, clockwise)'),
   named(spiral(W, 12.8, 16, 0, -8, 30, 60), 'the first onyx steps: seven, nine, seven, nine'),
   named(floor(sector(10.6, 16, 90, 118), -8), 'the landing before the cave, r 10.6 to 16, bearings 90° to 118°'),
   named(floor(sector(10.8, 16, -12, 24), -16), 'the landing under the brink, r 10.8 to 16, bearings -12° to 24°'),
   named(spiral(W, 12.8, 16, -16, -24, -12, -60), 'the second onyx steps: seven, nine, seven, nine'),
   named(floor(sector(10.6, 16, 260, 288), -24), 'the landing where the steps end, r 10.6 to 16, bearings 260° to 288°'),
   named(floor([pol(b, 6.2) for b in range(0, 360, 20)], -29.1, SOLID), 'the round terrace, r 6.2'), named(floor([pol(b, 3.6) for b in range(0, 360, 20)], -28.2, SOLID), 'the altar\'s step, r 3.6'),
   flight((0, 34.6), (0, 37.9), -30, -29.1, 5, True), flight((0,38.6),(0,40.5), -29.1, -28.2, 4), flight((0,49.4),(0,47.5), -29.1, -28.2, 4), flight((0,53.4),(0,50.1), -30, -29.1, 5, True) ]),
 Ch('cave_mouth', 'cave', (22, -8, 44), ('cave', [(17.9,41),(24,40.2),(28,43),(28.4,48),(24,51),(18.8,50.4),(17.2,47)]), 4.4, ('cave', 1)),
 Ch('warren', 'cave', (18, -16, 28), ('cave', [(18.8,38.6),(24.6,38.8),(27.4,34),(28.4,27),(25,20.6),(17,17.6),(9,18.4),(3,20.6),(1.6,26),(8,27.6),(13.6,30.6),(17.4,35)]), 10.5, ('cave', 1.5), decks=[
   named(floor([(18.8,38.6),(24.6,38.8),(26,36.4),(18.3,36.4)], -8, SOLID), 'the upper gallery'), named(flight((22.8,36.4),(24.4,27.2), -8, -12, 3.4, True), 'the first root'),
   named(floor([(22,27.2),(28.3,27.2),(25,20.6),(19,18.4),(19,23.6)], -12, SOLID), 'the turn'), named(flight((19,21),(9.9,21), -12, -16, 3.4, True), 'the second root')]),
 Ch('brood', 'cave', (-28, -30, 47), ('oval', 18, 22), 10, ('cave', 2), decks=[
   named(floor([(-19.1,46),(-20,42),(-22.8,38),(-26,36.4),(-26,41),(-22.4,43.4)], -24, SOLID), 'the lip'), named(flight((-24.4,40.4),(-33.4,46), -24, -30, 2.8, False, 'open'), 'a root as broad as a cart, slanting down through the room')]),
 Ch('temple', 'hall', (24.6, -30, 44), ('rect', 13, 11), 4.6, ('slabs',), turn=90, decks=[named(floor(rect(26.6,38.6,30.1,49.4), -29.2, SOLID), "the shrine's step"), flight((25,44),(26.6,44), -30, -29.2, 5)]),
 Ch('pit', 'cave', (0, -42, 74), ('cave', [(-9.6,62),(-1,61.6),(6.6,64),(8.6,72),(9,81),(4,87),(-5,87.6),(-10.6,83),(-11.4,72)]), 15, ('cave', 2), decks=[
   named(floor([(-9.6,62),(-1,61.6),(4,62.7),(3.4,65.6),(-10.2,65.6)], -30, SOLID), 'the ledge'), named(flight((-8.4,65.6),(-8.4,82), -30, -42, 3), 'the last of the six thousand steps')]),
 Ch('hollow_tree', 'shaft', (HT[0], -30, HT[1]), ('round', 5.4), 35.5, ('sky',), decks=[
   named(floor([pol(b, r, HT) for b, r in [(290,1),(290,5.4),(305,5.4),(320,5.4),(340,5.4),(350,5.4),(350,1)]], -30), 'the foot, r 1 to 5.4, bearings 290° to 350°'), named(spiral(HT, 3, 5.4, -30, 0, -10, 560), 'the way up inside the wood: risers grown, not cut') , named(floor([pol(b, 5.4, HT) for b in range(190, 256, 10)] + [pol(255, 2.2, HT), pol(190, 2.2, HT)], 0), 'the knot, r 2.2 to 5.4, bearings 190° to 255°')]),
 Ch('brink_walk', 'court', (-19, 0, 44), ('poly', [(-9,24),(-12.4,22),(-19,27),(-24.4,36),(-25,47),(-21,57),(-16.6,63.4),(-11,60.4),(-15,55.6),(-17.6,48),(-17.8,40),(-14,32.6)]), 6, ('sky',)),
 Ch('porch', 'court', (0, 0, 75), ('poly', [(-8.6,61.6),(8.4,61.6),(9.6,67),(14.6,68.2),(17,75),(14,89.2),(-14,89.2),(-17,76),(-13.4,66)]), 9, ('sky',)),
]
ways = [
 Way('verge', None, (0,0), 0, 6, 5, 'broken', note='the wood\'s last open side'),
 Way('verge', 'swamp', (8,9.4), 0, 3, 3, 'broken'),
 Way('verge', 'well', (0,27.4), 0, 9, 5.6, 'broken', note='the wood stops; the brink'),
 Way('well', 'cave_mouth', pol(100, 16.8), -8, 2.6, 3.2, 'broken', leaf="the round stone, rolled aside"),
 Way('cave_mouth', 'warren', (21.6,39.5), -8, 2.2, 2.8, 'broken'),
 Way('warren', 'well', (4.4,27.5), -16, 2.6, 3.2, 'broken'),
 Way('well', 'brood', (-17.6,40.6), -24, 2.8, 3.2, 'broken'),
 Way('brood', 'well', (-17.8,50), -30, 3.2, 3.4, 'broken'),
 Way('well', 'temple', (17,44), -30, 3.4, 3.8, 'trapezoid', leaf='two copper leaves, one standing open'),
 Way('well', 'pit', (0,60.8), -30, 3, 3.4, 'trapezoid'),
 Way('well', 'hollow_tree', (11.2,56.4), -30, 2.2, 3, 'broken', note='between two roots'),
 Way('hollow_tree', 'well', pol(305, 6.4, HT), -14.6, 2.6, 2.6, 'broken', 'window', note='a knot-hole over the floor of the well'),
 Way('hollow_tree', 'porch', (13.2,67.4), 0, 2.2, 3, 'broken'),
 Way('porch', 'well', (0,60.8), 0, 13, 5, 'broken', 'window', note='the well\'s south rim: a parapet of roots, breast high'),
 Way('porch', 'brink_walk', (-13.4,63.7), 0, 2.4, 3.4, 'broken'),
 Way('brink_walk', 'verge', (-8.3,23.4), 0, 2.4, 3.4, 'broken', 'shortcut', 'a mat of living withes, cut from the brink walk\'s side', side='brink_walk'),
 Way('porch', None, (0,90), 0, 9, 8, note="the arena's own gate, between the two great trees"),
]
P = Plan('shub_niggurath', ch, ways, limits=(-120,-1,140,90))
FOES = [
 ('swamp','being_from_beyond',27.4,11.6,-.4,"drifts above the hummock, half seen, and is solid only when one stands in the wet"),
 ('cave_mouth','mi_go',24.6,45.6,-8,"stands with its back to the comer and its head to the way in, listening to the phonograph, and buzzes one word after it"),
 ('warren','rat_swarm',22.4,23.4,-12,"in the turn, out of the roots; leaves over the edge of the second root when it is broken"),
 ('warren','rat_swarm',6.4,22.6,-16,"at the lower mouth, on what the wood has dropped there"),
 ('brood','thousand_young',-31,53,-30,"small for its kind, among the pods, tending; it is not seen to be one of the trees' feet until it turns"),
 ('well','cthulhu_cultist',-1.8,41.6,-28.2,"the Hooded One at the altar, who bleats one word, twice, when he sees the comer"),
 ('well','thousand_young',-7,56,-30,"kneeling as a stump kneels, at the terrace's south; it gets up at the cry"),
 ('well','thousand_young',9.6,36,-30,"the second, slower, by the temple's door"),
 ('temple','mi_go',28.4,41,-29.2,"copying the shrine's copper with one claw; it takes no notice until the copper is touched"),
 ('pit','shoggoth',1,78,-42,"fills the south half of the pit and is quiet; the lantern wakes it, not the foot"),
]
FINDS = [
 ('swamp','an Echo casket',26.6,12.6,-.4,'on the hummock, in a dead goat\'s ribs'),
 ('warren','a box of cartridges',24.4,23.4,-12,"in a pack: Akeley's people, or the State College's"),
 ('temple','an Echo casket',28.8,46.8,-29.2,"before the shrine"),
 ('pit','the hoard: Echoes, two upgrade stones',4.6,83.4,-42,'behind it'),
 ('brood','a box of cartridges',-24,54,-30,'in a hunter\'s bag, grown over'),
]
THINGS = [
 ('verge','trunk_forked',5.6,20,0,'the first of the trees that fork like horns; its fellow across the path'),
 ('swamp','bones_ribcage_a',26.4,12,-.4,''),
 ('well','phonograph_stump',*pol(112,13.8),-8,"on its stump, running down and never stopping"),
 ('well','altar_goat',0,44,-28.2,'the black altar'),
 ('cave_mouth','stone_round',24,49,-8,"the round stone that closed the cave, rolled off its groove"),
 ('warren','root_arch_low',21,33.4,-16,''),
 ('brood','pod_cluster',-34,50.6,-30,'and five more, hung and standing'),
 ('brood','pod_open',-26,55.6,-30,''),
 ('temple','shrine_mother',29,44,-29.2,'against the east wall'),
 ('pit','column_onyx_a',-4,68.4,-42,'one of four, broken, that held a roof'),
 ('porch','trunk_forked',-12.6,73,0,''),
]
if __name__ == '__main__':
    report(P, targets=('porch','brood','well'))
    for nm,a,b in [('0',-1.5,1),('-8..-12',-12.5,-7),('-16',-17,-15),('-24',-25,-23),('-30',-31,-27.5),('-42',-43,-41)]:
        print('---',nm); print(P.draw(a,b,1.5)[0])
    print(P.section(['verge','well','hollow_tree','porch','pit'],'z',1.5,1.5))

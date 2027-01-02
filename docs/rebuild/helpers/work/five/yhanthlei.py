from plan import *
SOLID = 'solid'
def circ(x, z, r, n=20): return [(round(x + r * math.sin(2*math.pi*i/n), 2), round(z - r * math.cos(2*math.pi*i/n), 2)) for i in range(n)]
ch = [
 Ch('mouth', 'cave', (-6.4, 0, 0), ('cave', [(-.5,-4),(-.5,4),(-4,6.4),(-9,5.6),(-12,3.4),(-12,-3.6),(-8,-6),(-3.6,-6)]), 4.6, ('cave', 1.4)),
 Ch('sink', 'stair', (-24.2, -12, 0), ('rect', 9, 22), 17, ('corbel',), turn=90, decks=[
   named(floor(rect(-15.6,-4.5,-13.2,4.5), 0, SOLID), 'the head'), named(flight((-15.6,0),(-31.6,0), 0, -12, 8.6), 'the drowned stair, sixty steps')]),
 Ch('drowned', 'hall', (-49.4, -12, 0), ('rect', 20, 26), 10, ('slabs',), turn=90),
 Ch('cells', 'passage', (-42, -12, 20), ('rect', 5, 17.6), 3.8, ('barrel',)),
 Ch('pits', 'cave', (-50, -16, -21.4), ('cave', [(-39,-11.2),(-61,-11.4),(-62.4,-20),(-60,-30),(-52,-32),(-42,-31),(-37.6,-24),(-37,-16)]), 7, ('cave', 1.5), decks=[
   named(floor(rect(-57,-14,-43,-11.3), -12, SOLID), 'the sill'), named(flight((-50,-14),(-50,-19.6), -12, -16, 4.6), 'broken steps')], pits=[pit(circ(-56.6,-21.4,3.6), 'a drowned shaft'), pit(circ(-43.4,-23,3.4), 'a drowned shaft')]),
 Ch('nursery', 'hall', (-50, -20, -46), ('round', 12.4), 9, ('dome', 6), decks=[
   named(floor(rect(-54,-36.4,-46,-34), -16, SOLID), 'the sill'), named(flight((-50,-36.4),(-50,-41.8), -16, -20, 6), 'steps into the pools\' hall')]),
 Ch('reliquary', 'cave', (-31.4, -20, -46), ('round', 4.6), 5, ('dome', 1.4)),
 Ch('ossuary', 'passage', (-76.4, -26, -47), ('rect', 5, 25.6), 11, ('corbel',), turn=90, decks=[
   named(floor(rect(-67,-49.5,-63.6,-44.5), -20, SOLID), 'the head'), named(flight((-67,-47),(-75,-47), -20, -26, 5), 'the steps of the dead')]),
 Ch('cells_deep', 'hall', (-100, -30, -53), ('poly', [(-90.6,-44),(-90.6,-52),(-94,-61),(-104,-63),(-110.6,-58),(-111.4,-44)]), 9, ('slabs',), decks=[
   named(floor([(-90.6,-44),(-90.6,-52),(-93.4,-52),(-93.4,-44)], -26, SOLID), 'the threshold'), named(flight((-93.4,-47.4),(-98.8,-47.4), -26, -30, 4), 'steps')]),
 Ch('gardens', 'cave', (-126, -34, -29), ('cave', [(-113.4,-44),(-113.4,-17),(-124,-15.4),(-138,-16.4),(-143,-26),(-140,-40),(-128,-47),(-118,-47)]), 15, ('cave', 3), decks=[
   named(floor([(-113.4,-44),(-113.4,-37),(-131,-35.4),(-141,-34),(-140,-40),(-128,-47),(-118,-47)], -30, SOLID), 'the upper terrace'), named(floor([(-126,-35.8),(-131,-35.4),(-141,-34),(-143,-26),(-126,-26)], -32, SOLID), 'the middle terrace'),
   flight((-134,-35.6),(-134,-32.4), -30, -32, 5), named(flight((-126,-29),(-122.6,-29), -32, -34, 5), 'to the lower garden')]),
 Ch('palace', 'hall', (-128, -34, 4), ('poly', [(-113.4,-12.6),(-113.4,20),(-121,23.6),(-134,23.6),(-142.6,16),(-142.6,-8),(-134,-13.8),(-120,-13.8)]), 17, ('dome', 4), decks=[
   named(floor([(-128,-13.8),(-134,-13.8),(-142.6,-8),(-142.6,16),(-134,23.6),(-128,23.6)], -30.5, SOLID), 'the second terrace'), named(flight((-122,4),(-128,4), -34, -30.5, 9), 'the great steps'),
   named(floor([(-136.4,-12.2),(-142.6,-8),(-142.6,16),(-136.4,21.4)], -26.5, SOLID), 'the third terrace, hers'), flight((-129.4,12),(-136.4,12), -30.5, -26.5, 5), flight((-129.4,-4),(-136.4,-4), -30.5, -26.5, 5)]),
 Ch('bower', 'hall', (-150, -26.5, 4), ('oval', 12, 9), 5, ('dome', 2)),
 Ch('span', 'cave', (-88, -84, -3), ('cave', [(-63.6,-34),(-63.6,22),(-68,31),(-82,35),(-98,33),(-109,26),(-112.4,14),(-112.4,-36),(-104,-41),(-90,-40.6),(-76,-41),(-67,-39)]), 74, ('cave', 4), decks=[
   named(floor([(-112.4,1.5),(-112.4,6.5),(-95,3.9),(-95,-1.1)], -34), 'the high bridge, west half'), named(floor([(-95,2.6),(-95,.2),(-86.6,-1.6),(-86.6,.8)], -34), 'a fallen column, laid across the gap'), named(floor([(-86.6,2.2),(-86.6,-2.8),(-63.6,-6.4),(-63.6,-1.4)], -34), 'the high bridge, east half'),
   named(floor(rect(-70.6,-9,-63.6,20.5), -60), 'the lower quay'), named(floor(rect(-112.4,-4.5,-70.6,4.5), -60), 'the long causeway')], pits=[pit([(-63.6,-34),(-63.6,22),(-68,31),(-82,35),(-98,33),(-109,26),(-112.4,14),(-112.4,-36),(-104,-41),(-90,-40.6),(-76,-41),(-67,-39)], 'the gulf')]),
 Ch('breach', 'cave', (-51, -48, -11), ('cave', [(-61.8,-31),(-61.8,7.4),(-52,9.6),(-42,8),(-39.8,2),(-39.8,-24),(-46,-32.6),(-56,-33)]), 19, ('cave', 2), decks=[
   named(floor([(-61.8,-9),(-61.8,3),(-55,3.6),(-55,-9)], -34, SOLID), "the bridge's landing"), named(flight((-55,-2),(-45.8,-2), -34, -40.8, 4.4), 'a street of steps, aslant'), named(floor([(-45.8,-5),(-45.8,8.6),(-42,8),(-39.8,2),(-39.8,-5)], -40.8, SOLID), 'a roof that is a floor now'), named(flight((-42.6,-5),(-42.6,-14.6), -40.8, -48, 4.4), 'a fallen front, walked down')],
   pits=[pit(circ(-54.6,-23.6,3.4), 'the hole the shell made')]),
 Ch('goldsmiths', 'hall', (-33, -40.8, 1), ('rect', 10, 11.4), 4.6, ('barrel', .8)),
 Ch('oubliette', 'shaft', (-49, -56, -42.6), ('round', 7), 11.5, ('corbel',), decks=[named(ring(2.6, -48, gap=[Polygon([(-47.8,-41.4),(-50.2,-41.4),(-50.2,-50),(-47.8,-50)])]), 'the wardens\' ledge'), named(ladder((-49,-47.4), -56, -48), 'staples in the wall')]),
 Ch('undertow', 'passage', (-55.6, -60, -20), ('cave', [(-58.6,-34),(-52.4,-34.4),(-52,-24),(-53.4,-12),(-52.6,-3),(-59,-2.6),(-59.6,-14),(-58,-24)]), 8.4, ('cave', .6), decks=[
   named(floor([(-58.6,-34),(-52.4,-34.4),(-52.2,-31.4),(-58.4,-31.4)], -56, SOLID), 'the lip'), named(flight((-55.4,-31.4),(-55.4,-25.8), -56, -60, 5), 'worn steps')]),
 Ch('sluice', 'shaft', (-57.6, -60, 16.4), ('rect', 8, 8), 51.6, ('flat',), decks=[lift((-57.6,16.4), 2.8, [-60, -12]), named(floor(rect(-61.6,12.4,-53.6,13.5), -12), 'a sill')]),
 Ch('causeway', 'hall', (-120, -60, 0), ('rect', 30, 13), 15, ('slabs',), turn=90),
 Ch('temple', 'hall', (-157.9, -60, 0), ('rect', 58, 60, 9), 20, ('dome', 4), turn=90, pits=[pit([(-176,-28.4),(-182,-27.2),(-182,27.2),(-176,28.4)], 'the channel')]),
]
ways = [
 Way('mouth', None, (0,0), 0, 5, 4, 'broken', note='a cave near the top of the reef'),
 Way('mouth', 'sink', (-12.6,0), 0, 5, 4, 'broken'),
 Way('sink', 'drowned', (-35.8,0), -12, 5, 6, 'trapezoid'),
 Way('drowned', 'span', (-63,0), -12, 12, 6, 'trapezoid', 'balcony', note='the hall has lost its end wall: a sill, and the gulf'),
 Way('drowned', 'cells', (-42,10.6), -12, 2.2, 2.8, 'trapezoid'),
 Way('drowned', 'pits', (-50,-10.6), -12, 3.6, 4, 'trapezoid'),
 Way('pits', 'nursery', (-50,-32.8), -16, 3.4, 3.6, 'round'),
 Way('nursery', 'reliquary', (-36.8,-46), -20, 1.4, 2.4, 'round', leaf='a slab like the others', note='HIDDEN: only who has the insight sees the joint'),
 Way('nursery', 'ossuary', (-63,-47), -20, 2.6, 3.4, 'trapezoid'),
 Way('ossuary', 'span', (-80,-42.6), -24.6, 7, 3.6, 'trapezoid', 'window', note='a long opening in the wall of the dead'),
 Way('ossuary', 'cells_deep', (-89.9,-47), -26, 2.4, 3.2, 'trapezoid'),
 Way('cells_deep', 'gardens', (-112.4,-45), -30, 3, 4, 'broken'),
 Way('gardens', 'span', (-112.9,-27), -34, 16, 7, 'broken', 'balcony', note='a low wall of coral over the gulf'),
 Way('gardens', 'palace', (-120,-14.7), -34, 4, 5.4, 'round'),
 Way('palace', 'span', (-112.9,4), -34, 5, 6, 'round', note='the palace gate, on the high bridge'),
 Way('palace', 'span', (-112.9,-6), -30.4, 6, 5, 'round', 'window'), Way('palace', 'span', (-112.9,14), -30.4, 6, 5, 'round', 'window'),
 Way('palace', 'bower', (-143.3,4), -26.5, 2, 3.4, 'round'),
 Way('span', 'breach', (-62.7,-3.8), -34, 4.4, 5, 'broken'),
 Way('breach', 'goldsmiths', (-38.9,1), -40.8, 1.8, 2.6, 'trapezoid'),
 Way('breach', 'span', (-62.7,-21), -47, 9, 7, 'broken', 'balcony', note='torn open'),
 Way('breach', 'oubliette', (-49.6,-34.2), -48, 2, 2.8, 'trapezoid'),
 Way('oubliette', 'undertow', (-54.4,-36.2), -56, 2, 2.6, 'round'),
 Way('undertow', 'span', (-61.4,-5.4), -60, 3.4, 4, 'broken'),
 Way('sluice', 'span', (-62.6,16.4), -60, 5, 5, 'trapezoid'),
 Way('sluice', 'drowned', (-57.6,11.2), -12, 4, 3.4, 'trapezoid', 'shortcut', "a bronze grating, let down from the stage's side", side='sluice'),
 Way('sluice', 'span', (-62.6,16.4), -44, 4, 30, 'trapezoid', 'window', note='the shaft is open to the gulf from -44 to -14'),
 Way('span', 'causeway', (-113,0), -60, 10, 12, 'trapezoid'),
 Way('causeway', 'temple', (-127.2,0), -60, 5, 7, 'trapezoid', note="the one way in; the mist's place"),
]
P = Plan('yhanthlei', ch, ways, limits=(-285,-195,1,210))
FOES = [
 ('sink','deep_one',-33.4,-2.6,-12,"at the stair's foot, turning over what the last tide brought; it looks up the stair before it comes"),
 ('cells','innsmouth_hybrid',-42,26,-12,"in the last cell, whose door is open; it was put there, and has stayed"),
 ('pits','deep_one',-50,-27.6,-16,"comes up out of the right-hand shaft when the middle is reached"),
 ('nursery','dagon_priest',-55,-50,-20,"in his tall tiara, going from pool to pool with a ladle, counting"),
 ('nursery','deep_one',-43,-43,-20,"the nurse, squatting; the pools behind her are the ones she will not leave"),
 ('ossuary','innsmouth_hybrid',-84,-47.6,-26,"laying a new one in his niche, with care"),
 ('cells_deep','innsmouth_hybrid',-102.8,-51,-30,"in the second lane, ear to the wall, listening along it as one goes by on the other side"),
 ('cells_deep','deep_one',-107,-59.4,-30,"the one it is listening to"),
 ('gardens','deep_one',-131,-29.6,-32,"tending the pale coral with its hands"),
 ('gardens','deep_one',-119,-23,-34,"at the wall over the gulf, looking up at the hall one came from"),
 ('palace','deep_one',-125.6,-9.4,-34,"a guard with a barbed spear, left of the steps"),
 ('palace','deep_one',-125.6,17,-34,"the other, right of them"),
 ('palace','dagon_priest',-138.8,8.4,-26.5,"before the empty throne; he does not come down until both are dead"),
 ('span','deep_one',-104,2.6,-34,"on the bridge's west half, coming the other way"),
 ('span','deep_one',-75,-3,-34,"at the bridge's farther end, waiting past the fallen column"),
 ('breach','innsmouth_hybrid',-51.6,-28.6,-48,"dragging a slab off somebody; it has been at it since February"),
 ('breach','deep_one',-46.4,-22,-48,"hurt, one-armed, in the ruin's corner; it fights sitting until it must get up"),
 ('goldsmiths','innsmouth_hybrid',-31,-1.4,-40.8,"at the bench, hammering a rim, without a light"),
 ('oubliette','deep_one',-46.6,-40,-56,"on the floor among the bones, not a prisoner but the keeper"),
 ('oubliette','innsmouth_hybrid',-51.8,-44.6,-56,"the prisoner; he comes on too, because it is what is asked of him"),
]
FINDS = [
 ('mouth','an Echo casket',-9.8,-4.4,0,"among the glass beads"),
 ('cells','the cutlass',-40.6,27.4,-12,"in the last cell, in a dead sailor's lap, as now"),
 ('nursery','a box of cartridges',-58.6,-41,-20,"in a drowned sea-bag"),
 ('reliquary','the hoard and the book Obed Marsh\'s Log',-29,-46,-20,'on the lead-lined chest'),
 ('gardens','an Echo casket',-139.4,-28,-32,"behind the oldest coral"),
 ('bower','an Echo casket',-154,4,-26.5,"by the couch"),
 ('goldsmiths','two upgrade stones',-29.4,4.6,-40.8,"in the crucible chest"),
 ('breach','a box of cartridges',-59.6,-28,-48,"a sealed Navy tin"),
 ('sluice','an Echo casket',-55,19,-60,"offered"),
]
THINGS = [
 ('mouth','offering_beads',-8.6,3.4,0,"what Obed dropped, and what comes back"),
 ('drowned','column_yhan',-57,-5.6,-12,"two rows of four, 6.4 m apart, along the hall"),
 ('drowned','relief_panel_a',-49.4,9.4,-12,'and three more on the long walls'),
 ('pits','offering_trinkets_net',-41,-28,-16,''),
 ('nursery','spawn_pool_rim',-50,-51,-20,'nine pools: one in the middle, eight about it'),
 ('nursery','spawn_cluster',-56,-44,-20,'in each pool; one hung from the dome'),
 ('reliquary','lead_thingumajig',-29.6,-47.4,-20,"Walakea's"),
 ('ossuary','niche_changed',-80,-49,-26,'the long walls are made of these, three high'),
 ('gardens','coral_leprous',-134,-28.4,-32,'eleven in all, in beds'),
 ('gardens','coral_brachiate',-121,-41,-30,'nine in all'),
 ('palace','throne_eighty',-140.6,4,-26.5,"hers"),
 ('palace','statue_deep_guard',-122.6,-2,-34,'at the foot of the great steps, and its fellow at z 10'),
 ('bower','couch_shell',-152.6,2.4,-26.5,''),
 ('bower','chest_sea_marsh',-148,7,-26.5,"with a comb and a daguerreotype case in it, blank"),
 ('span','statue_deep_guard',-68.8,18.6,-60,'on the lower quay, before the stage'),
 ('breach','torpedo_spent',-57,-27,-48,''),
 ('goldsmiths','bench_goldsmith',-33,-2.6,-40.8,'three in a row'),
 ('undertow','weed_hanging',-53.6,-18,-60,'both walls: it streams the way the water goes'),
 ('sluice','stage_grating',-57.6,16.4,-60,'the stage'),
 ('causeway','column_yhan',-120,-8,-60,'two rows of three, a third larger'),
 ('temple','column_yhan',-147,-25.8,-60,'two rows of six along the long walls, z -25.8 and 25.8, x -130 to -172, scaled to 14 m'),
 ('temple','monolith_dagon',-185.4,0,-60,"across the channel, at the far end"),
]
if __name__ == '__main__':
    report(P, targets=('causeway','temple','span','drowned'))
    for nm,a,b in [('0 -12',-13,1),('-16 -20',-20.5,-14),('-26 -34',-34.5,-24),('-41 -48',-49,-40),('-56 -60',-61,-55)]:
        print('---',nm); print(P.draw(a,b,2.5)[0])
    print(P.section(['mouth','sink','drowned','span','palace','bower','breach','goldsmiths','undertow','causeway','temple'],'x',2,2))

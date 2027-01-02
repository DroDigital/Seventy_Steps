from kit import *
from alch import arc
K = (27, -80)
def R(x0, x1, z0, z1): return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
C = [
 Ch('gorge', 'cave', (0, -24, 0), None, 38, sky=True, world=[(-9, 0), (9, 0), (10, -9), (30, -12), (61, -17), (71, -40), (72.4, -54), (66, -58.8), (50.6, -58.8), (47, -51.4), (10, -51.6), (-22, -51.4), (-53, -48), (-53, -14), (-28, -11), (-10, -9)],
    pits=[dict(world=[(-53, -14), (-28, -11), (-10, -12), (10, -12), (30, -12), (61, -17), (71, -40), (72.4, -54), (66, -58.8), (50.6, -58.8), (47, -51.4), (10, -51.6), (-22, -51.4), (-53, -48)])],
    decks=[wfloor([(-9, 0), (9, 0), (10, -9), (10, -12), (-10, -12), (-10, -9)], 0, n='the road\'s end, rock to the bottom'), wfloor(R(-2.3, 2.3, -51.7, -12), 0, n='the causeway on its four piers, the last bay of timber')], foes=['1 `winged_hybrid`, on the parapet of the third pier']),
 Ch('gatehouse', 'passage', (0, 0, -58.4), ('rect', 9, 10.6), 4.6, 1.8, roof='pointed barrel vault'),
 Ch('guard_stair', 'stair', (-8.7, -8, -57), ('round', 2.8), 11, 1, roof='small dome', decks=[spiral((-8.7, -57), .35, 2.7, 0, -8, 0, 900)]),
 Ch('barracks', 'hall', (-24, -8, -59.8), ('rect', 21, 11), 3, 2.4, roof='barrel vault', foes=['2 `reanimated_corpse`, on the plank beds with their boots on']),
 Ch('refectory', 'hall', (-44.4, -8, -66), ('rect', 14.6, 20, 2.4), 4.4, 2, roof='groined on two octagon pillars', foes=['2 `reanimated_corpse`, one at the table, one in the hearth\'s mouth turning a bare spit']),
 Ch('cellar_stair', 'stair', (0, -16, 0), None, 10.6, roof='sloping barrel', world=R(-36, -23.2, -72.6, -70.2), decks=[flight((-35, -71.4), (-24.4, -71.4), -8, -16, 2.2)]),
 Ch('cellar', 'hall', (0, -16, 0), None, 4, 2, roof='three barrel vaults side by side', world=[(-22, -88), (-9, -88), (-9, -73), (14.6, -73), (14.6, -69), (-22, -69)], foes=['1 `ghoul`, in the stove-in cask']),
 Ch('keep', 'shaft', (K[0], -44, K[1]), ('round', 8.5), 64, 5, roof='open timber cone, half its shingles gone', decks=[ring(2.3, -16, n='a ledge of rock and plank'), ring(2, 0, n='a stone gallery'), ring(2, 8, n='an oak gallery'), ring(2, 15, n='an oak gallery'), spiral(K, 6.3, 8.4, -16, -30, 180, 200, n='timber, bracketed from the rock'), wfloor(arc(K, 8.4, 20, 80) + arc(K, 5.4, 80, 20), -30, n='a stage of planks'), spiral(K, 6.3, 8.4, -30, -44, 80, 200), lift(K, ('round', 1.9), (-44, -16, 0, 8, 15), look='treadwheel', n='an iron-bound cage on a cable, worked by the wheel under the roof; a drawbridge of planks swings out to it on each gallery')],
    foes=['1 `ghoul`, on the stage half way', '1 `ghoul`, at the bottom, by the spoil']),
 Ch('legions', 'hall', (5, -44, -97), ('rect', 21, 46), 3.6, 1.4, roof='low vaults on seventy short piers', foes=['3 `reanimated_corpse`, in the ranks: three that turn their heads']),
 Ch('sphinxes', 'hall', (27, -44, -99), ('oval', 13, 16), 5, 2, roof='rock, dressed to a rough dome'),
 Ch('library', 'hall', (43.6, 15, -80), ('rect', 12, 28), 4.4, 5, roof='open collar-beam truss'),
 Ch('newel', 'stair', (43.6, 0, -61.4), ('round', 2.5), 20, 2.4, roof='star vault', decks=[spiral((43.6, -61.4), .35, 2.4, 0, 8, 270, 990), spiral((43.6, -61.4), .35, 2.4, 8, 15, 180, 810)]),
 Ch('guest_room', 'hall', (26.6, 8, -62), ('rect', 15, 14.6), 3.6, roof='painted beams'),
 Ch('gallery', 'passage', (0, 9.5, 0), None, 2.8, 1.2, roof='open rafters', world=[(47.4, -62.8), (73, -62.8), (73, -60), (47.4, -60)]),
 Ch('neboisa', 'shaft', (79, 1, -61.4), ('ngon', 8, 5), 18.4, 6, roof='steep timber spire', decks=[floor((79, -61.4), ('ngon', 8, 5), 9.5), floor((79, -61.4), ('ngon', 8, 5), 15), ladder((81.6, -61.4), 1, 9.5, 'wood'), ladder((79, -58.6), 9.5, 15, 'wood')], foes=['1 `winged_hybrid`, among the rafters']),
 Ch('hall', 'hall', (43.6, 0, -80), ('rect', 12, 27), 7.6, 3.6, roof='pointed ribbed vault in two aisles', foes=['2 `reanimated_corpse`, behind the Baron\'s chair and at the door']),
 Ch('ward', 'court', (0, 0, 0), None, 10, sky=True, world=[(-17, -66), (15.6, -66), (15.6, -90.6), (36, -90.6), (36, -95.2), (52, -95.2), (52, -106), (-17, -106)]),
]
Y = [
 Way('gorge', None, at=(0, 0), y=0, wide=5, high=5, head='flat', note='the road\'s end, between hedges the height of a house'),
 Way('gorge', 'gatehouse', at=(0, -52.4), y=0, wide=4, high=4.4, head='pointed', leaf='a portcullis, up, its counterweight cut through', note='off the timber bay'),
 Way('gatehouse', 'guard_stair', at=(-5.2, -57), y=0, wide=1.3, high=2.3, head='pointed', note='the left-hand door'),
 Way('guard_stair', 'barracks', at=(-12.6, -57.4), y=-8, wide=1.4, high=2.4, head='pointed', note='coats, seen from behind'),
 Way('barracks', 'refectory', at=(-35.8, -61), y=-8, wide=2.2, high=2.8, head='segment', note='red light, and the smell of a kitchen'),
 Way('refectory', 'cellar_stair', at=(-36.5, -71.4), y=-8, wide=1.8, high=2.6, head='round', note='beside the kitchen hearth'),
 Way('cellar_stair', 'cellar', at=(-22.6, -71.4), y=-16, wide=2.2, high=3, head='round', note='the cask-slide runs through it on to the cellar floor'),
 Way('cellar', 'keep', at=(16.6, -76), y=-16, wide=3, high=3.6, head='broken', note='the cellar\'s end wall, knocked out'),
 Way('keep', 'legions', at=(17.6, -82), y=-44, wide=2.6, high=2.8, head='trapezoid', note='timbered'),
 Way('keep', 'sphinxes', at=(27, -89.8), y=-44, wide=3.4, high=3.6, head='trapezoid', note='with rails of oak laid through it'),
 Way('keep', 'library', at=(36.6, -80), y=15, wide=1.8, high=2.6, head='pointed', note='from the third gallery'),
 Way('library', 'newel', at=(43.6, -65), y=15, wide=1.4, high=2.4, head='pointed', note='behind the desk, where he went out'),
 Way('newel', 'guest_room', at=(37.6, -62), y=8, wide=1.4, high=2.4, head='pointed', leaf='an oak door with its bolt on the outer side', note="a passage in the wall's depth; the bolt is on one's own side of the door"),
 Way('newel', 'gallery', at=(46.8, -61.4), y=9.5, wide=1.4, high=2.4, head='pointed', note='the wind is in it before it is opened'),
 Way('gallery', 'neboisa', at=(73.8, -61.4), y=9.5, wide=1.4, high=2.4, head='pointed', note='over a gap of two metres on planks that could be thrown down'),
 Way('guest_room', 'keep', at=(27, -70.4), y=8, wide=1.2, high=2.3, head='flat', kind='shortcut', leaf='an iron-bound door bolted in the room', note='on to the second gallery'),
 Way('newel', 'hall', at=(43.6, -65), y=0, wide=2, high=3, head='pointed', note='behind the high table'),
 Way('hall', 'ward', at=(43.6, -94.4), y=0, wide=3, high=4.2, head='pointed', note='the hall porch'),
 Way('ward', 'keep', at=(17, -80), y=0, wide=1.6, high=2.6, head='pointed', kind='shortcut', leaf='an iron door barred on the ward\'s side', note='**way back 1**: the lift, at the level of the ward'),
 Way('ward', 'gatehouse', at=(0, -65), y=0, wide=4, high=4.4, head='pointed', kind='shortcut', leaf='two leaves of oak barred on the ward\'s side', note='**way back 2**: straight in from the causeway'),
 Way('ward', None, at=(0, -107), y=0, wide=8, high=6, head='pointed', leaf='the arena\'s own gate and mist', note='the last way'),
 Way('barracks', 'gorge', at=(-20, -52.9), y=-7, wide=1.2, high=2, head='flat', kind='window', note='a gun-loop, one of three'),
 Way('refectory', 'gorge', at=(-44, -52.4), y=-6.6, wide=1.4, high=2.4, head='segment', kind='window', note='the kitchen window, bones thrown from it for years'),
 Way('guest_room', 'gorge', at=(26.6, -53.2), y=8.8, wide=1.6, high=2, head='flat', kind='window', note='barred: Ward\'s window, the road below him'),
]
P = Plan('edward_hutchinson', C, Y, foot=(-54, -205, 86, 0), below=(-54, -220, 380, 280))
if __name__ == '__main__': report(P, '$S/work/d5/plans/hutch.png')

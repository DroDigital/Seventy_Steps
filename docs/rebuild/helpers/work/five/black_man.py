from plan import *
SOLID = 'solid'
def L(at, turn, pts): return [tuple(round(q, 2) for q in uv2xz(at, turn, u, v)) for u, v in pts]
def quad(at, turn, u0, v0, u1, v1): return L(at, turn, [(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
R1, B1 = (-13.6, -31.2), -35     # the first reach
CF, BC = (-22, -54.2), 6          # the coffin
BY, BB = (-7.6, -74.6), 49        # the black yard
ST, BS = (-1.9, -110.9), -42      # the strait
LR, BL = (-23, -26.6), -35        # the leaning room
def p(at, turn, u, v): return L(at, turn, [(u, v)])[0]
ch = [
 Ch('mouth', 'court', (0, 0, -9), ('poly', [(-5,-.5),(5,-.5),(11,-6),(10,-14),(3,-20.6),(-3.4,-14.6),(-9.4,-10.6),(-9,-5)]), 11, ('sky',), decks=[
   named(floor([(10.4,-10),(10,-14),(3,-20.6),(-1,-16.85),(.8,-15.2),(3.4,-16.4),(6.2,-12.6)], 6.5, SOLID), 'the ledge the rope hangs from'), named(ladder((5.6,-12.2), 0, 6.5), 'a rope ladder, once it is let down') ]),
 Ch('first_reach', 'court', (R1[0], 0, R1[1]), ('rect', 10.5, 27), 11.5, ('sky',), turn=B1, decks=[
   named(floor(quad(R1, B1, 1.25, -13.5, 5.25, 13.5), 6.5, SOLID), "the watchers' ledge, on the right hand") ]),
 Ch('leaning_room', 'cave', (LR[0], 0, LR[1]), ('rect', 6, 8), 1.7, ('slant', 2.6), turn=BL),
 Ch('coffin', 'cave', (CF[0], 0, CF[1]), ('cave', L(CF, BC, [(-2.2,-8),(2.4,-8),(3.4,-4),(2.6,0),(1.7,3),(2.4,8),(-1.8,8),(-2.6,4),(-1.6,1),(-2.8,-4)])), 2.4, ('cave', .8)),
 Ch('boulders', 'court', (-22, 6.5, -56), ('poly', [(-26,-47.2),(-20.4,-46.6),(-15.6,-50.4),(-16.2,-57.4),(-22.6,-64.4),(-28.4,-65.4),(-30,-56)]), 5, ('sky',)),
 Ch('black_yard', 'court', (BY[0], -2, BY[1]), ('rect', 15, 29), 13.5, ('sky',), turn=BB, decks=[
   named(floor(quad(BY, BB, -3.5, -14.5, 7.5, -12.3), 0, SOLID), 'the shelf at the way in'), flight(p(BY,BB,3,-12.3), p(BY,BB,3,-7.4), 0, -2, 4, True),
   named(floor(quad(BY, BB, -7.5, -14.5, -3.5, 14.5), 6.5, SOLID), 'the long ledge, on the left hand'),
   named(floor(quad(BY, BB, 4.3, 1, 7.5, 7), 6.5, SOLID), 'the pulpit'), named(floor(quad(BY, BB, -3.6, 2.7, 4.4, 5.3), 6.5), 'the fallen slab, a bridge') ]),
 Ch('bald', 'court', (15.4, -2, -94.6), ('round', 14), 13, ('sky',)),
 Ch('cleft', 'stair', (-5.3, -2, -94.2), ('rect', 9.4, 6.8), 12.4, ('cave', 1), decks=[
   flight((-1.6,-96.1),(-7.1,-96.1), -2, 2.25, 2.2), named(floor(rect(-7.1,-97.6,-10,-90.8), 2.25, SOLID), 'the turn'), flight((-7.1,-92.3),(-1.6,-92.3), 2.25, 6.5, 2.2), named(floor(rect(-1.6,-93.6,-.6,-90.8), 6.5), 'the head') ]),
 Ch('strait', 'passage', (ST[0], -2, ST[1]), ('rect', 3.2, 12.6), 12, ('sky',), turn=BS, decks=[
   named(floor(quad(ST, BS, -1.6, 2.4, 1.6, 6.3), 0, SOLID), 'the threshold'), flight(p(ST,BS,0,-3), p(ST,BS,0,2.4), -2, 0, 3.2, True) ]),
 Ch('rows', 'court', (0, 0, -129), ('poly', [(-20,-120),(-13,-118.2),(-1,-118.2),(8,-116.6),(17,-119),(20,-127),(20,-140.4),(-20,-140.4)]), 7, ('sky',)),
 Ch('look_out', 'cave', (-30, 0, -134), ('cave', [(-21.6,-124.6),(-21.6,-131),(-24,-137),(-25,-144.6),(-36,-146),(-39,-138),(-36,-128),(-29,-123.6)]), 5.4, ('cave', 1.2), decks=[
   flight((-24.4,-129),(-30.4,-133), 0, 2.2, 2.6, True), named(floor([(-30.4,-129.6),(-28.6,-136),(-24.8,-141),(-25,-144.6),(-36,-146),(-39,-138),(-36,-128)], 2.2, SOLID), 'the shelf over the water') ]),
]
ways = [
 Way('mouth', None, (0,0), 0, 6, 5, 'broken', note='the open foot of the ravine'),
 Way('mouth', 'first_reach', (-6.8,-15.4), 0, 5, 6, 'broken'),
 Way('first_reach', 'mouth', (-1.4,-20.1), 6.5, 2.2, 4, 'broken', 'shortcut', "a thorn hurdle, pulled in from the ledge; then the rope ladder is let down", side='first_reach'),
 Way('first_reach', 'leaning_room', p(R1, B1, -5.85, 2), 0, 1.3, 2.3, 'trapezoid', note='a gap between two leaning slabs'),
 Way('first_reach', 'coffin', (-22.1,-44.6), 0, 3.2, 2.5, 'broken'),
 Way('first_reach', 'boulders', (-18.8,-45.8), 6.5, 3, 4, 'broken'),
 Way('coffin', 'black_yard', (-19.9,-62.8), 0, 3, 2.5, 'broken'),
 Way('boulders', 'black_yard', (-23.6,-66.4), 6.5, 3, 4, 'broken'),
 Way('black_yard', 'bald', (4.2,-84.8), -2, 4.4, 7, 'broken'),
 Way('bald', 'cleft', (.4,-96.1), -2, 1.8, 3, 'broken', note='a crack that is not seen till it is passed'),
 Way('cleft', 'black_yard', (-2,-90), 6.5, 1.8, 3, 'broken'),
 Way('bald', 'strait', (4.2,-104.4), -2, 2.8, 7, 'broken'),
 Way('strait', 'rows', (-6.6,-117), 0, 3, 7, 'broken'),
 Way('rows', 'look_out', (-20.8,-128), 0, 2.4, 3, 'broken'),
 Way('look_out', None, (-31.4,-146.4), 3.1, 7, 2.6, 'broken', 'balcony', note='the cave\'s open side, over the river'),
 Way('rows', None, (0,-141), 0, 7, 3.4, note="the arena's own gate: the boulder in the ford"),
]
P = Plan('black_man', ch, ways, limits=(-60,-147,60,1), keep=[('sign arkham_streets',48,-20,12)])
FOES = [
 ('first_reach','cthulhu_cultist',*p(R1,B1,-2,8),0,"by the fire basket at the reach's far end, warming one hand; he carries the word up if he is let"),
 ('first_reach','cthulhu_cultist',*p(R1,B1,3.4,10),6.5,"on the ledge, looking down into the yard on the other side; comes to the edge when the one below calls"),
 ('leaning_room','being_from_beyond',*p(LR,BL,.6,1.6),0,"hangs in the corner where the three slabs meet, half in it; seen only when the lantern has been inside a breath or two"),
 ('coffin','rat_swarm',*p(CF,BC,0,1.4),0,"on the bones of the feast, in the narrowest place; runs from the light first, then comes back along the wall"),
 ('black_yard','cthulhu_cultist',*p(BY,BB,.4,-1),-2,"at the cauldron, stirring, his back to the shelf"),
 ('black_yard','cthulhu_cultist',*p(BY,BB,2.6,4.4),-2,"splitting wood for the fire, under the slab"),
 ('black_yard','reanimated_corpse',*p(BY,BB,-1.4,9),-2,"stands by the way out, a body from the potter's field with its shroud pinned on; does not move until one is past the fire"),
 ('boulders','ghoul',-24,-57,6.5,"crouched over a crack in the boulders, listening to the rats in the cave under it"),
 ('look_out','moon_bog_wraith',-33,-141,2.2,"at the shelf's edge, looking across at the island with its back to the cave"),
]
FINDS = [
 ('first_reach','a box of cartridges',*p(R1,B1,3.6,-10.8),6.5,"on the watchers' ledge, by the hurdle"),
 ('leaning_room','an Echo casket',*p(LR,BL,-1.8,2.9),0,'under the low corner'),
 ('black_yard','an Echo casket',*p(BY,BB,6.2,5.6),6.5,'on the pulpit, across the slab'),
 ('look_out','a box of cartridges',-35.6,-143,2.2,'in the skiff'),
 ('rows',"the page Goodwife Pickman's Deposition",-3.4,-133,0,'where it lies today, 9 m before the gate'),
]
THINGS = [
 ('mouth','firepit_a',3.6,-6.4,0,'and by it two bedrolls and a tent of blankets: the camp left in a hurry'),
 ('mouth','thorn_wind_bent',-6.2,-7.4,0,''),
 ('first_reach','fire_basket_stake',*p(R1,B1,-3.4,8.8),0,''),
 ('first_reach','dark_lantern_police',*p(R1,B1,-4,-5),0,"dropped, its glass starred"),
 ('coffin','robe_tree',*p(CF,BC,1.6,-5),0,'the vestry: the coven change here'),
 ('black_yard','cauldron_tripod',*p(BY,BB,.4,1.4),-2,'over the fire'),
 ('black_yard','goat_stake',*p(BY,BB,5.6,-3),-2,''),
 ('black_yard','cock_crate',*p(BY,BB,5.8,8.6),-2,''),
 ('black_yard','balefire_stack',*p(BY,BB,-1.4,4.6),-2,'unlit, for the night itself'),
 ('bald','white_stone',15.4,-94.6,-2,'in the middle, its broad faces to the way in and the way out'),
 ('rows','row_stone_a',-9.6,-125,0,"the first of the row that runs on over the water"),
 ('rows','row_stone_b',7.4,-122.4,0,''),
 ('look_out','skiff_a',-34.6,-142,2.2,'drawn up on two rollers'),
]
if __name__ == '__main__':
    report(P, targets=('rows','boulders','look_out'))
    for nm,a,b in [('upper',5.5,7),('ground',-2.5,2.4)]:
        print('---',nm); print(P.draw(a,b,1.5)[0])
    print(P.section(['mouth','first_reach','coffin','boulders','black_yard','cleft','bald','strait','rows'],'z',1.5,1.5))
    for f in FOES+FINDS+THINGS: pass

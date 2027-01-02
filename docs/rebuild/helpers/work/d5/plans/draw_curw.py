from curw import P
P.check()
K = dict(bungalow='b', cellar_stair='k', cellar='c', steps='s', catacomb='h', crypt='E', storeroom='i', study='y', great_stair='g', outhouse='o', pens='P', pits='W', niches='n', cistern='v', river_way='r', cloister='f', ossuary='j', place_below='B', vestibule='V', charnel='q', saltes='S', laboratory='L', passage='a')
X = {}
X['p13'] = P.text_plan('THE UNDERCROFT, -13 (r sinks to -15; j and B lie at -22)', [c for c in K if c not in ('bungalow', 'cellar', 'cellar_stair', 'outhouse', 'place_below')], -14, -12, K, sx=1.5, sz=3)
X['p0'] = P.text_plan('THE LAND, 0 (the bungalow\'s stair falls to -3.9, the great stair to -13)', ['cellar_stair', 'bungalow', 'great_stair', 'outhouse'], -.5, .5, K, sx=1.5, sz=3)
X['pb'] = P.text_plan('THE PLACE BELOW, -22', ['ossuary', 'place_below'], -23, -21, K, sx=1.5, sz=3)
X['sec'] = P.section('SECTION, looking west: along the spine', ['great_stair', 'place_below', 'cloister', 'cistern', 'pens', 'crypt', 'catacomb', 'steps', 'cellar', 'bungalow'], 'z', K, -24, 4, sx=1.5, sy=2)
if __name__ == '__main__':
    for k, v in X.items(): print(v); print()

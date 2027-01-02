from alch import P
P.check()
K = dict(causey='a', moat='m', breach='b', court='c', hall='h', tower='T', parapet='p', well_stair='W', cells='l', cellarway='w', dungeon='d', vault='v', armoury='r', brink='B', cistern='t', well_house='o', gate='g', down='D', nitre='n', steps='s', long_passage='x', laboratory='L', ravine='R')
X = {}
X['p5'] = P.text_plan('AT +5 (and the moat at +1, the ravine at -29)', ['ravine', 'causey', 'moat', 'breach', 'court', 'hall', 'tower', 'gate', 'down', 'well_stair', 'brink', 'well_house'], .5, 6.5, K, sx=1.5, sz=3)
X['p11'] = P.text_plan('AT +11', ['tower', 'parapet', 'well_stair'], 7, 30, K, sx=1.5, sz=3)
X['p6'] = P.text_plan('AT -6', ['cells', 'cellarway', 'dungeon', 'vault', 'armoury', 'brink', 'cistern', 'well_house', 'well_stair', 'down'], -7, -4, K, sx=1.5, sz=3)
X['p24'] = P.text_plan('AT -10 (n, D) AND AT -24.6', ['ravine', 'steps', 'long_passage', 'laboratory', 'nitre', 'down'], -30, -8, K, sx=1.5, sz=3)
X['sec'] = P.section('SECTION, looking north', ['ravine', 'tower', 'parapet', 'well_stair', 'cells', 'dungeon', 'vault', 'armoury', 'cistern', 'court', 'hall', 'gate', 'moat', 'causey', 'down', 'nitre', 'steps', 'long_passage', 'laboratory'], 'x', K, -30, 26, sx=1.5, sy=2)
if __name__ == '__main__':
    for k, v in X.items(): print(v); print()

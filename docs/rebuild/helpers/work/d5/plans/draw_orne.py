from orne import P
P.check()
K = dict(kleinstrasse='s', house='h', spindle='p', writing_room='w', attic='a', gothic_cellar='g', romanesque='r', old_stair='o', buried_street='b', packing_room='k', stone_store='t', dug_way='d', under_ground='U', question_vault='Q', tomb_house='T', lane='l')
X = {}
X['p0'] = P.text_plan('AT THE STREET, 0', ['kleinstrasse', 'house', 'spindle', 'lane', 'tomb_house', 'old_stair'], -.5, 1, K, sx=1.5, sz=3)
X['m11'] = P.text_plan('THE OLD STREET, -10.8, AND THE DIG, -13 (T climbs from -6 to 0)', ['old_stair', 'romanesque', 'buried_street', 'packing_room', 'stone_store', 'dug_way', 'under_ground', 'question_vault', 'tomb_house'], -14, -5.5, K, sx=1.5, sz=3)
X['sec'] = P.section('SECTION, looking left as one walks in (the street at the right hand, the court at the left)', ['question_vault', 'packing_room', 'stone_store', 'kleinstrasse', 'lane', 'old_stair', 'buried_street', 'dug_way', 'romanesque', 'gothic_cellar', 'attic', 'writing_room', 'house', 'under_ground', 'tomb_house'], 'z', K, -14, 20, sx=1.5, sy=2)
X['key'] = ' · '.join(f'{v} {k}' for k, v in K.items())
if __name__ == '__main__':
    for k, v in X.items(): print(v); print()

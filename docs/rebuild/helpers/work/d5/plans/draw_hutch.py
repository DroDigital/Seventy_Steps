from hutch import P
P.check()
K = dict(gorge='~', gatehouse='g', guard_stair='u', barracks='b', refectory='r', cellar_stair='k', cellar='c', keep='K', legions='L', sphinxes='S', library='y', newel='n', guest_room='q', gallery='a', neboisa='N', hall='H', ward='w')
X = {}
X['p0'] = P.text_plan('AT THE ROAD, 0 (the gorge is cut to -24; the causeway crosses it at 0)', ['gorge', 'gatehouse', 'guard_stair', 'keep', 'hall', 'newel', 'ward', 'neboisa'], -.5, 1.5, K, sx=1.5, sz=3)
X['p8'] = P.text_plan('AT +8, +9.5 (a, N) AND +15 (y, over the hall)', ['keep', 'library', 'newel', 'guest_room', 'gallery', 'neboisa'], 7, 16, K, sx=1.5, sz=3)
X['m8'] = P.text_plan('AT -8 (u, b, r) AND -16 (c)', ['cellar', 'guard_stair', 'barracks', 'refectory', 'cellar_stair', 'keep'], -17, -6, K, sx=1.5, sz=3)
X['m44'] = P.text_plan('AT -44', ['keep', 'legions', 'sphinxes'], -45, -40, K, sx=1.5, sz=3)
X['sec'] = P.section('SECTION, looking toward the court (away from the road)', ['gorge', 'legions', 'sphinxes', 'refectory', 'barracks', 'cellar', 'gatehouse', 'library', 'hall', 'gallery', 'neboisa', 'newel', 'keep'], 'x', K, -46, 26, sx=1.5, sy=3)
X['key'] = ' · '.join(f'{v} {k}' for k, v in K.items())
if __name__ == '__main__':
    for k, v in X.items(): print(v); print()

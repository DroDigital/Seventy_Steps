from outs import P
P.check()
K = dict(door='d', lane='l', bones='b', catacomb='c', niches='n', shaft='s', wood='w', hangings='H', black_arch='A', nave='N', crypt_stair='k', undercrypt='U', library='L', rise='R', tomb='T', moon_steps='m', churchyard='y', park='p', gallery='G', cloister='C', antechamber='a', mirror='M', climb='x')
X = {}
X['p41'] = P.text_plan('THE BLACK CASTLE, -41 (and U at -48.5)', ['undercrypt', 'wood', 'hangings', 'black_arch', 'nave', 'crypt_stair', 'library', 'rise', 'shaft'], -50, -24, K, sx=1.5, sz=3)
X['p13'] = P.text_plan('THE CRYPT, -13', ['lane', 'bones', 'catacomb', 'niches', 'shaft', 'rise', 'climb'], -14, -4, K, sx=1.5, sz=3)
X['p0'] = P.text_plan('THE LAND, 0, AND THE LIT CASTLE, +0.4 (T and m at -3.2, d sinking to -5)', ['tomb', 'door', 'moon_steps', 'churchyard', 'park', 'gallery', 'cloister', 'antechamber', 'mirror', 'climb'], -6, 3, K, sx=1.5, sz=3)
X['sec'] = P.section('SECTION, looking east: the two castles, and the tower between them', ['shaft', 'lane', 'wood', 'library', 'niches', 'bones', 'churchyard', 'park', 'door', 'tomb', 'rise', 'undercrypt', 'nave', 'climb', 'mirror', 'cloister'], 'z', K, -50, 14, sx=1.5, sy=2.5)
if __name__ == '__main__':
    for k, v in X.items(): print(v); print()

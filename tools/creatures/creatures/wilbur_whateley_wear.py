"""
Wilbur Whateley's originals where they lie on him (tools/creatures/wear.py): the man in his coat, the saurian leg over each of his trouser legs, and the
sucking tentacle his feelers and his trunk are dressed in, the trunk in a picture of it that has the purple rings (mends/wilbur_whateley.py). The book, the
skin under his coat and the eyes on his hips are the repository's own.
"""

from __future__ import annotations

import wilbur_whateley_beast as beast
import wilbur_whateley_book as book
import wilbur_whateley_coat as coat
import wilbur_whateley_feelers as feelers
import wilbur_whateley_pieces as pieces
import wilbur_whateley_tentacles as tentacles
from wear_bodies import Body, whole
from wear_set import as_told, bent

TRUNK = 'wilbur_whateley_trunk'


def laid(mod, sk):
    out, parts = [whole(mod.made())], [(mod.made().P, 0)]
    for p in pieces.pieces(sk):
        made = (beast.LEG, 1.0) if p['name'] in pieces.LEGS else (tentacles.TENTACLE, tentacles.SOURCE_HEIGHT)
        if p['name'] == feelers.TRUNK:
            made = (TRUNK, tentacles.SOURCE_HEIGHT)
        parts.append((p['points'], len(out)))
        out.append(bent(made[0], p['src'], p['points'], p['tris'], made[1]))
    ours = [coat.underskin()['points'], book.piece()['points'], *(beast.hip_eye(s)['points'] for s in 'LR')]
    return as_told(Body(out, mod.HEIGHT, apart=True), parts + [(p, -2) for p in ours])

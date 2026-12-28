"""
Mother Hydra's originals where they lie on her (tools/creatures/wear.py): the torso as grown, and the tentacle and the eel as her tendrils and her necks
were dressed in them (mother_hydra_pieces.py).
"""

import mother_hydra_body as torso
import mother_hydra_pieces as pieces
from wear_bodies import Body, whole
from wear_set import bent

OF = {'tendril': pieces.TENDRIL, 'neck': pieces.NECK}  # the work folder, its size as brought


def laid(mod, sk):
    dressed = [bent(OF[p['kind']][0], p['src'], p['points'], p['tris'], OF[p['kind']][1]) for p in pieces.pieces(sk)]
    return Body([whole(torso.made()), *dressed], mod.HEIGHT, apart=True)

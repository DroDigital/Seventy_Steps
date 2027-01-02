"""
The eldritch serpent man's original where it lies on him (tools/creatures/wear.py): the one body, its legs cut away under the cloth; its thin tail, straightened
and laid thick behind him; and the hanging end of its cloth, lifted off the thighs as a sheet with two sides. The tongue is the repository's own.
"""

import numpy as np

import serpent_man_eldritch_body as made_by
import serpent_man_eldritch_pieces as pieces
from wear_bodies import Body
from wear_set import Lacking, Set, bent, some

HANDMADE = ('tongue',)
ID = 'serpent_man_eldritch'
UNDER = 0.03  # how far under the legs' cut the body is still laid, as generated
HANDS = 0.40  # and how far out to either side what hangs lower than the cut is his hands


def tail():
    """The tail as it is bound: its own points, each at its place along the new line. Its root runs up inside the wrap and close under it, where the wrap's own
    picture is worn: the band about the waist goes round him unbroken. Both its sides are his left's, the right as in a mirror: on the right the generated tail
    was mostly the smooth black between back and belly, seen from aside, and laid thick it was a black strip with no scales."""
    st = made_by.straight()
    raw = made_by.made().welded()[0][st.from_]
    points = st.laid(made_by.line(), (0.0, 0.0, -1.0), made_by.girth)[0]
    left = st.T[points[st.T].mean(1)[:, 0] > 0.0]
    hidden = lambda p: made_by.under_cloth(made_by.back(p)) > 0.0  # noqa: E731
    return [Lacking(bent(ID, raw, points * [side, 1.0, 1.0], left[:, ::side], made_by.READ), hidden) for side in (1, -1)]


def cloth():
    """The hanging sheet from before and from behind, both of the front of the generated cloth."""
    row, count = pieces.ACROSS + 1, (pieces.ACROSS + 1) * (pieces.DOWN + 1)
    a = np.array([i * row + j for i in range(pieces.DOWN) for j in range(pieces.ACROSS)])
    front = np.concatenate([np.stack([a, a + row, a + row + 1], 1), np.stack([a, a + row + 1, a + 1], 1)])  # (as pieces._cloth winds it)
    points, raw = pieces._cloth()['points'], pieces.CAME.reshape(-1, 3)
    return bent(ID, raw, points[:count], front, made_by.READ), bent(ID, raw, points[count:], front[:, ::-1], made_by.READ)


def laid(mod, sk):
    man = some(made_by.made(), lambda p: (made_by.under_cloth(p) > -UNDER) | (np.abs(p[:, 0]) > HANDS))
    return Body([Set(man, made_by.at), *tail(), *cloth()], mod.HEIGHT)

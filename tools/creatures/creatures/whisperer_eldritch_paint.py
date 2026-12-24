"""
The Whisperer's second body: its page (the sheet: docs/creature_models/whisperer.md, Rework 3): the texture Tripo AI painted on the body it made from
the sheet's words, worn as it was made (tripo_page.py; the author, 2026-12-24; whisperer_eldritch_body.made: the limbs set on twice more carry the
first pair's own paint, so the three pairs are one make): a dull pink mottled with mauve, plate and rope and membrane, the references' and the tale's
"pinkish things". The light painted into it is evened and its highlights are held; the head's knots and ropes are shaded deeper than the rest, so that
the convolutions read from afar. Put right by the sheet's words: the membranes, a hot crimson in Tripo's paint, go half way to "a dusky rose". No
light of its own, and never an eye.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page

MIDDLE = 0.25  # near its kin the Mi-Go's
ROSE = np.array([0.40, 0.27, 0.28])  # the membranes' "dusky rose"


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m = surf.mask
    col, _ = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.25, share=0.55, knee=1.35, top=1.95, rich=0.85)
    bone = np.array(sk.names)[surf.bone]
    col = page.toward(col, ROSE, 0.55 * np.char.startswith(bone, 'wing'))
    head = m & ((bone == 'head') | np.char.startswith(bone, 'feel'))
    col *= page.shade(surf)
    col = np.where(head[..., None], col * (0.65 + 0.4 * surf.ao)[..., None], col)  # (the knots' hollows deeper still)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)

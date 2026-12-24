"""
The Innsmouth man's page (docs/creature_models/innsmouth_hybrid.md): the texture Tripo AI painted on the body it made from the tale's words, worn as it was
made (tripo_page.py; the author, 2026-12-24): the worn blue work clothes with their patches and stains, the frayed cap, the scabbed face, "some sparse
yellow hairs", the broken shoes. The light painted into it is evened, and his flesh is held apart from the cloth. Put right for the tale's sake, each part
of the way: Tripo's blue is a new one, and fades ("shabby blue civilian clothes"); its flesh is a living pink, and goes to a grey with the kin's green just
begun in it ("coarse-pored, greyish cheeks"), the hands to a blue one ("a very unusual greyish-blue tinge"); the bright blue eyes are watery and wet
("bulging, watery-blue eyes that seemed never to wink"). The lantern has its own colours (innsmouth_hybrid_lantern.py). His eldritch skin is the far stage
the tale names, "all aout o' shape" (invented, fitting: the sheet): the same page, the flesh gone wholly to the hide the Deep One wears, darker and
mottled, the eyes filmed and starting.
"""

from __future__ import annotations

import numpy as np

import innsmouth_hybrid_lantern as lantern
import tripo_page as page
import tripo_paint as tp

CLOTH = 0.165  # his clothes' middle brightness
FLESH = 0.27  # his face's and his hands'
FADED = np.array([0.40, 0.44, 0.50])  # the blue as it wears out
WORN = 0.5  # how far Tripo's blue goes to it
HANDS = np.array([0.40, 0.45, 0.49])  # "a very unusual greyish-blue tinge"
GREY = 0.7  # how far his flesh goes to the kin's grey, or his hands to theirs
WATERY = np.array([0.42, 0.50, 0.55])  # "watery-blue"
FILMED = np.array([0.42, 0.45, 0.40])  # the far stage's: the Deep One's own
PUPIL = np.array([0.08, 0.08, 0.09])
EYE_R = 0.022


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m, p = surf.mask, surf.pos
    bone = np.array(sk.names)[surf.bone]

    def find(q, n):
        return body.colour(q)
    col, raw = page.worn(surf, find, CLOTH, share=0.5, knee=1.5, top=2.2)
    skin = m * tp.reds(raw) * tp.ramp(0.18, 0.3, raw.mean(-1)) * (p[..., 1] > 0.2)  # what Tripo painted as flesh
    hand = np.isin(bone, ['handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])
    skin = np.where(hand, m * 1.0, skin)
    blue = tp.ramp(0.02, 0.08, raw[..., 2] - np.maximum(raw[..., 0], raw[..., 1]) * 0.9) * (1.0 - skin)
    col = page.toward(col, FADED, WORN * blue)
    flesh, _ = page.worn(surf, find, FLESH, reach=0.06, share=0.4, knee=1.3, top=1.7, where=skin > 0.05)
    glass, r, pupil = WATERY, EYE_R, PUPIL
    if skin_name == 'eldritch':
        mottle = 0.8 + 0.2 * np.sin(p[..., 0] * 90.0) * np.sin(p[..., 1] * 70.0)
        flesh = page.toward(flesh, tp.HIDE, 0.95) * mottle[..., None]
        glass, r, pupil = FILMED, EYE_R * 1.25, None
    else:
        flesh = np.where(hand[..., None], page.toward(flesh, HANDS, GREY) * 0.85, page.toward(flesh, tp.HIDE, GREY))
    col = page.mixed(col, flesh, skin) * page.shade(surf)
    carried = m & (bone == 'lantern')
    col[carried] = lantern.colour(p[carried]) * page.shade(surf)[carried]
    centres = [np.array(mod.ANCHORS[k][1]) - [0.0, 0.0, r] for k in ('eyeL', 'eyeR')]
    col, glow = tp.eyes(col, np.zeros(m.shape), surf, centres, r, glass, pupil, shine=0.4)
    return np.clip(col, 0, 1) * m[..., None], glow * m

"""
The Exham troglodyte's page (docs/creature_models/exham_troglodyte.md): the texture Tripo AI painted on the body it made from the sheet's words, worn as
it was made (tripo_page.py; the author, 2026-12-24): a man's skin gone pale in the dark, soft and blotched, the grey-green and ochre growth over the neck,
the back and the shoulders, the filth on the limbs, the slack old face with its small grey eyes ("fungous, flabby beasts", "pale, grey-eyed"). The code's
green, laid over the whole of it before, is off it. The light painted into it is evened and its highlights are held (its back burned white by moon and
lantern). Put right: Tripo's skin was a living pink over the rump, and goes part of the way to a pale that has seen no day; the soles and the palms it goes
on are dark with the pens' filth ("wallowing in filth"). Nothing keeps its own light.

Since 2026-12-28 it wears the generator's own picture (wear.py) as it came, and of this page nothing is seen: it is only what build.py lays on the
undressed model, and wear.py takes off again. So the evened light, the paler skin and the filth on soles and palms are off it.
"""

from __future__ import annotations

import numpy as np

import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.29  # the page's middle brightness: a pale skin, under what the moon burns out
PALE = np.array([0.62, 0.58, 0.50])  # a skin that has never seen daylight
WAN = 0.35  # how far Tripo's pink goes to it
FILTH = np.array([0x2c, 0x25, 0x1e]) / 255
HANDS = ['handL', 'handR', 'f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']


def paint(surf, kit, skin, mod, sk):
    body = mod.made_by.made()
    m = surf.mask
    bone = np.array(sk.names)[surf.bone]
    col, raw = page.worn(surf, lambda p, n: body.colour(p), MIDDLE, reach=0.25, share=0.6, knee=1.2, top=1.55, rich=1.25)
    pink = tp.ramp(0.0, 0.04, raw[..., 0] - raw[..., 1])  # (not the growth, whose green is over its red or level with it)
    col = page.toward(col, PALE, WAN * pink)
    under = np.isin(bone, [*HANDS, 'footL', 'footR', 'toeL', 'toeR']) & (surf.nrm[..., 1] < -0.3)
    col = page.mixed(col, FILTH, 0.7 * under) * page.shade(surf)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)

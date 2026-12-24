"""
The Colossus's page (docs/creature_models/colossus_pyramids.md, Rework): the textures Tripo AI painted on its three pieces, worn as they were made
(tripo_page.py; the author, 2026-12-24): on the body (`colossus_source3`) the wrinkled hide and the matted mane, on the hands (`colossus_source2`) their
shaggy ochre back, on the ten feeding heads (`colossus_feeder`) the golden hair, the dark wet muzzles and the teeth. The light painted in is evened, and
the coats, a red brown, an ochre and a gold as they came, are balanced to the hands' ochre and brought to one brightness (tripo_match.py): one beast,
"yellowish and hairy". Put right: the hide, a grey brown, goes over half the way to the "blue-black chest, belly and inner legs between the locks", for "a
brown muzzle and a wash of tawny hair still read as a lion". Painted still: where the hair ends and the hide begins, drawn over the skin (the game grows
the coat where the page is ochre: render/models/colossusFur.ts); "the face sinks in behind the jaws", the hollow and the teeth in it; the wet about the
mouths; the lip feelers and the "dull ivory" hooks, which are made by hand. No glow.
"""

from __future__ import annotations

import numpy as np

import colossus_pyramids_body as bd
import colossus_pyramids_parts as parts
import tripo_colours as colours
import tripo_match as match
import tripo_page as page
import tripo_paint as tp

COAT, HIDE = 0.40, 0.125  # the middle brightness of the hair and of the hide
BLUE = np.array([0.15, 0.215, 0.285])  # the blue black the hide goes toward
DARK = 0.6  # how far
GOLD = 0.6  # how far the feeding heads are balanced to the hands' ochre
MATTED = 0.95  # and the body's mane


def ramp(v):
    t = np.clip(v, 0, 1)
    return t * t * (3 - 2 * t)


def _worn(p, n, raw, middle, reach=1.2, share=0.6):
    """Colours as they were made, their painted-in light evened, held, and brought to `middle`."""
    even = colours.evened((p, n, raw), reach, share)
    even = even * middle / max(float(np.median(tp.luma(even))), 1e-3)
    return colours.held(even, 1.4 * middle, 2.0 * middle)


def _mix(a, b, share):
    return a + (b - a) * np.clip(share, 0, 1)[:, None]


def paint(surf, kit, skin, mod, sk):
    m = surf.mask
    p, n, bone = surf.pos[m], surf.nrm[m], surf.bone[m]
    x, y, z = p.T
    grit = kit.noise(13., seed=37, octaves=2)[m]
    locks = kit.noise(2.5, seed=53, octaves=3)[m]
    grain = kit.noise(.92, seed=14, octaves=3)[m]
    strand = np.sin(39 * x + 23 * z + 4 * y + 9 * locks)
    comb = 1 + .22 * (locks - .5) + .16 * (grit - .5) + .10 * strand  # the lie of the hair, finer than the page kept of it
    ochre = match.cast(parts.pad().colour(parts.pad().P[::50]))
    rgb = np.zeros(p.shape)
    wet = np.zeros(len(p))

    # The hair ends on the skin in a ragged line drawn over it, never triangle by triangle.
    edge = 1.15 * (locks - .5) + .83 * (grain - .5) + .06 * strand
    mane = ramp((y - 7.6) / 2.4 + edge) * ramp((4.8 - z) / 1.1 + edge)
    outer = ramp((abs(x) - 2.18) / 1.12 + edge) * ramp((y - .85) / 1.3)
    back = ramp((y - 6.4) / 1.9 + edge) * ramp(1 - z)
    made = [sk.index(b) for part in ('pawL', 'pawR', 'feelers') for b in mod.PARTS[part]]
    body = ~np.isin(bone, made)
    raw = bd.whole().colour(p[body])
    hide = page.toward(_worn(p[body], n[body], raw, HIDE), BLUE, DARK)
    grown = np.maximum.reduce([mane, outer, back])[body]
    coat = match.matched(_worn(p[body], n[body], raw, COAT, share=.75), match.cast(raw[grown > .8]), ochre, MATTED) * comb[body, None]
    rgb[body] = _mix(hide, coat, grown)
    throat = ramp((z - 4.2) / .95) * ramp((y - 8.65) / .9) * ramp((13 - y) / 1.4)
    hollow = throat * ramp((1.85 - abs(x)) / .72)
    rgb[body] *= (1 - .90 * hollow[body, None])
    teeth = throat[body] * ramp((.55 - abs(y[body] - 10.27)) / .35) * ramp((tp.luma(raw) - .45) / .28)
    rgb[body] += teeth[:, None] * [.52, .43, .29]

    curls = np.isin(bone, [sk.index(b) for b in mod.PARTS['feelers'] if b.startswith('lip')])  # made by hand: the hide's own colour
    rgb[curls] = (.8 + .5 * locks[curls, None]) * np.median(hide, axis=0)

    for side, wrist in [('L', bd.WRIST_L), ('R', bd.WRIST_R)]:
        pad = bone == sk.index('paw' + side)
        local = p[pad] - [wrist[0], 0, 0]
        if side == 'R':
            local[:, 0] *= -1
        local[:, 1] = 1.48 + abs(local[:, 1] - .95) * .44
        own = _worn(p[pad], n[pad], parts.pad().colour(local), COAT) * comb[pad, None]
        bare = 1 - ramp(.32 + y[pad] * .72 + edge[pad])
        rgb[pad] = page.toward(own, BLUE, .8 * bare) * (1 - .5 * bare)[:, None]
        wet[pad] = .42 * ramp((z[pad] - 3.72) / .65) + .35 * ramp(1 - y[pad])

    for sp in bd.ALL_PAW_SPECS:
        head = np.isin(bone, [sk.index(sp[k]) for k in ('h_name', 'j_name')])
        origin, axes = parts.frame(sp)
        local = (p[head] - origin) @ np.linalg.inv(axes)
        face = parts.feeder().colour(local)
        hair = ramp((face[:, 0] - face[:, 2] - .04) * 4)
        lum = tp.luma(face)
        gold = face * COAT / float(np.median(lum[hair > .5]))
        gold = match.matched(gold, match.cast(face[hair > .5]), ochre, GOLD)
        bare = page.toward(face, BLUE, .4)
        rgb[head] = colours.held(_mix(bare, gold, hair), 1.4 * COAT, 1.9 * COAT)
        wet[head] = .5 * ramp((local[:, 2] - .12) / .4) * ramp((.81 - local[:, 1]) / .41)
        for k, (root, tip) in zip(('ta_name', 'tb_name'), sp['hooks']):
            hook = bone == sk.index(sp[k])
            axis = tip - root
            depth = ((p[hook] - root) @ axis) / (axis @ axis)
            rgb[hook] = [.19, .092, .066] + ramp(depth[:, None]) * [.27, .29, .21]

    col = np.zeros_like(surf.pos)
    col[m] = np.clip(rgb * (1 - .6 * wet)[:, None], 0, 1)
    return np.clip(col * page.shade(surf), 0, 1), np.zeros(m.shape)

"""Dirty ochre locks over blue-black hide. The face is a hollow between the lips."""
import numpy as np

import colossus_pyramids_body as bd
import colossus_pyramids_parts as parts


def ramp(v):
    t = np.clip(v, 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin, mod, sk):
    m = surf.mask
    p, bone = surf.pos[m], surf.bone[m]
    x, y, z = p.T
    grit = kit.noise(13., seed=37, octaves=2)[m]
    locks = kit.noise(2.5, seed=53, octaves=3)[m]
    grain = kit.noise(.92, seed=14, octaves=3)[m]
    strand = np.sin(39 * x + 23 * z + 4 * y + 9 * locks)
    # Start with hide everywhere, including the shared weights across the wrists.
    flesh = (.48 + .49 * grain + .26 * grit)[:, None] * [.13, .225, .335]
    rgb = flesh.copy()
    wet = np.zeros(len(p))
    fur = np.zeros(len(p))
    tone = locks.copy()
    curls = np.isin(bone, [sk.index(n) for n in mod.PARTS['feelers'] if n.startswith('lip')])
    body = ~np.isin(bone, [sk.index(b) for part in ('pawL', 'pawR', 'feelers') for b in mod.PARTS[part]])
    source = bd.whole().colour(p[body])
    tone[body] = source @ [.29, .59, .12]
    rgb[body] *= (.58 + .92 * tone[body, None])
    # Draw the break in the hair continuously over the skin, never per triangle.
    edge = 1.15 * (locks - .5) + .83 * (grain - .5) + .06 * strand
    mane = ramp((y - 7.6) / 2.4 + edge) * ramp((4.8 - z) / 1.1 + edge)
    outer = ramp((abs(x) - 2.18) / 1.12 + edge) * ramp((y - .85) / 1.3)
    back = ramp((y - 6.4) / 1.9 + edge) * ramp(1 - z)
    fur[body] = np.maximum.reduce([mane, outer, back])[body]
    throat = ramp((z - 4.2) / .95) * ramp((y - 8.65) / .9) * ramp((13 - y) / 1.4)
    hollow = throat * ramp((1.85 - abs(x)) / .72)
    rgb[body] *= (1 - .90 * hollow[body, None])
    teeth = throat * ramp((.55 - abs(y - 10.27)) / .35) * ramp((tone - .45) / .28)
    rgb[body] += teeth[body, None] * [.52, .43, .29]
    rgb[curls] = (.63 + .54 * locks[curls, None]) * [.17, .245, .33]
    for side, wrist in [('L', bd.WRIST_L), ('R', bd.WRIST_R)]:
        pad = bone == sk.index('paw' + side)
        local = p[pad] - [wrist[0], 0, 0]
        if side == 'R':
            local[:, 0] *= -1
        local[:, 1] = 1.48 + abs(local[:, 1] - .95) * .44
        tone[pad] = parts.pad().colour(local) @ [.29, .59, .12]
        fur[pad] = ramp(.32 + y[pad] * .72 + edge[pad])
        wet[pad] = .42 * ramp((z[pad] - 3.72) / .65) + .35 * ramp(1 - y[pad])

    for sp in bd.ALL_PAW_SPECS:
        head = np.isin(bone, [sk.index(sp[k]) for k in ('h_name', 'j_name')])
        origin, axes = parts.frame(sp)
        local = (p[head] - origin) @ np.linalg.inv(axes)
        face = parts.feeder().colour(local)
        tone[head] = face @ [.29, .59, .12]
        rgb[head] = face * [.74, .82, .91]
        fur[head] = ramp((face[:, 0] - face[:, 2] - .04) * 4)
        wet[head] = .66 * ramp((local[:, 2] - .12) / .4) * ramp((.81 - local[:, 1]) / .41)
        for k, (root, tip) in zip(('ta_name', 'tb_name'), sp['hooks']):
            hook = bone == sk.index(sp[k])
            axis = tip - root
            depth = ((p[hook] - root) @ axis) / (axis @ axis)
            rgb[hook] = [.19, .092, .066] + ramp(depth[:, None]) * [.27, .29, .21]
    light = np.clip(.55 * tone + .35 * locks + .21 * grit + .105 * strand, 0, 1)
    ochre = [.23, .144, .047] + light[:, None] * [.72, .59, .29]
    rgb += (ochre - rgb) * fur[:, None]
    col = np.zeros_like(surf.pos)
    col[m] = np.clip(rgb * ((1 - .71 * wet) * (.56 + .5 * surf.ao[m]))[:, None], 0, 1)
    return col, np.zeros(m.shape)

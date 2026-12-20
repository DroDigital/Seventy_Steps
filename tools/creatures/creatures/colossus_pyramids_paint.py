"""One lighting treatment for the two sculpts, blue hide and yellow locks."""
import numpy as np

import colossus_pyramids_body as bd
import colossus_pyramids_parts as parts


def paint(surf, kit, skin, mod, sk):
    m = surf.mask
    p, bone = surf.pos[m], surf.bone[m]
    grit = kit.noise(6.5, seed=37, octaves=2)[m]
    rgb = np.empty_like(p)
    paws = np.isin(bone, [sk.index(b) for part in ('pawL', 'pawR', 'feelers') for b in mod.PARTS[part]])
    rgb[~paws] = bd.whole().colour(p[~paws])
    rgb[paws] = np.array([.19, .18, .24]) * (.64 + grit[paws, None])
    feeder = parts.feeder()
    for sp in bd.ALL_PAW_SPECS:
        head = np.isin(bone, [sk.index(sp[k]) for k in ('h_name', 'j_name')])
        origin, axes = parts.frame(sp)
        local = (p[head] - origin) @ np.linalg.inv(axes)
        rgb[head] = feeder.colour(local)
        hooks = np.isin(bone, [sk.index(sp[k]) for k in ('ta_name', 'tb_name')])
        depth = ((p[hooks] - sp['t_root']) @ sp['fwd']) / sp['scale']
        rgb[hooks] = [.36, .17, .12] + np.clip(depth[:, None], 0, 1) * [.59, .62, .32]
    col = np.zeros_like(surf.pos)
    col[m] = np.clip(rgb * (.72 + .28 * surf.ao[m] + .1 * grit)[:, None], 0, 1)
    return col, np.zeros(m.shape)

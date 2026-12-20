"""Sand caught in coarse ochre locks, over dark hide."""
import numpy as np

import colossus_pyramids_body as bd
import colossus_pyramids_parts as parts


def paint(surf, kit, skin, mod, sk):
    m = surf.mask
    p, bone = surf.pos[m], surf.bone[m]
    x, y, z = p.T
    grit = kit.noise(13., seed=37, octaves=2)[m]
    locks = kit.noise(2.5, seed=53, octaves=3)[m]
    rgb = np.empty_like(p)
    hair = np.zeros(len(p))
    paws = np.isin(bone, [sk.index(b) for part in ('pawL', 'pawR', 'feelers') for b in mod.PARTS[part]])
    skin_rgb = bd.whole().colour(p[~paws])
    rgb[~paws] = skin_rgb * [.78, .77, .77]
    # The original brown mane follows the hump and legs. Preserve bare muzzle, eyes and teeth.
    warm = np.clip((skin_rgb[:, 0] - skin_rgb[:, 2] - .025) * 11, 0, 1)
    hair[~paws] = warm * np.clip((4.55 - z[~paws]) * 2, 0, 1)
    for side, wrist in [('L', bd.WRIST_L), ('R', bd.WRIST_R)]:
        pad = bone == sk.index('paw' + side)
        local = p[pad] - [wrist[0], 0, 0]
        local[:, 1] = 1.48 + abs(local[:, 1] - .95) * .44
        rgb[pad] = parts.pad().colour(local)
        hair[pad] = 1
    for sp in bd.ALL_PAW_SPECS:
        head = np.isin(bone, [sk.index(sp[k]) for k in ('h_name', 'j_name')])
        origin, axes = parts.frame(sp)
        local = (p[head] - origin) @ np.linalg.inv(axes)
        face = parts.feeder().colour(local)
        rgb[head] = face
        hair[head] = np.clip((face[:, 0] - face[:, 2] - .04) * 5, 0, 1)
        for k, (root, tip) in zip(('ta_name', 'tb_name'), sp['hooks']):
            hook = bone == sk.index(sp[k])
            axis = tip - root
            depth = ((p[hook] - root) @ axis) / (axis @ axis)
            rgb[hook] = [.28, .105, .078] + np.clip(depth[:, None], 0, 1) * [.59, .64, .48]
    # Strands sweep down and back in uneven clumps. Dirt collects in the roots.
    strand = np.sin(39 * x + 23 * z + 4 * y + 9 * locks)
    tone = rgb @ [.29, .59, .12]
    light = np.clip(.64 * tone + .26 * locks + .23 * grit + .09 * strand, 0, 1)
    ochre = [.20, .12, .062] + light[:, None] * [.69, .56, .31]
    rgb += (ochre - rgb) * hair[:, None]
    col = np.zeros_like(surf.pos)
    col[m] = np.clip(rgb * (.56 + .5 * surf.ao[m])[:, None], 0, 1)
    return col, np.zeros(m.shape)

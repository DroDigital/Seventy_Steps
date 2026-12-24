"""
The wamp's page (docs/creature_models/wamp.md): the textures Tripo AI painted on the trunk and on the leg, found again where their points were laid
(wamp_body.cloud) and worn as they were made (tripo_page.py; the author, 2026-12-24): the warty earth-brown hide, the wrinkled legs, the webs' thin
orange-brown stretched between brighter toes. The light painted into them is evened, their highlights are held, and the legs, made apart and a dark
red-brown, are brought to the trunk's own colour and brightness. Put right by the sheet's words: the hide goes part of the way to its "dull
earth-brown", for the trunk's leans to orange. Painted still, for the sheet asks them and the textures have not: the loose sac of the throat is pale;
grave-earth is caked dark on the belly and in patches on the webs; the eyes are a flat yellow in a dark rim; the mouth is dark within. No glow.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_page as page
import tripo_paint as tp
from tripo_match import cast, matched

HIDE = 0.215  # the trunk's and the legs' middle brightness
WEBS = 0.23  # thinner skin, the light a little through it
EARTH = np.array([0x74, 0x55, 0x39]) / 255  # "a dull earth-brown"
DULL = 0.4  # how far the hide goes to it
SAC = np.array([0x9c, 0x88, 0x64]) / 255  # the pale throat
GRAVE = np.array([0x26, 0x1f, 0x19]) / 255  # grave-earth, dried on
MAW = np.array([0x46, 0x1e, 0x1a]) / 255  # inside the mouth
EYE = np.array([0xb8, 0x96, 0x28]) / 255
FACING = 0.02  # how much the way a texel faces counts against its place (metres): the web's two sides are 4 mm apart
EYES = ((0.080, 0.3835, 0.4045), (-0.080, 0.3835, 0.4045))
EYE_R = 0.0175
MIDDLE = np.array([0.0, 0.292, 0.415])  # of the open mouth


def _find(cloud, tree, k):
    """What finds the generated colour at places on the body: the mean of the `k` points of the cloud nearest that face their way."""
    def found(p, n):
        d, i = tree.query(np.concatenate([p, n * FACING], 1), k=k)
        w = 1.0 / (d + 0.004)
        return (cloud['rgb'][i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    return found


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    names = np.array(sk.names)[surf.bone]
    web = m & (np.char.startswith(names, 'ray') | np.char.startswith(names, 'foot'))
    limb = m & (np.char.startswith(names, 'thigh') | np.char.startswith(names, 'shin'))
    trunk = m & ~web & ~limb
    cloud = mod.made_by.cloud()
    tree = cKDTree(np.concatenate([cloud['P'], cloud['N'] * FACING], 1))
    col, raw = np.zeros(p.shape), np.zeros(p.shape)
    for part, middle, k in ((trunk, HIDE, 6), (limb, HIDE, 22), (web, WEBS, 6)):  # (a leg's picture is far finer than the page: more points to a texel)
        c, r = page.worn(surf, _find(cloud, tree, k), middle, reach=0.12, share=0.5, knee=1.4, top=2.0, where=part)
        col += c
        raw += r
    col[limb] = matched(col[limb], cast(col[limb]), cast(col[trunk]), 0.8)
    col = page.toward(col, EARTH, DULL * (trunk | limb))
    grain = kit.noise(26, 5, 3)
    sac = trunk * tp.ramp(0.10, 0.55, _held(surf, sk, 'throat') + 0.25 * (grain - 0.5))
    col = page.mixed(col, page.toward(col, SAC, 1.0) * 1.45, 0.8 * sac)
    crust = _crust(surf, kit, trunk, web, limb, sac)
    col = page.mixed(col, GRAVE * (0.75 + 0.55 * kit.noise(60, 11, 3))[..., None], 0.8 * crust)
    maw = trunk * _within(p, n) * tp.ramp(0.32, 0.18, tp.luma(raw))
    col = page.mixed(col, MAW * (0.5 + 1.2 * tp.luma(raw))[..., None], 0.85 * maw)
    col *= page.shade(surf)
    for c in EYES:
        d = np.linalg.norm(p - np.asarray(c), axis=-1)
        col = col * (1.0 - 0.55 * trunk * tp.ramp(EYE_R * 1.75, EYE_R * 1.25, d))[..., None]
        col = page.mixed(col, EYE, trunk * tp.ramp(EYE_R * 1.12, EYE_R * 0.92, d))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)


def _held(surf, sk, bone):
    """How much of each texel the bone `bone` carries (its triangle's corners' weights, by their nearness)."""
    lod = surf.lod
    b = sk.index(bone)
    of = (lod['bw'] * (lod['bi'] == b)).sum(1)
    tree = cKDTree(lod['pos'])
    out = np.zeros(surf.mask.shape)
    d, i = tree.query(surf.pos[surf.mask], k=3)
    w = 1.0 / (d + 1e-3)
    out[surf.mask] = (of[i] * w).sum(1) / w.sum(1)
    return out


def _within(p, n):
    """Inside the mouth: between the lips and back of them, and facing its middle."""
    y, z = p[..., 1], p[..., 2]
    off = p - MIDDLE
    faces = (n * off).sum(-1) / np.maximum(np.linalg.norm(off, axis=-1), 1e-6)
    box = tp.ramp(0.515, 0.500, z) * tp.ramp(0.33, 0.35, z) * tp.ramp(0.256, 0.264, y) * tp.ramp(0.330, 0.320, y)
    box = box * tp.ramp(0.125, 0.110, np.abs(p[..., 0]))
    return box * tp.ramp(0.12, -0.18, faces)


def _crust(surf, kit, trunk, web, limb, sac):
    """Where grave-earth is caked, in clumps: the belly most, the webs about their hubs and under them, a little up the shins. The
    clumps are the noise standing over a level, and the level falls where more of it is wanted: so its edges are ragged everywhere."""
    p, n = surf.pos, surf.nrm
    clump = kit.noise(15, 3, 4)
    grit = kit.noise(48, 9, 2)
    rough = 0.72 * clump + 0.28 * grit
    belly = trunk * tp.ramp(0.05, -0.85, n[..., 1]) * tp.ramp(0.36, 0.25, p[..., 1]) * (1.0 - np.clip(1.25 * sac, 0, 1))
    under = web * tp.ramp(0.1, -0.5, n[..., 1])
    hub = web * tp.ramp(0.025, 0.080, p[..., 1])
    shin = limb * tp.ramp(0.24, 0.08, p[..., 1])
    want = np.clip(0.95 * belly + 0.80 * under + 0.60 * hub + 0.55 * shin + 0.34 * web, 0.0, 1.0)
    level = 0.80 - 0.62 * want
    return 0.84 * tp.ramp(level - 0.05, level + 0.09, rough) * tp.ramp(0.04, 0.16, want)

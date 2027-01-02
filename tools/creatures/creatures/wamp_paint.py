"""
The wamp's page (docs/creature_models/wamp.md): the textures Tripo AI painted on the trunk and on the leg it made, found again where their
points were laid (wamp_body.cloud), and brought together: the trunk came out a beige grey and the leg a dark red-brown, and both are
swung to one dull earth-brown, each keeping its own lights and darks, its warts and its wrinkles. The webs are a thin orange-brown, their
toes a little brighter than the skin between them; the loose sac of the throat is pale; grave-earth is caked dark on the belly and in
patches on the webs; the eyes are a flat yellow in a dark rim; the mouth is dark within. A paler line runs down its back, as its frames
have it. No glow.

Since 2026-12-28 it wears the generator's own pictures (wamp_wear.py, mends/wamp.py), its eyes lit a little as they came and no earth
caked on it, and of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import tripo_paint as tp

EARTH = np.array([0x74, 0x55, 0x39]) / 255  # the hide: a dull earth-brown
WEB = np.array([0x7c, 0x50, 0x30]) / 255  # the skin of the webs: a thin orange-brown
TOE = np.array([0x90, 0x5e, 0x38]) / 255  # and the toes that stretch it
SAC = np.array([0x9c, 0x88, 0x64]) / 255  # the pale throat
GRAVE = np.array([0x30, 0x27, 0x1f]) / 255  # grave-earth, dried on
MAW = np.array([0x46, 0x1e, 0x1a]) / 255  # inside the mouth
EYE = np.array([0xdc, 0xb4, 0x2c]) / 255
PULL = 0.78  # how far each hue goes to its part's own
FACING = 0.02  # how much the way a texel faces counts against its place (metres): the web's two sides are 4 mm apart
EYES = ((0.080, 0.3835, 0.4045), (-0.080, 0.3835, 0.4045))
EYE_R = 0.0175
MIDDLE = np.array([0.0, 0.292, 0.415])  # of the open mouth


def _found(surf, cloud, limb):
    """The generated colour at each texel: the mean of the points of the cloud nearest it that face its way, six of them on the trunk and
    the webs, and more on a leg's column (its picture is far finer than the page there, and would come out as a chequer)."""
    tree = cKDTree(np.concatenate([cloud['P'], cloud['N'] * FACING], 1))
    out = np.zeros(surf.pos.shape)
    for m, k in ((surf.mask & ~limb, 6), (limb, 22)):
        d, i = tree.query(np.concatenate([surf.pos[m], surf.nrm[m] * FACING], 1), k=k)
        w = 1.0 / (d + 0.004)
        out[m] = (cloud['rgb'][i] * w[..., None]).sum(1) / w.sum(1, keepdims=True)
    return out


def _toned(raw, m, to, spread=0.62):
    """A part's texels in one hue `to`, their own lights and darks kept about their middle one."""
    lum = tp.luma(raw)
    mid = max(float(np.median(lum[m])), 1e-3) if m.any() else 1.0
    return to * (1.0 - spread + spread * np.clip(lum / mid, 0.0, 2.1))[..., None]


def paint(surf, kit, skin, mod, sk):
    m, p, n = surf.mask, surf.pos, surf.nrm
    names = np.array(sk.names)[surf.bone]
    web = m & (np.char.startswith(names, 'ray') | np.char.startswith(names, 'foot'))
    limb = m & (np.char.startswith(names, 'thigh') | np.char.startswith(names, 'shin'))
    raw = _found(surf, mod.made_by.cloud(), limb)
    trunk = m & ~web & ~limb
    col = np.zeros(p.shape)
    strength = raw.max(-1) - raw.min(-1)
    for part, to in ((trunk, EARTH), (limb, EARTH)):
        tone = _toned(raw, part, to)
        col[part] = (raw + (tone - raw) * PULL)[part]
    mottle = tp.ramp(0.47, 0.58, kit.noise(17, 31, 3))  # (dark patches on the legs, as a frog's)
    col = col * (1.0 - 0.30 * mottle * limb)[..., None]
    toe = np.clip(tp.ramp(0.16, 0.34, strength) + tp.ramp(0.30, 0.45, tp.luma(raw)), 0.0, 1.0)  # (Tripo's toes are orange, the skin between them grey)
    skin_of = WEB + (TOE - WEB) * toe[..., None]
    low, high = np.quantile(tp.luma(raw)[web], (0.1, 0.9))
    tone = skin_of * (0.74 + 0.34 * tp.ramp(low, high, tp.luma(raw)))[..., None]
    col[web] = (raw + (tone - raw) * 0.92)[web]
    grain = kit.noise(26, 5, 3)
    sac = trunk * tp.ramp(0.10, 0.55, _held(surf, sk, 'throat') + 0.25 * (grain - 0.5))
    pale = SAC * (0.80 + 0.32 * grain)[..., None]
    col = col + (pale - col) * (0.80 * sac)[..., None]
    ridge = 0.010 + 0.008 * kit.noise(20, 7, 2)
    spine = trunk * tp.ramp(ridge, 0.3 * ridge, np.abs(p[..., 0])) * tp.ramp(0.35, 0.8, n[..., 1]) * tp.ramp(0.34, 0.27, p[..., 2])
    col = col * (1.0 + 0.20 * spine)[..., None]
    crust = _crust(surf, kit, trunk, web, limb, sac)
    clod = GRAVE * (0.75 + 0.55 * kit.noise(60, 11, 3))[..., None]
    col = col + (clod - col) * crust[..., None]
    maw = trunk * _within(p, n) * tp.ramp(0.32, 0.18, tp.luma(raw))
    col = col + (MAW * (0.5 + 1.2 * tp.luma(raw))[..., None] - col) * (0.85 * maw)[..., None]
    col *= (0.74 + 0.32 * surf.ao)[..., None]
    for c in EYES:
        d = np.linalg.norm(p - np.asarray(c), axis=-1)
        rim = trunk * tp.ramp(EYE_R * 1.75, EYE_R * 1.25, d)
        col = col * (1.0 - 0.55 * rim)[..., None]
        ball = trunk * tp.ramp(EYE_R * 1.12, EYE_R * 0.92, d)
        col = col + (EYE - col) * ball[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m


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
    box = tp.ramp(0.515, 0.500, z) * tp.ramp(0.33, 0.35, z) * tp.ramp(0.256, 0.264, y) * tp.ramp(0.330, 0.320, y) * tp.ramp(0.125, 0.110, np.abs(p[..., 0]))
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

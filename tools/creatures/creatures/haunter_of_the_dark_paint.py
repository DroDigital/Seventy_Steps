"""
The Haunter's skin (its sheet, docs/creature_models/haunter_of_the_dark.md), painted in code. The tale gives it no colour but black: "a
great spreading blur of denser blackness", "black wings", and the eye "burning". So the mass is a black deeper than the night it hangs
in, a faint oily sheen on its swells where light falls on it, a dull smoke-grey toward its ragged edge and up its tongues of smoke (the
shader smokes that edge away: data/creatureFx.ts SMOKE_EDGE); the wings a dull, charred black, their bones a shade less dark under the
web; and the eye's three lobes burning in the game's magenta, hottest at their hearts, a dark rim round each (the only light of it: the
glow, the palette's alpha).
"""

from __future__ import annotations

import numpy as np

import haunter_of_the_dark_clay as body
import haunter_of_the_dark_wings as wings

BLACK = np.array([0.018, 0.016, 0.022])  # its blackness
DEEPER = np.array([0.006, 0.005, 0.008])  # in its folds and under it
SHEEN = np.array([0.075, 0.07, 0.085])  # the oily sheen on its swells where they face up
SMOKE = np.array([0.11, 0.105, 0.11])  # its edge going to smoke
WEB = np.array([0.03, 0.026, 0.028])  # the wings' web: dull, charred black
WEBEDGE = np.array([0.075, 0.07, 0.07])  # the web fraying at its trailing edge
FINGER = np.array([0.055, 0.048, 0.05])  # the wings' bones under the web
SOCKET = np.array([0.0, 0.0, 0.0])  # round the eye
BURN = np.array([0.847, 0.0, 0.45])  # the game's magenta (#D80073)
HEART = np.array([1.0, 0.55, 0.82])  # each lobe's burning heart


def mix(a, b, t):
    return a + (b - a) * np.clip(t, 0, 1)[..., None]


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def _to_line(p, a, b):
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(np.einsum('...i,i->...', p - a, d) / float(d @ d), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * d), axis=-1), t


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    up = n[..., 1]
    names = np.array(sk.names)[surf.bone]
    swirl, fine = kit.noise(2.6, seed=19, octaves=3), kit.noise(22.0, seed=36, octaves=2)
    is_wing = np.char.startswith(names.astype(str), 'wing')
    is_eye = np.isin(names, list(wings.LOBES))
    smoky = np.isin(names, list(body.WISPS) + list(body.DRIPS))

    # 1. the mass: black, blacker in its folds and underneath, an oily sheen where its swells face up, grey going to smoke at its edge
    col = mix(BLACK, DEEPER, smooth(0.2, -0.8, up) * 0.7 + (1 - surf.ao) * 0.9)
    col = mix(col, SHEEN, 0.8 * smooth(0.35, 0.95, up) * smooth(0.45, 0.75, swirl) * surf.ao)
    col = mix(col, SHEEN * 0.7, 0.35 * smooth(0.6, 0.85, fine))
    far = np.linalg.norm(p - np.array(body.CORE), axis=-1)
    col = mix(col, SMOKE, 0.75 * smoky + 0.4 * smooth(1.0, 1.5, far) * (0.5 + swirl))

    # 2. the wings: dull charred black, the bones a shade paler, the web paling and fraying toward its trailing edge
    wbone = np.zeros(p.shape[:2], bool)
    edge = np.zeros(p.shape[:2])
    for s in 'LR':
        f = wings.side(s)
        lines = [(f(wings.SHOULDER), f(wings.ELBOW), 0.06), (f(wings.ELBOW), f(wings.WRIST), 0.05)] + [(f(wings.WRIST), f(k), 0.035) for k, _ in wings.FINGERS] + \
            [(f(k), f(t), 0.025) for k, t in wings.FINGERS]
        mine = is_wing & (np.sign(p[..., 0]) == (1 if s == 'L' else -1))
        for a, b, r in lines:
            wbone |= mine & (_to_line(p, a, b)[0] < r)
        tips = np.array([f(t) for _, t in wings.FINGERS])
        reach = np.linalg.norm(p - f(wings.WRIST), axis=-1) / np.max(np.linalg.norm(tips - f(wings.WRIST), axis=-1))
        edge = np.where(mine, reach, edge)
    web = mix(WEB, WEBEDGE, 0.7 * smooth(0.55, 1.05, edge) * (0.6 + 0.8 * fine)) * (0.85 + 0.3 * swirl)[..., None]
    col = np.where(is_wing[..., None], np.where(wbone[..., None], FINGER * (0.8 + 0.3 * smooth(-0.3, 0.8, up))[..., None], web), col)

    # 3. the eye: three lobes, each burning magenta, white-hot at its heart; black round them in their socket
    glow = np.zeros(surf.mask.shape)
    eye_at = wings.EYE
    rim = 1.3 * wings.SOCKET[1][0]
    sock = ~is_wing & ~is_eye & (np.linalg.norm(p - eye_at, axis=-1) < rim)
    col = np.where(sock[..., None], mix(col, SOCKET, smooth(rim, 0.6 * rim, np.linalg.norm(p - eye_at, axis=-1))), col)
    for name in wings.LOBES:
        at = wings.lobe_at(name)
        mine = names == name
        r = np.linalg.norm((p - at)[..., :2], axis=-1) / wings.LOBE_R[0]
        lobe = mix(HEART, BURN, smooth(0.15, 0.7, r)) * (0.9 + 0.2 * fine)[..., None]
        lobe = mix(lobe, BURN * 0.25, smooth(0.85, 1.1, r))
        col = np.where(mine[..., None], lobe, col)
        glow = np.where(mine, 0.98 - 0.45 * smooth(0.6, 1.1, r), glow)
    return np.clip(col, 0, 1) * surf.mask[..., None], glow * surf.mask

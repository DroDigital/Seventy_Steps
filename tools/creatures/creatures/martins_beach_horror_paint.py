"""
The Horror at Martin's Beach: its page (docs/creature_models/martins_beach_horror.md). The texture Tripo AI painted on the body it made
from the young's words ("its thick and scaly hide": a dark grey-teal, wet, the yellow teeth and the pale mouth's inside), found again on
the baked mesh. The hand changes: the two eyes Tripo gave it at the sides of the head painted over with the hide about them, and "its
single, deep-set eye" painted in the socket pressed into the middle of the brow (martins_beach_horror_body.py): a wet black ball, its
iris a dull sea-green "alight" with a dim light of its own (the sheet: "lit dimly from within"), the socket's rim darkened. The rope is
"the hempen line".

Since 2026-12-28 it wears the generator's own picture (mends/martins_beach_horror.py), and the eye in its brow is one of the generator's
own two (martins_beach_horror_wear.py). Of this page only the rope is seen; the rest is only what build.py lays on the undressed model,
and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

BALL = np.array([0.04, 0.05, 0.05])  # wet and black
IRIS = np.array([0.62, 0.7, 0.42])  # a dull sea-green, alight
PUPIL = np.array([0.02, 0.02, 0.02])
BALL_R = 0.17  # the eye's size (m)
IRIS_R = 0.1  # the iris's, about the socket's axis (m): it lies on the socket's floor, behind the eye's middle (BROW_N * 0.22 deep)


HEMP = np.array([0.50, 0.43, 0.32])  # the crown of a strand
TAR = np.array([0.13, 0.10, 0.07])  # and the dark the wet lies in, between two
LAY = 0.42  # how far along the rope one strand goes once round (m): three of them, laid as a hawser's are


def _hempen(pos, sk):
    """“the hempen line which was slowly, hideously, and relentlessly pulling them out to sea”: three strands laid round one another, each of many yarns, sodden."""
    bones = [sk.index(f'rope{i}') for i in range(1, 7)]
    heads = np.array([sk.head[b] for b in bones] + [sk.tail['rope6']], float)
    way = np.diff(heads, axis=0)
    long = np.linalg.norm(way, axis=1)
    t = np.stack([np.clip(((pos - heads[i]) @ way[i]) / long[i] ** 2, 0.0, 1.0) for i in range(6)])
    off = np.stack([pos - heads[i] - t[i][:, None] * way[i] for i in range(6)])
    of = np.linalg.norm(off, axis=2).argmin(0)
    some = np.arange(len(pos))
    along, d = np.concatenate([[0.0], np.cumsum(long)])[of] + t[of, some] * long[of], way[of] / long[of][:, None]
    u = np.cross(d, np.where(np.abs(d[:, 1:2]) < 0.9, [[0.0, 1.0, 0.0]], [[1.0, 0.0, 0.0]]))
    round_ = np.arctan2((off[of, some] * np.cross(d, u)).sum(1), (off[of, some] * u).sum(1)) / (2 * np.pi)
    lies = (round_ + along / LAY) * 3.0
    crown = np.abs(np.sin(np.pi * lies))
    yarn = 0.5 + 0.5 * np.sin(2 * np.pi * (round_ * 3.0 - along / LAY * 1.5) * 4.0)
    col = TAR + (HEMP - TAR) * (np.clip(crown * 1.25 - 0.12, 0.0, 1.0) ** 0.8 * (0.78 + 0.22 * yarn))[:, None]
    return col * (0.92 + 0.16 * np.sin(along * 5.0 + 1.3 * np.sin(along * 11.0)))[:, None]  # (sodden here, drier there)


def paint(surf, kit, skin_name, mod, sk):
    import martins_beach_horror_body as made_by
    body = made_by.made()
    m = surf.mask
    pos = surf.pos
    col = np.zeros(pos.shape)
    col[m] = body.colour(pos[m])
    for e in made_by.EYES:  # Tripo's two eyes: the hide above them laid over them, eased in at the lids
        e = np.asarray(e, float)
        d = np.hypot(pos[..., 1] - e[1], pos[..., 2] - e[2])
        over = m & (np.sign(pos[..., 0]) == np.sign(e[0])) & (np.abs(pos[..., 0]) > 0.4) & (d < 0.26)
        if over.any():
            hide = body.colour(pos[over] + [0.0, 0.34, -0.06])
            k = tp.ramp(0.26, 0.16, d[over])[..., None]
            col[over] = col[over] * (1 - k) + hide * k
    rope = m & np.isin(surf.bone, [sk.index(f'rope{i}') for i in range(1, 7)])
    if rope.any():
        col[rope] = _hempen(pos[rope], sk)
    col *= (0.8 + 0.25 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    eye = made_by.EYE
    n = made_by.BROW_N
    d = np.linalg.norm(pos - eye, axis=-1)
    ball = m & (d < BALL_R * 1.35) & ((pos - eye) @ n > -0.1)
    to = (pos - eye) / np.maximum(d[..., None], 1e-9)
    along = (pos - eye) @ n
    across = np.linalg.norm((pos - eye) - along[..., None] * n, axis=-1)  # how far off the socket's axis
    col = np.where(ball[..., None], BALL, col)
    iris = ball & (across < IRIS_R)  # (the socket's floor: the way the eye looks out of its brow)
    col = np.where(iris[..., None], IRIS * (0.6 + 0.4 * tp.ramp(IRIS_R, IRIS_R * 0.3, across))[..., None], col)
    slit = iris & (np.abs(((pos - eye) @ np.array([1.0, 0.0, 0.0]))) < 0.022)
    col = np.where(slit[..., None], PUPIL, col)
    glow = np.where(iris & ~slit, 0.5 * tp.ramp(IRIS_R, IRIS_R * 0.5, across), glow)  # alight, dimly, from within
    wet = ball & (to @ (n + [0.0, 0.5, 0.0]) / np.linalg.norm(n + [0.0, 0.5, 0.0]) > 0.96)
    col = np.where(wet[..., None], np.full(3, 0.8), col)
    rim = m & (d >= BALL_R * 1.35) & (d < BALL_R * 2.1)
    col = np.where(rim[..., None], col * (0.45 + 0.55 * tp.ramp(BALL_R * 1.35, BALL_R * 2.1, d))[..., None], col)
    return np.clip(col, 0, 1) * m[..., None], glow * m

"""
The Outsider's page (docs/creature_models/the_outsider.md): the tale's thing in the glass ("The Outsider"), "the putrid, dripping
eidolon", "in its eaten-away and bone-revealing outlines a leering, abhorrent travesty on the human shape; and in its moldy,
disintegrating apparel an unspeakable quality", "the glassy orbs"; and its painted frames, which agree: grey-green rot, the jacket and
trousers dark and mouldy, the shirt torn open on the ribs, the shoes dark. Remade 2026-12-10: the texture Tripo AI painted on the body
it made from the sheet's words, found again on the baked mesh: its rot, mould, wet and torn cloth kept, each hue swung toward the
sheet's grey-green (tripo_paint.kin: the flesh more than the cloth), the bone Tripo laid bare (the ribs, the brow, the cheekbones, the
teeth, the knuckles) kept a yellow-white, the pale skull's light held in so that it does not read as a lamp under the moon; the eyes
glassy and pale, deep in dark sockets, with nothing behind them; shaded by its occlusion. The whole page is brought to the frames' own
mean (`MATTER`, what its realm tone is measured on). Nothing keeps its own light.

Since 2026-12-28 it wears the generator's own picture (wear.py) as it came, the bone a pale yellow and the cloth a slate grey, and of
this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

BONE = np.array([0xc8, 0xc0, 0xa0]) / 255  # the bone showing through
GLASS = np.array([0xd8, 0xd6, 0xc4]) / 255  # "the glassy orbs"
HOLE = np.array([0x10, 0x0e, 0x0c]) / 255
MATTER = np.array([0.129, 0.143, 0.106])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0
HEAD = 0.75  # how much of the bare head's lightness about its mean is kept (Tripo made the skull pale: by the moon it read as a lamp)
FINGERS = ('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR')


def paint(surf, kit, skin_name, mod, sk):
    body = mod.made()
    m = surf.mask
    p, n = surf.pos, surf.nrm
    bone_of = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone_of, names)  # noqa: E731
    raw = np.zeros(m.shape + (3,))
    raw[m] = body.colour(p[m])
    lum = tp.luma(raw)
    head = is_('head', 'jaw') | (is_('neck') & (p[..., 1] > 1.45))
    flesh = head | is_(*FINGERS) | is_('foreL', 'foreR', 'shinL', 'shinR') | (is_('chest', 'spine') & (np.abs(p[..., 0]) < 0.11) & (p[..., 2] > 0.05))
    # the bone Tripo laid bare: pale and yellow, where it shows (the ribs, the face, the hands and the forearms)
    yellow = raw[..., 0] - raw[..., 2]
    bare = flesh * tp.ramp(0.36, 0.5, lum) * tp.ramp(0.05, 0.1, yellow)
    col = tp.kin(raw, pull=np.where(flesh, 0.75, 0.5), most=np.where(flesh, 0.11, 0.08), keep=bare)
    col = np.where(bare[..., None] > 0, col + (BONE * tp.luma(col)[..., None] / tp.luma(BONE) - col) * (0.5 * bare)[..., None], col)
    # the bare head's light held in about its mean
    hl = tp.luma(col)
    mean = hl[m & head].mean() if (m & head).any() else 0.0
    col = np.where(head[..., None], col * ((mean + (hl - mean) * HEAD) / np.maximum(hl, 1e-6))[..., None], col)
    col = eyes(col, surf, mod, head)
    col *= (0.8 + 0.26 * surf.ao + 0.04 * n[..., 1])[..., None]  # shade in the folds and the hollows, as a texture of its time carries
    level = tp.luma(col[m]).mean()
    col = col * (tp.luma(MATTER) * EXPOSURE / max(level, 1e-6))
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)


def eyes(col, surf, mod, head):
    """The glassy orbs, deep in their sockets: pale, with nothing behind them."""
    p = surf.pos
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.3, 1.0], axis=-1)
        sunk = head & (d < 0.03)
        col = np.where(sunk[..., None], col + (HOLE - col) * (0.8 * tp.ramp(0.03, 0.018, d))[..., None], col)
        col = np.where((head & (d < 0.014))[..., None], GLASS, col)
    return col

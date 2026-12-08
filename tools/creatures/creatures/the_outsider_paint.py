"""
The Outsider's page (docs/creature_models/the_outsider.md): the tale's thing in the glass ("The Outsider"), "the putrid, dripping
eidolon", "in its eaten-away and bone-revealing outlines a leering, abhorrent travesty on the human shape; and in its moldy,
disintegrating apparel an unspeakable quality", "the glassy orbs"; and its painted frames, which agree: grey-green rot, the jacket and
trousers dark and mouldy, the shirt torn open on the ribs, the shoes dark. Its flesh a grey-green going brown and black where it is
eaten, wet where it drips (darker, along the downward slopes), the bone showing yellow-white through it at the brow, the cheekbones,
the teeth (the lips gone), the ribs, the knuckles and the forearms' two bones. The cloth a dark grey-green wool, blotched with mould
and rotted through to the flesh in holes. The eyes glassy, pale, with nothing behind them. The whole page is brought to the frames' own
mean (`MATTER`, what its realm tone is measured on). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

FLESH = np.array([0x6e, 0x76, 0x5c]) / 255  # grey-green rot
ROT = np.array([0x3c, 0x34, 0x24]) / 255  # brown going black where it is eaten
WET = np.array([0x2a, 0x2c, 0x22]) / 255
BONE = np.array([0xc8, 0xc0, 0xa0]) / 255  # the bone showing through
CLOTH = np.array([0x38, 0x3e, 0x34]) / 255  # a dark grey-green wool
MOULD = np.array([0x6a, 0x74, 0x52]) / 255
SHIRT = np.array([0x5a, 0x56, 0x48]) / 255  # what was a shirt
SHOE = np.array([0x1c, 0x1a, 0x16]) / 255
GLASS = np.array([0xd8, 0xd6, 0xc4]) / 255  # "the glassy orbs"
HOLE = np.array([0x10, 0x0e, 0x0c]) / 255
MATTER = np.array([0.129, 0.143, 0.106])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 1.0


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def paint(surf, kit, skin_name, mod, sk):
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    S = mod.S
    fine = kit.noise(80.0, seed=7, octaves=1)
    low = kit.noise(4.0, seed=3)
    blot = kit.noise(14.0, seed=23, octaves=3)
    weave = kit.triplanar('Fabric030', 5.0)
    weave = (luma(weave) - luma(weave[surf.mask]).mean()) / (luma(weave[surf.mask]).std() + 1e-6)

    head = is_('head', 'jaw', 'neck')
    hands = is_('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR')
    feet = is_('footL', 'footR', 'toeL', 'toeR')
    J = mod.J
    wrist, elbow = np.array(J['wrist']), np.array(J['elbow'])
    # the bare forearm below the sleeve's rotted end (the left's at 0.55 of it, the right's at 0.4: the_outsider.clay)
    along = np.clip(((np.abs(x) - elbow[0]) / (wrist[0] - elbow[0])), 0, 1)
    bare_arm = is_('foreL') & (along > 0.57) | is_('foreR') & (along > 0.42)
    knee, ankle = np.array(J['knee']), np.array(J['ankle'])
    bare_shin = is_('shinL') & (y < 0.2) & (y > 0.11) | is_('shinR') & (y < 0.14) & (y > 0.11)  # the shins below the trousers' ragged ends
    chest_open = is_('chest', 'spine') & (z > 0.05) & (np.abs(x) < 0.11 * S) & (n[..., 2] > 0.3) & (y < 1.38 * S)  # the shirt torn open on the ribs
    flesh_at = head | hands | bare_arm | bare_shin | chest_open

    # the cloth: a dark wool, its weave coarse, blotched with mould, rotted through to the flesh in holes
    col = CLOTH * (0.9 + 0.07 * np.clip(weave, -2, 2)[..., None] + 0.12 * (low[..., None] - 0.5))
    col = mix(col, MOULD, 0.5 * smooth(0.62, 0.85, blot))
    shirt = is_('chest', 'spine') & (z > 0.04) & (np.abs(x) < 0.15 * S) & (np.abs(x) >= 0.11 * S) & (n[..., 2] > 0.2)
    col = np.where(shirt[..., None], SHIRT * (0.9 + 0.1 * fine[..., None]), col)
    col = np.where(is_('tailL', 'tailR', 'tailB')[..., None], col * (0.94 - 0.1 * smooth(0.0, -1.0, n[..., 1]))[..., None], col)
    holes = ~flesh_at & ~feet & (kit.noise(9.0, seed=61, octaves=2) > 0.74) & ~is_('tailL', 'tailR', 'tailB')
    col = np.where(feet[..., None], SHOE * (0.9 + 0.3 * smooth(0.3, 0.95, n[..., 1]))[..., None], col)
    col = flesh(col, surf, kit, mod, is_, flesh_at | holes, head, hands, chest_open, bare_arm, fine, blot)
    col = eyes(col, surf, mod, head)
    col *= (0.72 + 0.36 * surf.ao + 0.06 * n[..., 1])[..., None]

    used = surf.mask
    mean = luma(col[used]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def flesh(col, surf, kit, mod, is_, at, head, hands, chest_open, bare_arm, fine, blot):
    """The rotting flesh, eaten and wet, and the bone through it."""
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    hd = np.array(mod.J['head'])
    skin = mix(FLESH * (0.9 + 0.12 * fine[..., None]), ROT, 0.7 * smooth(0.5, 0.85, blot) + 0.4 * smooth(0.5, 1.0, 1 - surf.ao))
    skin = mix(skin, WET, 0.5 * smooth(-0.2, -0.8, n[..., 1]) * smooth(0.4, 0.7, kit.noise(30.0, seed=71)))  # wet where it drips, on the downward slopes
    col = np.where(at[..., None], skin, col)
    brow = head & (np.abs(y - (hd[1] + 0.085)) < 0.02) & (n[..., 2] > 0.5)
    cheek = head & (np.abs(np.abs(x) - 0.046) < 0.014) & (np.abs(y - (hd[1] + 0.035)) < 0.014) & (n[..., 2] > 0.3)
    teeth = is_('jaw', 'head') & (np.abs(y - np.array(mod.ANCHORS['mouth'][1])[1] - 0.01) < 0.008) & (np.abs(x) < 0.026) & (n[..., 2] > 0.5)
    ribs = chest_open & (0.5 + 0.5 * np.sin(y * 2 * np.pi / 0.05) > 0.55)
    knuckles = hands & (kit.noise(50.0, seed=13) > 0.66)
    bones2 = bare_arm & (kit.noise(24.0, seed=17) > 0.45)
    shown = brow | cheek | teeth | ribs | knuckles | bones2
    col = np.where(shown[..., None], BONE * (0.86 + 0.14 * fine[..., None]), col)
    gaps = teeth & (0.5 + 0.5 * np.sin(x * 2 * np.pi / 0.008) > 0.8)
    col = np.where(gaps[..., None], HOLE, col)
    return col


def eyes(col, surf, mod, head):
    """The glassy orbs, deep in their sockets: pale, with nothing behind them."""
    p = surf.pos
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.3, 1.0], axis=-1)
        col = np.where((head & (d < 0.028))[..., None], mix(col, HOLE, smooth(0.028, 0.016, d)), col)
        col = np.where((head & (d < 0.011))[..., None], GLASS, col)
    return col

"""
The Hound's page (docs/creature_models/the_hound.md): painted in code after its frames, which are the authority (canonLooks false): a
dog stripped near to the bone, its hide the dry tan of old bone, paler where it faces up and the light finds the bones under it, dark
in the gaps it is drawn into between the ribs, along the spine's knuckles and in the sockets; the "web-wings" a dull mauve-brown, their
bones darker and the web's fold darker toward its trailing edge; the dark band about the throat and its jade; the fangs "ensanguined",
ivory reddened at the gums; the claws dark horn. The "phosphorescent sockets": a green light deep in each, the one thing that keeps its
own light (the frames' glint, data/reviewedLook.ts). The rest is brought to the frames' own mean (`MATTER`, what its realm tone is
measured on).
"""

from __future__ import annotations

import numpy as np

import the_hound as body

BONE = np.array([0xb6, 0xa5, 0x84]) / 255  # dry tan of old bone, as the frames paint the hide drawn over it
SHADE = np.array([0x6e, 0x5c, 0x46]) / 255
GAP = np.array([0x3a, 0x26, 0x22]) / 255  # where the hide is drawn in between the ribs: a dark, faintly red brown
WEB = np.array([0x86, 0x60, 0x5a]) / 255  # the web: a dull mauve-brown, thin
WEBD = np.array([0x4e, 0x36, 0x34]) / 255
FINGER = np.array([0x5c, 0x48, 0x3c]) / 255
BAND = np.array([0x24, 0x1d, 0x16]) / 255
JADE = np.array([0x4c, 0x70, 0x56]) / 255  # "the green jade amulet": dull, carved; no light of its own
SOCKET = np.array([0x10, 0x0c, 0x0a]) / 255
GLINT = np.array([0x2b, 0xff, 0xa0]) / 255  # the sockets' phosphorescence (REVIEWED_GLINT)
FANG = np.array([0xd8, 0xcc, 0xae]) / 255
GORE = np.array([0x6e, 0x1c, 0x16]) / 255
HORN = np.array([0x2a, 0x22, 0x1c]) / 255
NOSE = np.array([0x1e, 0x16, 0x14]) / 255
MATTER = np.array([0.378, 0.319, 0.26])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)


def luma(c):
    return c @ np.array([0.2126, 0.7152, 0.0722])


def mix(a, b, t):
    t = np.clip(t, 0, 1)
    return a + (b - a) * (t[..., None] if np.ndim(t) == 2 else t)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def _to_line(p, a, b):
    """Each point's distance to the segment a-b, and how far along it (0..1)."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return np.linalg.norm(p - (a + t[..., None] * d), axis=-1), t


def _wings(p, bone, sk):
    """Which texels are the wings' bones (their arms and fingers, as thin tubes) and which their web, and how far toward the web's trailing edge."""
    is_bone = np.zeros(p.shape[:2], bool)
    web = np.zeros(p.shape[:2], bool)
    edge = np.zeros(p.shape[:2])
    for s in 'LR':
        f = (lambda q: np.asarray(q, float)) if s == 'L' else (lambda q: np.asarray(body.mx(q), float))
        root, elb, wrist = f(body.WROOT), f(body.WELB), f(body.WWRIST)
        lines = [(root, elb, 0.024, 0.02), (elb, wrist, 0.02, 0.015)] + [(wrist, f(t), 0.013, 0.006) for t in body.TIPS]
        mine = np.isin(bone, [f'wing{s}{k}' for k in range(1, 6)]) | (np.isin(bone, ['chest', 'spine']) & (np.sign(p[..., 0]) == (1 if s == 'L' else -1)) & (p[..., 1] > 1.0))
        near = np.zeros(p.shape[:2], bool)
        for a, b, ra, rb in lines:
            d, t = _to_line(p, a, b)
            near |= d < ra + (rb - ra) * t
        is_bone |= mine & near
        web |= mine & ~near
        tips = np.array([f(t) for t in body.TIPS])
        reach = np.linalg.norm(p - wrist, axis=-1) / np.max(np.linalg.norm(tips - wrist, axis=-1))
        edge = np.where(mine, np.maximum(edge, reach), edge)
    return is_bone, web, edge


def paint(surf, kit, skin, mod, sk):
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    up = n[..., 1]
    bone = np.array(sk.names)[surf.bone]
    is_ = lambda *names: np.isin(bone, names)  # noqa: E731
    low = kit.noise(6.0, seed=3)
    grain = kit.noise(60.0, seed=5, octaves=2)

    # 1. the hide over the bone: tan, paler where it faces up and where a bone stands under it, darker in every hollow
    col = mix(SHADE, BONE, 0.35 + 0.5 * smooth(-0.5, 0.7, up) + 0.15 * (low - 0.5))
    col *= (0.62 + 0.46 * surf.ao)[..., None]
    crack = luma(kit.triplanar('Bark008', 3.0))
    crack = (crack - crack[surf.mask].mean()) / (crack[surf.mask].std() + 1e-6)
    col *= (1.0 + 0.07 * np.clip(crack, -2.5, 2.0) + 0.06 * (grain - 0.5))[..., None]

    # 2. the gaps between the ribs, the hide drawn in: dark, a faint red in them
    ribs = is_('chest') & (np.abs(x) > 0.1) & (np.abs(y - 0.79) < 0.11)
    for zc in (0.08, 0.14, 0.2, 0.26, 0.32):
        g = ribs & (np.abs(z - zc) < 0.013)
        col = np.where(g[..., None], mix(col, GAP, 0.85 * smooth(0.013, 0.004, np.abs(z - zc))), col)
    knuckle = is_('chest', 'spine') & (np.abs(x) < 0.03) & (up > 0.5) & (np.sin(z * np.pi / 0.07) > 0.6)  # the spine's knuckles: pale over a dark seam
    col = np.where(knuckle[..., None], mix(col, BONE * 1.08, 0.5), col)

    # 3. the wings: their bones darker, the web mauve-brown, its fold darkening toward the trailing edge, thin veins along the fingers
    wbone, web, edge = _wings(p, bone, sk)
    vein = np.abs(np.sin((np.arctan2(z, np.abs(x) - 0.4)) * 18.0)) < 0.08
    webcol = mix(WEB, WEBD, 0.25 + 0.55 * smooth(0.45, 1.0, edge) + 0.2 * (low - 0.5)) * (0.9 + 0.2 * grain)[..., None]
    webcol = np.where((vein & (edge > 0.25))[..., None], webcol * 0.82, webcol)
    col = np.where(web[..., None], webcol, col)
    col = np.where(wbone[..., None], FINGER * (0.85 + 0.3 * smooth(-0.3, 0.8, up))[..., None], col)

    # 4. the band at the throat and the jade on it
    d, t = _to_line(p, (0.0, 0.995, 0.5), (0.0, 1.025, 0.545))
    band = is_('neck') & (t > 0.0) & (t < 1.0) & (d > 0.065)
    col = np.where(band[..., None], BAND * (0.8 + 0.4 * grain)[..., None], col)
    jade = is_('amulet')
    carve = np.sin(x * 260.0) * np.sin(y * 220.0) > 0.3  # (the carving of the crouching hound catches the light)
    col = np.where(jade[..., None], JADE * np.where(carve, 1.18, 0.86)[..., None], col)

    # 5. the paws' claws and the hind feet's: dark horn at the toes' ends
    paws = is_('pawL', 'pawR') & (z > 0.53) & (y < 0.03)
    feet = is_('footL', 'footR') & (z > -0.44) & (y < 0.026)
    col = np.where((paws | feet)[..., None], HORN, col)
    thumbs = wbone & (np.linalg.norm(p - np.where((x > 0)[..., None], body.WWRIST, body.mx(body.WWRIST)), axis=-1) > 0.05) & (y > 1.55) & (np.abs(x) < 0.52)
    col = np.where(thumbs[..., None], HORN, col)

    # 6. the skull: the nose dark, the fangs ivory reddened at the gums, the sockets black
    nose = np.linalg.norm(p - np.array([0.0, 1.064, 1.0]), axis=-1)
    col = np.where((is_('head') & (nose < 0.026))[..., None], mix(NOSE, col, smooth(0.016, 0.026, nose)), col)
    lip = (is_('head') & (y < 1.055) & (y > 1.035) & (z > 0.8)) | (is_('jaw') & (y > 1.02) & (z > 0.76))
    tooth = lip & (np.sin(z * 2 * np.pi / 0.03) > 0.0)
    col = np.where(lip[..., None], GORE, col)
    col = np.where(tooth[..., None], mix(FANG, GORE, 0.25 * smooth(0.035, 0.0, np.abs(y - 1.045))), col)
    ears = is_('earL', 'earR')
    col = np.where((ears & (n[..., 2] > 0.3))[..., None], col * 0.58, col)  # the ear's hollow

    kept = surf.mask & ~jade & ~band
    col = np.where(kept[..., None], col * (MATTER / np.maximum(col[kept].mean(0), 1e-3)), col)

    # 7. the sockets, and the green light in their depths
    glow = np.zeros(surf.mask.shape)
    for name in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[name][1])
        r = np.linalg.norm(p - e, axis=-1)
        sock = is_('head') & (r < 0.034)
        col = np.where(sock[..., None], mix(SOCKET, col, smooth(0.022, 0.034, r)), col)
        lit = sock & ((r < 0.016) | (r <= r[surf.mask & is_('head')].min() + 1e-9))
        col = np.where(lit[..., None], mix(GLINT, GLINT * 0.55, smooth(0.006, 0.016, r)), col)
        glow = np.where(lit, 0.95 - 0.35 * smooth(0.006, 0.016, r), glow)
    return np.clip(col, 0, 1) * surf.mask[..., None], glow * surf.mask

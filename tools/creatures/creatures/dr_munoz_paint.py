"""
Dr Muñoz's page (docs/creature_models/dr_munoz.md): the tale's physician, "clad in somewhat formal dress of perfect cut and fit", with
"a short iron-grey full beard" and "an old-fashioned pince-nez", his "lividly inclined complexion" ("Cool Air"); the painted frames' grey
three-piece suit and wild grey hair. A worsted of mid grey, the coat open in a V over a darker waistcoat, the shirt white at the collar and
cuffs, a black tie; black shoes. His face and hands pale, livid in the hollows and at the fingertips, never an anomaly hue; the eyes full
and dark under the pince-nez's two rims. What is his apparatus: a canister of dull steel and its two lines, rimed white, the brass of the
nozzle and the cock, the hose's black rubber; the knife's steel and ebony. Rime where the cold leaves him: on the beard, at the cuffs.
The whole page is brought to the frames' own mean (`MATTER`, what his realm tone is measured on). Nothing keeps its own light.
"""

from __future__ import annotations

import numpy as np

SUIT = np.array([0x6c, 0x6a, 0x66]) / 255  # a mid-grey worsted
VEST = np.array([0x4a, 0x48, 0x46]) / 255  # the waistcoat, darker
SHIRT = np.array([0xd8, 0xd6, 0xce]) / 255
TIE = np.array([0x1a, 0x19, 0x1b]) / 255
SHOE = np.array([0x16, 0x14, 0x13]) / 255
SKIN = np.array([0xb8, 0xb2, 0xa8]) / 255  # pale, a corpse's held by the cold
LIVID = np.array([0x8a, 0x86, 0x8c]) / 255  # livid in the hollows and at the ends: grey-mauve, never violet
HAIR = np.array([0xc2, 0xc0, 0xb8]) / 255  # iron-grey going white
HAIRD = np.array([0x6e, 0x6c, 0x68]) / 255
EYE = np.array([0x2a, 0x24, 0x22]) / 255  # "the full, dark eyes"
RIM = np.array([0x30, 0x2c, 0x26]) / 255  # the pince-nez's rims
GLASS = np.array([0xc8, 0xce, 0xd0]) / 255
RIME = np.array([0xe6, 0xec, 0xee]) / 255
STEEL = np.array([0x5e, 0x62, 0x64]) / 255
BRASS = np.array([0x9a, 0x7a, 0x3e]) / 255
RUBBER = np.array([0x22, 0x20, 0x1e]) / 255
EBONY = np.array([0x1c, 0x16, 0x12]) / 255
EDGE = np.array([0xb4, 0xb6, 0xb2]) / 255
MOUTH = np.array([0x2a, 0x1c, 0x1e]) / 255
MATTER = np.array([0.394, 0.391, 0.384])  # the painted frames' mean (src/data/reviewedLook.ts REVIEWED_MATTER)
EXPOSURE = 0.98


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
    weave = kit.triplanar('Fabric030', 6.0)
    weave = (luma(weave) - luma(weave[surf.mask]).mean()) / (luma(weave[surf.mask]).std() + 1e-6)

    gear = is_('knife', 'nozzle', 'hose1', 'hose2')
    head = is_('head', 'jaw', 'neck')
    hands = is_('handL', 'handR', 'f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR')
    feet = is_('footL', 'footR', 'toeL', 'toeR') | (is_('shinL', 'shinR') & (y < 0.1))
    can = is_('hips') & (np.linalg.norm((p - mod.CAN)[..., [0, 2]], axis=-1) < mod.CAN_R + 0.012) & (np.abs(y - mod.CAN[1]) < mod.CAN_H / 2 + 0.03)
    lines = is_('hips', 'spine', 'chest') & ~can & (x > 0.1) & (z > 0.05) & (y > mod.CAN[1] + 0.05) & (n[..., 2] > -0.2) & _near_lines(p, mod)

    # the suit: a worsted, its weave fine, its folds darker; the trousers a shade darker than the coat
    col = SUIT * (0.92 + 0.05 * np.clip(weave, -2, 2)[..., None] + 0.08 * (low[..., None] - 0.5))
    trousers = is_('thighL', 'thighR', 'shinL', 'shinR')
    col = np.where(trousers[..., None], col * 0.9, col)
    crease = trousers & (np.abs(x - np.sign(x) * mod.J['knee'][0]) < 0.006) & (z > 0) & (n[..., 2] > 0.5)  # the trousers' pressed crease
    col = np.where(crease[..., None], col * 1.15, col)
    # the coat's front: open in a V from the button at the waist to the collar, the lapels along it
    front = is_('spine', 'chest', 'hips') & (z > 0.03) & (n[..., 2] > 0.2)
    button = 0.985 * S
    half = np.clip((y - button) * 0.27, 0, None)
    vee = front & (np.abs(x) < half) & (y > button)
    lapel = front & (np.abs(np.abs(x) - half) < 0.016) & (y > button + 0.04) & (y < 1.39 * S)
    col = np.where(vee[..., None], VEST * (0.95 + 0.08 * fine[..., None]), col)
    for k in range(4):  # the waistcoat's buttons
        at = button + 0.03 + k * 0.05
        col = np.where((vee & (np.abs(x) < 0.007) & (np.abs(y - at) < 0.006))[..., None], VEST * 0.45, col)
    shirt = vee & (np.abs(x) < np.clip((y - 1.2 * S) * 0.35, 0, None))
    col = np.where(shirt[..., None], SHIRT * (0.92 + 0.06 * fine[..., None]), col)
    tie = shirt & (np.abs(x) < 0.011 + 0.004 * smooth(1.33 * S, 1.37 * S, y))
    col = np.where(tie[..., None], TIE, col)
    col = np.where(lapel[..., None], col * 0.82, col)
    col = np.where((front & (np.abs(x) < 0.008) & (np.abs(y - button) < 0.008))[..., None], SUIT * 0.35, col)  # the coat's button
    collar = is_('neck', 'chest') & (y > 1.4 * S) & (y < 1.47 * S) & (n[..., 1] < 0.7)
    col = np.where(collar[..., None], SHIRT * 0.95, col)
    skirt = is_('skirtL', 'skirtR', 'skirtB')
    col = np.where(skirt[..., None], col * (0.96 - 0.08 * smooth(0.0, -1.0, n[..., 1]))[..., None], col)
    cuff = is_('foreL', 'foreR') & (np.abs(x) > 0.38 * S)  # the shirt's cuffs below the sleeves
    col = np.where(cuff[..., None], SHIRT * 0.9, col)

    col = np.where(feet[..., None], SHOE * (0.9 + 0.3 * smooth(0.3, 0.95, n[..., 1]))[..., None], col)
    col = skin(col, surf, kit, mod, is_, head, hands, fine)
    col = apparatus(col, surf, kit, mod, is_, can, lines, fine, low)
    col = blade(col, surf, mod, is_, fine)
    col *= (0.72 + 0.36 * surf.ao + 0.06 * n[..., 1])[..., None]

    used = surf.mask & ~gear
    mean = luma(col[used]).mean()
    col = col * (luma(MATTER) * EXPOSURE / max(mean, 1e-6))
    return np.clip(col, 0, 1) * surf.mask[..., None], np.zeros(surf.mask.shape)


def _near_lines(p, mod):
    """Texels near either of the two lines' paths (dr_munoz._gear_clay), by their distance to it."""
    S = mod.S
    best = np.full(p.shape[:2], 9.0)
    top = mod.CAN + [0.0, mod.CAN_H / 2 + 0.01, 0.0]
    for dx in (-0.012, 0.016):
        pts = [top + [dx, 0, 0], np.array((0.2 * S, 1.08 * S, 0.115 * S)) + [dx, 0, 0], np.array((0.17 * S, 1.27 * S, 0.132 * S)) + [dx * 0.8, 0, 0],
               np.array((0.15 * S, 1.4 * S, 0.07 * S)) + [dx * 0.6, 0, 0]]
        for a, b in zip(pts, pts[1:]):
            ab = b - a
            t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
            best = np.minimum(best, np.linalg.norm(p - (a + t[..., None] * ab), axis=-1))
    return best < 0.016


def skin(col, surf, kit, mod, is_, head, hands, fine):
    """The face and the hands, pale and livid; the hair and beard iron-grey, rimed; the eyes, the pince-nez, the mouth."""
    p, n = surf.pos, surf.nrm
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    S = mod.S
    hd = np.array(mod.J['head'])
    collar_top = 1.47 * S
    face = head & (y > collar_top)
    hair = is_('head') & (((y > hd[1] + 0.085) & ~((z > 0.06) & (y < hd[1] + 0.1))) | ((z < -0.03) & (y > hd[1] - 0.02)) | ((np.abs(x) > 0.07) & (y > hd[1] + 0.03)))
    beard = (is_('jaw') | (is_('head') & (np.abs(x) > 0.045) & (y < hd[1] + 0.035) & (z > -0.02))) & (y < hd[1] + 0.04)
    pale = mix(SKIN * (0.95 + 0.08 * fine[..., None]), LIVID, 0.35 * kit.noise(20.0, seed=31)[..., None] + 0.4 * smooth(0.5, 1.0, 1 - surf.ao)[..., None])
    col = np.where((face | hands)[..., None], pale, col)
    tips = is_('f1L', 'f2L', 'thL', 'f1R', 'f2R', 'thR')
    col = np.where(tips[..., None], mix(col, LIVID, 0.45), col)  # livid at the fingertips
    grey = mix(HAIRD, HAIR, smooth(0.25, 0.75, kit.noise(60.0, seed=19, octaves=2)))
    col = np.where((face & hair)[..., None], grey, col)
    col = np.where((face & beard & ~hair)[..., None], mix(grey * 0.92, RIME, 0.25 * (fine > 0.6)[..., None]), col)  # the beard, rimed
    for k in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[k][1])
        d = np.linalg.norm((p - e) * [1.0, 1.35, 1.0], axis=-1)
        col = np.where((face & (d < 0.026))[..., None], mix(col, LIVID * 0.6, smooth(0.026, 0.012, d)), col)  # the hollows about the eyes
        col = np.where((face & (d < 0.0105))[..., None], EYE, col)
        ring = face & (np.abs(d - 0.0155) < 0.0024) & (n[..., 2] > 0.3)  # the pince-nez's rim
        col = np.where(ring[..., None], RIM, col)
        col = np.where((face & (np.linalg.norm(p - e - [0.004, 0.006, 0.008], axis=-1) < 0.0035))[..., None], GLASS, col)  # a glint on its glass
    bridge = face & (np.abs(x) < 0.012) & (np.abs(y - mod.ANCHORS['eyeL'][1][1]) < 0.003) & (z > 0.07)
    col = np.where(bridge[..., None], RIM, col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    lips = face & (np.abs(y - mouth[1] - 0.012) < 0.004) & (np.abs(x) < 0.02) & (n[..., 2] > 0.4)
    col = np.where(lips[..., None], MOUTH, col)
    brows = face & (np.abs(y - (mod.ANCHORS['eyeL'][1][1] + 0.022)) < 0.005) & (np.abs(np.abs(x) - 0.03) < 0.018) & (n[..., 2] > 0.3)
    col = np.where(brows[..., None], HAIR * 0.9, col)
    return col


def apparatus(col, surf, kit, mod, is_, can, lines, fine, low):
    """The canister of dull steel, banded and rimed; its two lines rimed white; the cock's brass; the nozzle's brass and the hose's rubber."""
    p, n = surf.pos, surf.nrm
    y = p[..., 1]
    frost = kit.noise(40.0, seed=41, octaves=2)
    steel = mix(STEEL * (0.85 + 0.3 * fine[..., None]), RIME, 0.55 * smooth(0.35, 0.7, frost)[..., None])
    band = can & ((np.abs(y - (mod.CAN[1] + 0.06)) < 0.006) | (np.abs(y - (mod.CAN[1] - 0.06)) < 0.006))
    col = np.where(can[..., None], np.where(band[..., None], STEEL * 0.6, steel), col)
    cock = can & (np.linalg.norm(p - mod.COCK, axis=-1) < 0.024)
    col = np.where(cock[..., None], BRASS * (0.8 + 0.3 * fine[..., None]), col)
    col = np.where(lines[..., None], mix(STEEL, RIME, 0.4 + 0.5 * smooth(0.3, 0.7, frost)[..., None]), col)
    col = np.where(is_('nozzle')[..., None], BRASS * (0.75 + 0.4 * smooth(0.2, 0.9, n[..., 1]) + 0.1 * fine)[..., None], col)
    hose = is_('hose1', 'hose2')
    col = np.where(hose[..., None], RUBBER * (0.9 + 0.3 * (((y * 140.0) % 1.0) < 0.3))[..., None], col)
    return col


def blade(col, surf, mod, is_, fine):
    """The amputating knife: a bright narrow blade, its edge brighter, a steel bolster and an ebony grip."""
    p = surf.pos
    knife = is_('knife')
    u = (p - mod.GRIP) @ mod._ACROSS
    v = (p - mod.GRIP) @ mod._ALONG
    steel = mix(STEEL * 1.3 * (0.9 + 0.2 * fine[..., None]), EDGE, smooth(0.0, -0.006, v))
    col = np.where((knife & (u > 0.05))[..., None], steel, col)
    col = np.where((knife & (u > 0.036) & (u <= 0.05))[..., None], STEEL, col)
    col = np.where((knife & (u <= 0.036))[..., None], EBONY * (0.9 + 0.3 * fine[..., None]), col)
    return col

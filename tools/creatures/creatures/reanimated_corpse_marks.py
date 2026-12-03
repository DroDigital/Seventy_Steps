"""
The reanimated corpse's marks, painted in code over its colours (reanimated_corpse_paint.py): the stitched seam at the neck's root,
the smock torn down the front over a stitched cut and soaked dark from it, West's bandage, the face (sunken sockets, grey eyes,
dark lips, a stubbled jaw, the brows), the cropped hair thinning at the crown, veins under grey skin, grave earth on the hands and
the feet and in the smock's back, the frayed hems, mud at the knees. Every mark is placed by the body's own measures (its rest
pose), none mirrored: the seam dips on the left, the tear runs right of the middle.
"""

from __future__ import annotations

from math import tau

import numpy as np

from reanimated_corpse_paint import CAKED, EARTH, EYE, HAIR, LIVID, RAW, SKIN, STAIN, THREAD, along, mix, smooth


def SPECIAL(r, surf, mod):
    """Texels kept as they are when the page is brought to the painted frames' mean: the eyes."""
    p = surf.pos
    out = np.zeros(surf.mask.shape, bool)
    for name in ('eyeL', 'eyeR'):
        out |= np.linalg.norm(p - np.array(mod.ANCHORS[name][1]), axis=-1) < 0.011
    return out & r['head']


def mark(col, surf, kit, mod, sk, r):
    p, n = surf.pos, surf.nrm
    is_, J = r['is_'], mod.J
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    fine = kit.noise(70.0, seed=21, octaves=1)

    # the seam where the head was sewn on: a raw ring at the neck's root, lower on the left, crossed by black stitches
    seam_y = 1.452 - 0.02 * smooth(-0.04, 0.07, x)
    around = np.arctan2(x, z)
    ring = is_('neck', 'chest', 'clavL', 'clavR') & (np.abs(y - seam_y) < 0.016) & (np.hypot(x, z + 0.012) < 0.095)  # (round the neck, not along the shoulders)
    col = np.where(ring[..., None], mix(col, RAW * (0.8 + 0.3 * fine[..., None]), 0.85 * smooth(0.016, 0.004, np.abs(y - seam_y))), col)
    stitch = ring & (np.abs(y - seam_y) < 0.012) & ((around * 26 / tau) % 1.0 < 0.3)
    col = np.where(stitch[..., None], THREAD, col)

    # the smock torn down its front, right of the middle, over a stitched cut; the cloth soaked dark from it, and the stain run down
    mid = -0.034 + 0.016 * np.sin(y * 11.0)
    front = (n[..., 2] > 0.15) & (z > 0.02)
    tear = r['smock'] & front & (y > 0.98) & (y < 1.36) & (np.abs(x - mid) < 0.014 + 0.008 * fine)
    col = np.where(tear[..., None], mix(SKIN * 0.6, LIVID, 0.5), col)  # the chest beneath
    cut = tear & (np.abs(x - mid) < 0.004)
    col = np.where(cut[..., None], CAKED * 1.2, col)
    across = np.min([np.abs(y - h - 0.35 * (x - mid)) for h in (1.03, 1.1, 1.2, 1.25, 1.33)], axis=0)  # a few crude sutures across it (a ladder of them read as a zip)
    col = np.where((tear & (np.abs(x - mid) < 0.011) & (across < 0.0035))[..., None], THREAD, col)
    edge = r['smock'] & front & (y > 0.96) & (y < 1.38) & (np.abs(np.abs(x - mid) - 0.018) < 0.005) & ~tear
    col = np.where(edge[..., None], col * 0.5, col)
    soak = kit.noise(9.0, seed=31, octaves=3)  # (a blotch from the breastbone to the belly, rust flecked lighter, as painted: the rest of the smock its pale grey)
    fleck = kit.noise(45.0, seed=33, octaves=2)
    wet = r['smock'] & front & (np.abs(x) < 0.05 + 0.07 * soak) & (y > 0.95 + 0.1 * soak) & (y < 1.37) & ~tear
    rust = mix(STAIN * (0.85 + 0.6 * fleck[..., None]), CAKED, smooth(0.045, 0.012, np.abs(x - mid)))
    col = np.where(wet[..., None], mix(col, rust, 0.75), col)
    drips = r['smock'] & front & (np.abs(((x - mid) * 31.0) % 1.0 - 0.5) < 0.12) & (np.abs(x - mid) < 0.07) & (y < 1.0) & (y > 0.8 + 0.14 * soak)
    col = np.where(drips[..., None], mix(col, STAIN * 0.8, 0.6), col)

    # the skin in the collar's opening, raw at its rim
    col = np.where(r['vee'][..., None], mix(SKIN * 0.8, LIVID, 0.35 + 0.3 * fine[..., None]), col)

    # veins standing under the grey skin of the forearms, the hands and the neck
    vein = np.abs(kit.noise(8.0, seed=41, octaves=2) - 0.5)
    veined = r['skin'] & is_('foreL', 'foreR', 'handL', 'handR', 'neck', 'armL', 'armR')
    col = np.where((veined & (vein < 0.016))[..., None], mix(col, np.array([0.2, 0.22, 0.27]), 0.55), col)

    # West's bandage: linen wound about the forearm, stained rust where the needle went in
    bandage = r['bandage']
    wound = np.arctan2(z - J['elbow'][2], x - J['elbow'][0])
    wrap = ((r['fore'] * 9.0 + wound / tau * 1.6) % 1.0) < 0.14
    col = np.where((bandage & wrap)[..., None], col * 0.72, col)
    rust = bandage & (np.abs(r['fore'] - 0.3) < 0.07) & (n[..., 0] < 0.1) & (kit.noise(30.0, seed=43, octaves=1) > 0.42)
    col = np.where(rust[..., None], mix(col, STAIN, 0.75), col)

    # grave earth: on the fingers and under the nails, in the creases of the palms, on the soles and the toes, in the smock's back
    digits = is_(*[d + s for d in ('th', 'f1', 'f2') for s in 'LR'])
    dirt = kit.noise(26.0, seed=51, octaves=2)
    col = np.where((digits & (dirt > 0.38))[..., None], mix(col, EARTH, 0.75), col)
    palms = is_('handL', 'handR') & (dirt > 0.55)
    col = np.where(palms[..., None], mix(col, EARTH, 0.5), col)
    sole = is_('footL', 'footR', 'toeL', 'toeR') & ((n[..., 1] < -0.3) | (y < 0.015) | (dirt > 0.62))
    col = np.where(sole[..., None], mix(col, EARTH, 0.8), col)
    for s, sign in (('L', 1), ('R', -1)):  # the nails, dark at the tips
        for d in ('f1', 'f2', 'th'):
            a, b = (np.array(v) * [sign, 1, 1] for v in J[d])
            tip = is_(d + s) & (along(p, a, b) > 0.82)
            col = np.where(tip[..., None], mix(col, EARTH * 0.6, 0.7), col)
    back = r['smock'] & (n[..., 2] < -0.35) & (kit.noise(4.0, seed=53, octaves=3) > 0.56)
    col = np.where(back[..., None], mix(col, EARTH, 0.45), col)

    # frayed hems: the sleeves (the torn one the more), the smock's tails; mud at the knees and on the trouser cuffs
    sleeve_edge = r['skin'] & is_('armL', 'armR')
    near = np.zeros(surf.mask.shape, bool)
    for s, share in (('L', 0.2), ('R', 0.5)):
        sign = 1 if s == 'L' else -1
        t = along(p, np.array(J['shoulder']) * [sign, 1, 1], np.array(J['elbow']) * [sign, 1, 1])
        near |= is_('arm' + s) & (np.abs(t - share) < (0.06 if s == 'L' else 0.035))
    col = np.where((r['smock'] & near)[..., None], col * 0.62, col)
    col = np.where((sleeve_edge & near & (fine > 0.6))[..., None], col * 0.7, col)
    hem = is_('tailF', 'tailB') & (y < 0.7)
    col = np.where(hem[..., None], mix(col, EARTH, 0.35 + 0.3 * fine[..., None]), col)
    knees = r['trousers'] & is_('shinL', 'shinR', 'thighL', 'thighR') & (np.abs(y - 0.49) < 0.07) & (n[..., 2] > 0.2) & (dirt > 0.35)
    col = np.where(knees[..., None], mix(col, EARTH, 0.55), col)
    for s, cuff in (('L', 0.24), ('R', 0.115)):
        roll = r['trousers'] & is_('shin' + s) & (y < cuff + 0.05)
        col = np.where(roll[..., None], col * (1.18 if s == 'L' else 0.8) * (0.85 + 0.3 * fine[..., None]), col)  # (the left rolled up shows its lining)

    # the face: grey, sockets sunk dark, small grey eyes, dark lips, the jaw stubbled, the brows
    face = (r['head'] | is_('jaw')) & ~r['hair']
    col = np.where(face[..., None], mix(col, np.array([0.42, 0.4, 0.38]) * (0.7 + 0.5 * fine[..., None]), 0.45), col)
    for name in ('eyeL', 'eyeR'):
        e = np.array(mod.ANCHORS[name][1])
        d = np.linalg.norm((p - e) * [1.0, 1.25, 1.0], axis=-1)
        col = np.where((r['head'] & (d < 0.034))[..., None], mix(col, LIVID * 0.45, smooth(0.034, 0.014, d)), col)
        col = np.where((r['head'] & (d < 0.011))[..., None], EYE, col)
        col = np.where((r['head'] & (d < 0.0045))[..., None], EYE * 0.35, col)
        brow = r['head'] & (np.abs(y - (e[1] + 0.024)) < 0.006) & (np.abs(x - e[0]) < 0.02) & (n[..., 2] > 0.3)
        col = np.where(brow[..., None], HAIR, col)
    mouth = np.array(mod.ANCHORS['mouth'][1])
    lips = (r['head'] | is_('jaw')) & (np.abs(y - (mouth[1] + 0.012)) < 0.009) & (np.abs(x) < 0.03) & (n[..., 2] > 0.4)
    col = np.where(lips[..., None], mix(col, LIVID * 0.55, 0.8), col)
    slit = lips & (np.abs(y - (mouth[1] + 0.012)) < 0.0035)
    col = np.where(slit[..., None], THREAD, col)
    stubble = (is_('jaw') | (r['head'] & (y < mouth[1] + 0.04) & (z > 0.02))) & ~lips
    col = np.where(stubble[..., None], mix(col, HAIR, 0.22 + 0.3 * (fine[..., None] > 0.45)), col)  # (the lower face darker, as painted)

    # the hair cropped close, thinning over the crown
    crown = r['head'] & (n[..., 1] > 0.7) & (y > 1.7)  # the scalp bare over the crown, a stubble of hair on it
    col = np.where(crown[..., None], mix(col, HAIR, 0.3 * fine[..., None]), col)
    return col

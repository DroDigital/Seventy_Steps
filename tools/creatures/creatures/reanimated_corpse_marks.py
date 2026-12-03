"""
The reanimated corpse's marks, painted in code over its colours (reanimated_corpse_paint.py), each what the tale says of Halsey's
body once it was brought back ("Herbert West—Reanimator", II, VI): the blood of what it "clawed to death" and "maimed" on its hands
and up its forearms, about its mouth and its chin ("sometimes it had been hungry"; its face fouled until "the monster's face was
cleaned"), and soaked down the smock's front where the painted frames have their long stain; "the nauseous eyes" staring from
sunken, bruised sockets, the whites yellowed; the brow battered and split from the walls of the padded cell it "beat its head
against" for sixteen years; the lips drawn back from the teeth of the "carnivorous thing that gnawed"; the dressing on the wound of
the bullet that stopped it ("They dressed its wound"). And what the frames give it: the smock torn down its front, the frayed hems,
the cropped hair thinning at the crown, dirt on its soles and at its knees. Every mark is placed by the body's own measures (its rest
pose), none mirrored.
"""

from __future__ import annotations

from math import tau

import numpy as np

from reanimated_corpse_paint import BLOOD, BRUISE, EARTH, EYE, FRESH, GREY, HAIR, IRIS, SKIN, STAIN, TEETH, THREAD, along, mix, smooth


def mark(col, surf, kit, mod, sk, r):
    p, n = surf.pos, surf.nrm
    is_, J = r['is_'], mod.J
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    fine = kit.noise(70.0, seed=21, octaves=1)
    blot = kit.noise(14.0, seed=23, octaves=3)

    # the smock torn open down its front, right of the middle, wide and ragged, the white chest beneath it streaked with blood; the
    # cloth soaked from the breastbone to the belly (a narrow dark tear read as a necktie in the game)
    mid = -0.034 + 0.016 * np.sin(y * 11.0)
    front = (n[..., 2] > 0.15) & (z > 0.02)
    gape = (0.034 + 0.012 * np.sin(y * 23.0) + 0.012 * fine) * smooth(0.98, 1.1, y) * smooth(1.37, 1.28, y)
    tear = r['smock'] & front & (np.abs(x - mid) < gape)
    col = np.where(tear[..., None], mix(SKIN * 0.88, BLOOD, 0.55 * (blot[..., None] > 0.55)), col)
    edge = r['smock'] & front & (np.abs(np.abs(x - mid) - gape - 0.004) < 0.004) & (gape > 0.01) & ~tear
    col = np.where(edge[..., None], col * 0.6, col)
    soak = kit.noise(9.0, seed=31, octaves=3)
    fleck = kit.noise(45.0, seed=33, octaves=2)
    wet = r['smock'] & front & (np.abs(x) < 0.05 + 0.07 * soak) & (y > 0.95 + 0.1 * soak) & (y < 1.37) & ~tear
    col = np.where(wet[..., None], mix(col, STAIN * (0.75 + 0.6 * fleck[..., None]), 0.8), col)
    drips = r['smock'] & front & (np.abs(((x - mid) * 31.0) % 1.0 - 0.5) < 0.12) & (np.abs(x - mid) < 0.07) & (y < 1.0) & (y > 0.8 + 0.14 * soak)
    col = np.where(drips[..., None], mix(col, STAIN * 0.8, 0.6), col)

    # the white of the collar's opening, blood run down into it from the chin
    run = r['vee'] & (np.abs(x + 0.004 + 0.01 * np.sin(y * 40.0)) < 0.012 + 0.01 * blot)
    col = np.where(r['vee'][..., None], mix(col, GREY, 0.15), col)
    col = np.where(run[..., None], mix(col, BLOOD, 0.75), col)

    # the hands bloody to the wrists, the nails black with it; spattered up the forearms
    hands = is_('handL', 'handR', *[d + s for d in ('th', 'f1', 'f2') for s in 'LR'])
    col = np.where(hands[..., None], mix(col, BLOOD * (0.8 + 0.4 * fine[..., None]), 0.35 + 0.45 * (blot[..., None] > 0.5)), col)
    for s, sign in (('L', 1), ('R', -1)):
        wrist, elbow = np.array(J['wrist']) * [sign, 1, 1], np.array(J['elbow']) * [sign, 1, 1]
        up = along(p, wrist, elbow)
        spat = is_('fore' + s) & (kit.noise(34.0, seed=61 if s == 'L' else 63, octaves=2) > 0.5 + 0.5 * up)
        col = np.where(spat[..., None], mix(col, BLOOD, 0.7), col)
        for d in ('f1', 'f2', 'th'):
            a, b = (np.array(v) * [sign, 1, 1] for v in J[d])
            tip = is_(d + s) & (along(p, a, b) > 0.78)
            col = np.where(tip[..., None], THREAD, col)

    # the soles and the toes dark with what it has walked in; the smock's back and the knees dirty
    dirt = kit.noise(26.0, seed=51, octaves=2)
    feet = is_('footL', 'footR', 'toeL', 'toeR')
    col = np.where(feet[..., None], mix(col, EARTH, 0.3 + 0.3 * dirt[..., None]), col)  # (bare white feet read as shoes)
    sole = feet & ((n[..., 1] < -0.3) | (y < 0.015) | (dirt > 0.62))
    col = np.where(sole[..., None], mix(col, EARTH, 0.8), col)
    back = r['smock'] & (n[..., 2] < -0.35) & (kit.noise(4.0, seed=53, octaves=3) > 0.6)
    col = np.where(back[..., None], mix(col, EARTH, 0.35), col)
    knees = r['trousers'] & is_('shinL', 'shinR', 'thighL', 'thighR') & (np.abs(y - 0.49) < 0.07) & (n[..., 2] > 0.2) & (dirt > 0.35)
    col = np.where(knees[..., None], mix(col, EARTH, 0.55), col)

    # the dressing about the left upper arm, wound round and dark at its middle where the bullet went in
    dressing = r['dressing']
    shoulder = np.array(J['shoulder'])
    turn = np.arctan2(z - shoulder[2], x - shoulder[0])
    wrap = ((r['upper'] * 11.0 + turn / tau * 1.6) % 1.0) < 0.14
    col = np.where((dressing & wrap)[..., None], col * 0.74, col)
    hole = dressing & (np.abs(r['upper'] - 0.43) < 0.07) & (n[..., 2] > -0.2) & (kit.noise(30.0, seed=43, octaves=1) > 0.38)
    col = np.where(hole[..., None], mix(col, STAIN * 0.8, 0.8), col)

    # frayed hems: the sleeves (the torn one the more), the smock's tails; the trouser cuffs
    near = np.zeros(surf.mask.shape, bool)
    for s, share in (('L', 0.2), ('R', 0.5)):
        sign = 1 if s == 'L' else -1
        t = along(p, np.array(J['shoulder']) * [sign, 1, 1], np.array(J['elbow']) * [sign, 1, 1])
        near |= is_('arm' + s) & (np.abs(t - share) < (0.06 if s == 'L' else 0.035))
    col = np.where((r['smock'] & near)[..., None], col * 0.62, col)
    hem = is_('tailF', 'tailB') & (y < 0.7)
    col = np.where(hem[..., None], mix(col, EARTH, 0.3 + 0.3 * fine[..., None]), col)
    for s, cuff in (('L', 0.24), ('R', 0.115)):
        roll = r['trousers'] & is_('shin' + s) & (y < cuff + 0.05)
        col = np.where(roll[..., None], col * (1.18 if s == 'L' else 0.8) * (0.85 + 0.3 * fine[..., None]), col)  # (the left rolled up shows its lining)
    return face(col, surf, kit, mod, r, fine, blot)


def face(col, surf, kit, mod, r, fine, blot):
    """A learned old man's face on it, gaunt, white, fouled: sunken bruised sockets, staring yellowed eyes, the battered brow, hollow
    cheeks, the lips drawn back from the teeth, blood about the mouth and down the chin."""
    p, n = surf.pos, surf.nrm
    is_ = r['is_']
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    head = r['head'] | is_('jaw')
    skin = head & ~r['hair']
    eyes = [np.array(mod.ANCHORS[k][1]) for k in ('eyeL', 'eyeR')]
    cheek = skin & (np.abs(np.abs(x) - 0.047) < 0.02) & (np.abs(y - (eyes[0][1] - 0.05)) < 0.02) & (z > 0.04)
    col = np.where(cheek[..., None], mix(col, GREY * 0.8, 0.45 * smooth(0.02, 0.0, np.abs(np.abs(x) - 0.047))), col)
    for e in eyes:
        d = np.linalg.norm((p - e) * [1.0, 1.3, 1.0], axis=-1)
        col = np.where((r['head'] & (d < 0.034))[..., None], mix(col, BRUISE * 0.55, smooth(0.034, 0.012, d)), col)  # sunk and bruised
        white = r['head'] & (d < 0.0125)
        col = np.where(white[..., None], EYE * (0.9 + 0.15 * fine[..., None]), col)  # staring: white all round
        col = np.where((white & (np.abs(d - 0.011) < 0.0016))[..., None], mix(EYE, BLOOD, 0.6), col)  # (reddened at the rims)
        col = np.where((r['head'] & (np.linalg.norm(p - e - [0.0, 0.0, 0.006], axis=-1) < 0.0042))[..., None], IRIS, col)
        brow = r['head'] & (np.abs(y - (e[1] + 0.026)) < 0.005) & (np.abs(x - e[0]) < 0.018) & (n[..., 2] > 0.3) & (fine > 0.3)
        col = np.where(brow[..., None], HAIR, col)
    # the brow battered on the walls of a padded cell: bruised across, the skin split
    top = eyes[0][1] + 0.05
    beaten = skin & (np.abs(y - top) < 0.022 + 0.01 * blot) & (np.abs(x) < 0.06) & (n[..., 2] > 0.35)
    col = np.where(beaten[..., None], mix(col, BRUISE, 0.55 + 0.25 * fine[..., None]), col)
    split = beaten & (np.abs(y - top - 0.004 - 0.006 * np.sin(x * 90.0)) < 0.0035) & (np.abs(x) < 0.04)
    col = np.where(split[..., None], BLOOD * 0.8, col)
    # the mouth: thin lips drawn back, the teeth between, the blood about it and down the chin
    mouth = np.array(mod.ANCHORS['mouth'][1])
    line = mouth[1] + 0.012
    lips = head & (np.abs(y - line) < 0.011) & (np.abs(x) < 0.032) & (n[..., 2] > 0.35)
    col = np.where(lips[..., None], mix(col, BRUISE * 0.6, 0.7), col)
    teeth = lips & (np.abs(y - line) < 0.0055) & (np.abs(x) < 0.024)
    col = np.where(teeth[..., None], TEETH * (0.75 + 0.35 * (((x * 260.0) % 1.0) > 0.2)[..., None]), col)
    col = np.where((teeth & (np.abs(y - line) < 0.0012))[..., None], THREAD, col)
    smear = skin & ~teeth & (z > 0.02) & (y < line + 0.012) & (y > line - 0.07) & (np.abs(x) < 0.03 + 0.03 * blot) & (blot > 0.3)
    col = np.where(smear[..., None], mix(col, mix(BLOOD, FRESH, fine), 0.7), col)
    # the hair cropped close, thinning over the crown
    crown = r['head'] & (n[..., 1] > 0.7) & (y > 1.7)
    col = np.where(crown[..., None], mix(col, HAIR, 0.3 * fine[..., None]), col)
    return col

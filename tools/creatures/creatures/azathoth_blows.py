"""
Azathoth's fourteen blows as he does them (docs/creature_models/azathoth.md: "nothing it does is aimed at the investigator"). The whirl gives out
the light; the ropes go down through the floor, and it is under your feet that they come up; his domes swell and break; his mouths mutter, and all
of them breathe in at once. What the drums, the flutes and the thirteen dancers do is theirs (src/render/courtPlays.ts), and it shakes him.
Frames are data/attacks.ts': what strikes is on the game's own frame.
"""

from __future__ import annotations

import numpy as np

import azathoth_rig as rig_
from azathoth_seethe import ALL_AT, D, FAR, K, L, LIES, MOUTH_AT, MOUTHS, R, ROPES, SHUT, Seethe, TAU, held, smooth

FEELERS = [k for k in range(len(rig_.LOW))]
RISERS = [k for k in range(len(rig_.LOW), ROPES)]
WHIRL = rig_.crown_place(rig_.HOLLOW)


def _rays(name, n, first, last, arc, spun, stutter=0.0):
    """The hollow draws itself in and fills with light; it looks out, and goes round, and does not know that anything is there."""
    a = Seethe(name, n)
    a.light(0.55, 8, 0.6 * first, first - 8, first - 2).swell(-0.20, K, 10, 0.8 * first, first - 8, first + 4, push=3.0)
    a.gape(SHUT, None, 14, 0.7 * first, first - 4, first + 12, late=2.0 * np.arange(MOUTHS)).swell(-0.08, L, 14, 0.8 * first, first - 6, first + 8, late=10 * FAR[L])
    a.lean((-10.0, -0.16 * arc[1] + 0.16 * arc[0], 0.0), 8, 0.85 * first, first - 4, first + 10, move=(0.0, 0.5, -0.6))
    a.light(2.0, first - 10, first, last - 4, last + 30).open(1.35, 0.4 * first, first, last, last + 40)
    a.swell(0.15, K, first - 6, first + 6, last, last + 40, late=1.5 * np.arange(9)).lean((5.0, 0.0, 0.0), first - 5, first + 8, last - 4, last + 44, move=(0.0, 0.7, 0.6))
    along = np.clip((a.f - first) / (last - first), 0, 1)
    if stutter:  # (it goes by fits)
        along = along + stutter * np.sin(TAU * 4 * along) / (TAU * 4)
    went = (arc[0] + (arc[1] - arc[0]) * along - 0.5 * (arc[0] + arc[1])) * 0.34 * held(a.f, first - 30, first, last, last + 46)
    a.c['crown_rot'][:, 1] += went
    a.c['core_rot'][:, 1] += 0.12 * went
    a.gape(8.0, None, first, first + 16, last, last + 44, late=3.0 * np.arange(MOUTHS)).spun(spun, 0.4 * first, first, last, last + 40)
    shake = held(a.f, first - 2, first + 4, last - 6, last + 10)
    a.c['push'] += (0.10 * shake[:, None] * np.sin(TAU * a.f[:, None] / 7.0 + 9.0 * ALL_AT[:, 0]))[:, :, None] * [0.0, 1.0, 0.0]
    for i, k in enumerate(RISERS):  # what stands about it is blown back from the light, and quakes in it
        root = rig_.rope_line(k)[0]
        away = (root - WHIRL) * [1.0, 0.2, 1.0]
        away = away / np.linalg.norm(away) - [0.0, 0.0, 0.55]
        p = np.array([root + away * r + [0.0, y, 0.0] for r, y in ((2.6, 2.6), (6.4, 4.4), (10.4, 4.2), (13.4, 2.4))])
        a.rope(k, p, 0.5 * first + 3 * i, first + 4, last + 4 * i, last + 56, late=4.0)
        a.c['rope'][:, k] += (shake[:, None] * np.arange(4) * 0.12)[:, :, None] * np.sin(TAU * a.f / 9.0 + i)[:, None, None] * [1.0, 0.6, 0.4]
    a.mark(snd_whirl=[int(0.25 * first)], snd_light=[first], snd_dim=[last])
    return a


def blind_rays():
    return _rays('blind_rays', 276, 96, 196, (0.0, 72.0), 3)


def chaos_rays():
    return _rays('chaos_rays', 310, 100, 225, (60.0, -35.0), -4, stutter=0.8)


def rift_tentacles():
    """The ropes stand up all round him, and go down through the floor."""
    a = Seethe('rift_tentacles', 174)
    a.swell(0.10, L, 6, 40, 60, 80, late=8 * FAR[L]).lean((-6.0, 0.0, 3.0), 6, 50, 60, 84).lean((7.0, 0.0, -2.0), 62, 80, 120, 168)
    who = FEELERS + [8, 9]
    for i, k in enumerate(who):
        line = rig_.rope_line(k)
        b = np.degrees(np.arctan2(line[1, 0], line[1, 2]))
        r0 = np.hypot(line[0, 0], line[0, 2])
        d, side = rig_.way(b), rig_.way(b + 90.0) * (1.0 if i % 2 else -1.0)
        lag = (5 * i) % 9
        base = line[0]
        up = np.array([base + d * 1.8 + [0, 3.4, 0], base + d * 3.0 + side * 1.2 + [0, 7.4, 0], base + d * 5.6 + side * 0.4 + [0, 10.4, 0], base + d * 8.8 - side * 0.8 + [0, 9.6, 0]])
        far = max(r0 + 4.5, 15.2)
        down = np.array([base + d * 2.2 + [0, 2.6, 0], d * (far - 1.6) + [0, 5.4, 0], d * far + [0, 0.2, 0], d * (far + 0.4) + [0, -7.0, 0]])
        a.rope(k, up, 8 + lag, 48 + lag, 104, 118, late=3.0, bed=0.8)  # (let go of while the other holds it)
        a.rope(k, down, 60 + 0.5 * lag, 74 + 0.5 * lag, 136 + lag, 162 + lag, late=1.2, bed=-1.0)
    a.jolt(78, 0.8).surge(80, 0.10, long=34).gape(9.0, None, 60, 80, 130, 160, late=1.5 * np.arange(MOUTHS))
    pump = held(a.f, 84, 96, 126, 146)[:, None]  # (they are fed down, a length at a time)
    a.c['push'][:, R, 1] += 0.35 * pump * np.sin(TAU * a.f[:, None] / 16.0 + np.arange(12))
    return a.mark(snd_ropes=[10], snd_down=[76], snd_gnaw=[110])


def _dirge(name, n, at, hard):
    """The flutes swell, and it is through him that the sound comes: he sinks under it, and it runs out of him."""
    a = Seethe(name, n)
    a.swell(-0.17 * hard, L, 0.15 * at, 0.85 * at, at - 1, at + 9, late=6 * (1 - FAR[L]) * at / 48).lean((5.0 * hard, 0.0, 0.0), 0.1 * at, 0.8 * at, at - 1, at + 8, move=(0.0, -0.8 * hard, 0.0))
    a.gape(SHUT + 4, None, 0.1 * at, 0.7 * at, at - 2, at + 5).surge(at - 3, 0.36 * hard, speed=0.75, long=26, push=6.5, out=1.5).jolt(at, 1.15 * hard)
    a.gape(10.0, None, at, at + 8, min(at + 12, n - 14), min(at + 34, n - 7), late=np.linalg.norm(MOUTH_AT, axis=1) * 0.3)
    a.light(0.75, at - 6, at + 2, at + 6, min(at + 30, n - 2))
    return a.mark(snd_flute=[at], snd_shudder=[at])


def dance():
    """The thirteen step, and as each foot comes down the lobe that is toward it gets up."""
    a = Seethe('dance', 97)
    angle = np.arctan2(ALL_AT[:, 0], ALL_AT[:, 2])
    for i in range(13):
        b = TAU * (i + 0.5) / 13
        near = np.exp(-(np.angle(np.exp(1j * (angle - b))) / 0.42) ** 2) * np.clip(FAR * 1.4, 0.25, 1.0)
        t = 10 + 5.4 * i
        e = (np.sin(np.pi * np.clip((a.f - t) / 18.0, 0, 1)) ** 2 * a.let())[:, None] * near[None]
        a.c['S'] += 0.26 * e
        a.c['push'][:, :, 1] += 2.6 * e
    sway = held(a.f, 4, 20, 78, 95)
    a.c['crown_rot'][:, 2] += 6.0 * sway * np.sin(TAU * a.f / 36.0)
    a.c['crown_rot'][:, 0] += 4.0 * sway * np.cos(TAU * a.f / 36.0) - 4.0 * sway
    for i, k in enumerate(RISERS):
        a.c['rope'][:, k, :, 0] += (sway[:, None] * np.sin(TAU * (a.f[:, None] - 4 * np.arange(4)) / 36.0 + 0.4 * i)) * np.arange(4) * 0.8
    a.jolt(46, 0.5)
    return a.mark(snd_bubble=[14, 60])


def drumbeat():
    """Two drums by the way in, and he is a skin that sounds with them."""
    a = Seethe('drumbeat', 91)
    a.swell(-0.08, slice(None), 4, 18, 21, 26).gape(SHUT + 6, None, 4, 18, 70, 88)
    for t, hard in ((22, 0.7), (44, 1.35), (66, 0.65)):
        a.jolt(t, hard, frm=(0.0, 0.0, 22.0), speed=2.2, period=20.0, dies=10.0)
    a.lean((-3.0, 0.0, 0.0), 40, 45, 48, 70)
    return a.mark(snd_drum=[22, 44, 66], snd_shudder=[44])


def seethe():
    """"Blasphemes and bubbles": the domes swell till they cannot, and break, and it goes over the court."""
    a = Seethe('seethe', 85)
    order = np.array([6.0, 2.0, 0.0, 4.0])
    a.swell(0.42, D, 2, 36, 38, 43, late=order * 0.5, push=1.5).swell(-0.42, D, 38, 44, 54, 82, late=order * 0.5, push=2.5)
    a.swell(0.15, L, 6, 38, 41, 54, late=7 * FAR[L]).swell(0.12, K, 8, 38, 40, 56)
    quake = held(a.f, 18, 34, 38, 44)
    a.c['S'][:, D] += 0.04 * quake[:, None] * np.sin(TAU * a.f[:, None] / 5.0 + np.arange(4))
    a.jolt(40, 1.0, frm=(1.0, 0.0, -6.0)).gape(6.0, None, 20, 38, 50, 78, late=np.arange(MOUTHS) % 3 * 2.0)
    a.lean((-5.0, 0.0, 0.0), 4, 36, 39, 50, move=(0.0, 0.7, 0.0))
    return a.mark(snd_bubble=[4], snd_burst=[38, 42])


def miasma():
    """All his mouths mutter, and what the court is full of comes out of them."""
    a = Seethe('miasma', 95)
    late = np.array([0, 3, 1, 5, 7, 4, 8, 2], float)
    a.gape(SHUT, None, 2, 14, 18, 28, late=late * 0.5).swell(0.17, L, 6, 34, 42, 78, late=6 * FAR[L]).gulp(range(MOUTHS), 12, 36, 42, 50, amount=0.38, late=late * 0.5)
    a.gape(15.0, None, 26, 42, 66, 90, late=late * 0.6).mutter(range(MOUTHS), 40, 88, wide=8.0)
    a.swell(-0.16, L, 44, 60, 68, 92, late=5 * FAR[L]).lean((4.0, 0.0, 0.0), 42, 58, 66, 92, move=(0.0, -0.6, 0.0))
    a.light(0.08, 10, 40, 66, 90)
    return a.mark(snd_mutter=[20], snd_breath=[44])


def rift_cascade():
    """It goes out from the middle of him in swells; his edge goes down through the floor, and comes up out of it."""
    a = Seethe('rift_cascade', 245)
    for t, hard in ((4, 0.14), (26, 0.18), (48, 0.24)):
        a.surge(t, hard, speed=0.42, long=30, push=6.0)
    a.gape(4.0, None, 20, 70, 180, 230, late=2.0 * np.arange(MOUTHS)).lean((-7.0, 6.0, 0.0), 10, 60, 74, 92, move=(0.0, 0.9, 0.0)).lean((5.0, -3.0, 0.0), 78, 92, 150, 220)
    order = 1.5 * (np.arange(12) * 5 % 12)
    down = a.env(70, 84, 160, 184, late=order * 0.4)
    a.c['push'][:, R] += down[:, :, None] * (np.array([0.0, -1.9, 0.0]))
    a.c['S'][:, R] -= 0.30 * down
    a.swell(0.55, R, 160, 176, 186, 236, late=order, push=2.2)
    for i in range(6):
        a.surge(98 + 22 * i, 0.09, frm=ALL_AT[R][(5 * i) % 12], speed=0.6, long=26)
    a.jolt(84, 0.9).jolt(164, 0.9, frm=(0, 0, 14))
    for i, k in enumerate(FEELERS):
        lift = np.array([[0, 0.6, 0], [0, 2.0, 0], [0, 3.0, 0], [0, 3.6, 0]]) + LIES[k]
        a.rope(k, lift, 150 + 4 * i, 172 + 4 * i, 184 + 3 * i, 232)
    return a.mark(snd_bubble=[6, 30, 52], snd_down=[84], snd_burst=[164])


def maelstrom():
    """The middle of everything draws it in: every mouth wide, the light gone out of the whirl, and the whirl gone deep."""
    a = Seethe('maelstrom', 127, home=False)
    a.gape(SHUT, None, 0, 12, 20, 30, late=0.8 * np.arange(MOUTHS)).gape(17.0, None, 22, 38, late=0.8 * np.arange(MOUTHS))
    a.light(0.02, 6, 34).open(1.9, 14, 40).spun(-5, 16, 44, 200, 201)
    a.swell(0.10, L, 0, 14, 20, 36).swell(-0.13, L, 22, 44, late=8 * FAR[L]).swell(-0.12, K, 24, 46)
    e = a.env(24, 46, late=6 * FAR)
    a.c['push'] -= (e * np.clip(FAR, 0.2, 1.0) * 1.3)[:, :, None] * np.array([1.0, 0.0, 1.0]) * ALL_AT / np.maximum(np.linalg.norm(ALL_AT[:, [0, 2]], axis=1), 1.0)[:, None]
    a.lean((9.0, 0.0, 0.0), 20, 44, move=(0.0, -0.9, 0.8))
    drag = held(a.f, 34, 46, 300, 301)
    a.c['S'] += (0.05 * drag[:, None] * np.sin(TAU * a.f[:, None] / 22.0 + 4.0 * FAR)) * 1.0
    a.c['swallow'] += 0.26 * drag[:, None] * np.sin(TAU * a.f[:, None] / 22.0 - 0.6 * np.arange(MOUTHS))
    a.c['gape'] += 3.0 * drag[:, None] * np.sin(TAU * a.f[:, None] / 11.0 + np.arange(MOUTHS))
    for i, k in enumerate(FEELERS):
        d = LIES[k] * [1.0, 0.0, 1.0]
        d = d / np.linalg.norm(d, axis=1)[:, None]
        p = d * np.array([13.0, 14.6, 12.4, 9.4])[:, None] + np.array([5.0, 2.4, 4.6, 7.6])[:, None] * [0.0, 1.0, 0.0]
        a.rope(k, p, 20 + 2 * i, 52 + 2 * i, late=3.0)
        a.c['rope'][:, k] += (drag[:, None] * np.arange(4) * 0.16 * np.sin(TAU * (a.f[:, None] - 3 * np.arange(4)) / 13.0 + i))[:, :, None] * [0.6, 1.0, 0.6]
    for i, k in enumerate(RISERS):
        root = rig_.rope_line(k)[0]
        p = np.array([root + rig_.AXIS * 3.4 + (root - WHIRL) * 0.35, root + rig_.AXIS * 6.6 + (root - WHIRL) * 0.15, WHIRL + rig_.AXIS * 7.0 + (root - WHIRL) * 0.45, WHIRL + rig_.AXIS * 4.2 + (root - WHIRL) * 0.12])
        a.rope(k, p, 18 + 2 * i, 50 + 2 * i, late=3.0)
        a.c['rope'][:, k] += (drag[:, None] * np.arange(4) * 0.14 * np.sin(TAU * (a.f[:, None] - 3 * np.arange(4)) / 12.0 + i))[:, :, None]
    return a.mark(snd_whirl=[8], snd_draw=[34])


def maelstrom_burst(before):
    """They shut."""
    a = Seethe('maelstrom_burst', 66).after(before, 9)
    a.gape(SHUT - 3, None, 1, 7, 16, 44, late=0.3 * np.arange(MOUTHS)).swell(-0.14, slice(None), 0, 7, 8, 13).surge(9, 0.33, speed=1.6, long=22, push=6.5, out=3.0)
    a.swell(0.32, R, 9, 13, 18, 44, push=4.0).swell(0.20, K, 9, 13, 18, 46).light(1.8, 7, 11, 15, 40).open(1.0, 6, 12).jolt(12, 1.4, speed=1.6)
    a.lean((-10.0, 0.0, 0.0), 7, 12, 18, 50, move=(0.0, 0.9, 0.0))
    for i, k in enumerate(range(ROPES)):
        away = LIES[k] - [0.0, 0.0, 0.0]
        a.rope(k, away + LIES[k] * [0.12, 0.0, 0.12] + np.array([0.0, 2.6, 0.0]) * np.arange(4)[:, None] * 0.6, 8 + i % 3, 16 + i % 3, 20, 58, late=1.5)
    return a.mark(hit0=[10], hit1=[16], snd_shut=[10])


def crescendo():
    """Flutes, drums and dancers together, and he rises with them."""
    a = Seethe('crescendo', 45, stage=3)
    for t, hard in ((6, 0.35), (15, 0.5), (23, 0.65), (30, 0.8), (36, 0.9)):
        a.jolt(t, hard, frm=(0.0, 0.0, 20.0), speed=2.2, period=13.0, dies=6.0)
    a.swell(0.16, slice(None), 2, 38, 40, 45, late=0.0).lean((-6.0, 0.0, 0.0), 2, 36, 39, 45, move=(0.0, 0.9, 0.0)).gape(14.0, None, 6, 36, 39, 45).light(1.0, 4, 38, 40, 45)
    return a.mark(snd_bubble=[4], snd_drum=[6, 15, 23, 30, 36], snd_flute=[36], snd_burst=[40])


def clips():
    pulls = maelstrom()
    out = [blind_rays(), chaos_rays(), rift_tentacles(), _dirge('dirge', 71, 48, 1.0), _dirge('dirge_2', 37, 14, 0.75), _dirge('dirge_3', 51, 14, 1.05), dance(), drumbeat(),
           seethe(), miasma(), rift_cascade(), pulls, maelstrom_burst(pulls), crescendo()]
    return [a.clip() for a in out]

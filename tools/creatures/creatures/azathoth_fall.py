"""
How Azathoth is found, how he changes, and how he is put back to sleep (docs/creature_models/azathoth.md, Phase 20 decisions 8). Found: what lay
before the throne was no floor; it gets up in domes, and last the whirl opens. At seven tenths the drums are no longer muffled, and he heaves
forward out of the dark. At less than half every mouth opens at once, and the whirl comes up to the top of him. At a fifth everything stops, all
his mouths come near to one word, and then it is all too fast. His end is a slumber: it goes down lobe by lobe from the edge in, and the light last.
"""

from __future__ import annotations

import numpy as np

import azathoth_rig as rig_
from azathoth_blows import RISERS
from azathoth_seethe import ALL_AT, D, FAR, K, L, LIES, MOUTHS, R, ROPES, SHUT, Seethe, TAU, TURNS, held, smooth


def arrive():
    n = 330
    a = Seethe('arrive', n)
    flat = 1.0 - smooth(30, 190, a.f[:, None] - 60.0 * (1.0 - np.clip(FAR, 0, 1)))  # (his edge first, and what is heaped on him last)
    a.c['S'] = a.c['S'] * (1.0 - flat) - 0.86 * flat
    a.c['push'] = a.c['push'] * (1.0 - flat[:, :, None]) + flat[:, :, None] * (ALL_AT * [0.0, -0.62, 0.0])
    down = 1.0 - smooth(70, 214, a.f)
    a.c['core'][:, 1] -= 3.4 * down
    a.c['crown'][:, 1] -= 6.4 * down
    a.c['crown_rot'][:, 0] -= 34.0 * down
    a.gape(SHUT - 3, None, -2, -1, 120, 200, late=7.0 * np.arange(MOUTHS))
    a.c['light'] *= smooth(214, 250, a.f)
    a.c['open'] *= smooth(206, 250, a.f)
    a.light(1.2, 216, 236, 250, 312).spun(1, 206, 230, 260, 320)
    for t in (24, 62, 104, 146):
        a.surge(t, 0.20, frm=(0.0, 0.0, 12.0 - 0.1 * t), speed=0.32, long=44, push=7.0)
    for i, k in enumerate(range(ROPES)):
        low = LIES[k] * [1.0, 0.0, 1.0] * 0.9 + [0.0, 0.3, 0.0]
        a.rope(k, low, -40, -39, 90 + 9 * i, 210 + 7 * i, late=5.0, bed=0.0)
    a.jolt(222, 0.6)
    return a.mark(rises=[0], snd_drag=[8], snd_bubble=[34, 96, 150], snd_gnaw=[190], snd_whirl=[212])


def nearer():
    """72%."""
    a = Seethe('phase', 150, stage=0, to=1)
    a.swell(-0.16, slice(None), 2, 26, 60, 82, late=8 * FAR, push=5.0).light(0.0, 2, 24, 84, 116).gape(SHUT, None, 4, 26, 64, 84, late=1.5 * np.arange(MOUTHS))
    a.lean((8.0, 0.0, 0.0), 58, 92, 104, 146, move=(0.0, 0.8, 1.6))
    for t, hard in ((60, 0.8), (78, 1.0), (96, 1.2)):
        a.jolt(t, hard, frm=(0.0, 0.0, 22.0), speed=2.2, period=20.0)
    a.surge(62, 0.34, frm=(0.0, 0.0, -16.0), speed=0.62, long=40, push=6.5, out=0.5)
    a.gape(12.0, None, 80, 96, 110, 142, late=1.2 * np.arange(MOUTHS))
    return a.mark(whole=[10], swap=[110], snd_bubble=[62], snd_drum=[60, 78, 96], snd_shudder=[78, 96])


def wide():
    """45%: every mouth."""
    a = Seethe('phase@2', 180, stage=1, to=2)
    a.gape(SHUT, None, 2, 14, 18, 24).gape(20.0, None, 18, 34, 96, 150).gulp(range(MOUTHS), 20, 40, 96, 140, amount=0.3)
    cry = held(a.f, 30, 40, 90, 120)[:, None]
    a.c['gape'] += 3.5 * cry * np.sin(TAU * a.f[:, None] / 6.5 + 1.3 * np.arange(MOUTHS))
    a.c['push'] += (0.12 * cry * np.sin(TAU * a.f[:, None] / 8.0 + 7.0 * ALL_AT[:, 2]))[:, :, None] * [0.0, 1.0, 0.0]
    a.swell(0.12, L, 16, 36, 90, 140, late=8 * FAR[L])
    rise = held(a.f, 64, 112, 128, 176)
    a.c['crown'][:, 1] += 4.2 * rise
    a.c['crown_rot'][:, 0] -= 26.0 * rise
    a.swell(0.16, K, 66, 108, 126, 172, late=2.0 * np.arange(9))
    a.light(1.5, 96, 118, 128, 168).open(1.5, 90, 118, 130, 170).spun(2, 80, 112, 130, 172)
    for i, k in enumerate(RISERS):
        a.rope(k, LIES[k] + np.array([0.0, 3.2, -1.2]) * np.arange(1, 5)[:, None] * 0.5, 66 + 3 * i, 112, 128 + 3 * i, 174)
    a.jolt(118, 0.9)
    return a.mark(whole=[10], swap=[122], snd_scream=[22], snd_whirl=[88], snd_light=[118])


def stops():
    """20%: a bar of nothing; and then it is all too fast."""
    a = Seethe('phase@3', 168, stage=2, to=3)
    still = held(a.f, 14, 26, 84, 90)
    for k, v in a.c.items():  # (everything as it was when the flute left off)
        at = v[20]
        a.c[k] = v + (at - v) * still.reshape(-1, *[1] * (v.ndim - 1))
    a.light(0.0, 20, 40, 84, 92)
    word = ((40, 52, 2.0), (52, 60, -20.0), (60, 72, 9.0), (72, 80, SHUT))  # one word, of all of them together, and it is nearly a word
    for s, e, to in word:
        a.gape(to, None, s, e, 86, 92)
    for i, t in enumerate(range(92, 146, 9)):
        a.jolt(t, 0.9 + 0.08 * (i % 3), frm=(0.0, 0.0, 20.0 * (-1) ** i), speed=2.4, period=13.0, dies=7.0)
    a.surge(90, 0.36, speed=1.2, long=30, push=6.5).light(1.6, 90, 98, 110, 150).stalls(14, 26, 84, 90, 160).spun(3, 90, 100, 130, 166).lean((-9.0, 0.0, 0.0), 88, 96, 104, 160, move=(0.0, 1.0, 0.0))
    a.gape(16.0, None, 92, 100, 112, 160, late=0.8 * np.arange(MOUTHS))
    return a.mark(whole=[10], swap=[100], snd_word=[40], snd_burst=[92], snd_bubble=[96])


def death():
    a = Seethe('death', 80, stage=3, home=False)
    late = 26.0 * (1.0 - np.clip(FAR, 0, 1))
    a.swell(0.10, slice(None), 0, 8, 10, 24, late=0.4 * late)
    down = smooth(8, 52, a.f[:, None] - late)
    a.c['S'] = a.c['S'] * (1 - down) - 0.30 * down
    a.c['push'] = a.c['push'] * (1 - down[:, :, None]) + down[:, :, None] * (ALL_AT * [0.0, -0.30, 0.0])
    a.gape(SHUT, None, 8, 30, late=4.0 * np.arange(MOUTHS)).light(1.0, 0, 6, 8, 40).light(0.0, 46, 76).open(0.25, 40, 78)
    a.lean((-8.0, 4.0, 5.0), 6, 64, move=(0.0, -4.0, -0.6))
    a.c['spin'] -= TURNS * np.cumsum(smooth(10, 70, a.f))  # (and it runs down)
    for i, k in enumerate(range(ROPES)):
        out = LIES[k] * [1.0, 0.0, 1.0]
        low = out * (np.array([9.0, 12.0, 14.5, 16.5]) / np.maximum(np.linalg.norm(out, axis=1), 1.0))[:, None] + [0.0, 0.4, 0.0]
        a.rope(k, low, 4 + 1.5 * i, 38 + 2 * i, late=2.5, bed=0.45)
    return a.mark(snd_give=[1], snd_sinks=[14], snd_dim=[56])


def clips():
    return [a.clip() for a in (arrive(), nearer(), wide(), stops(), death())]

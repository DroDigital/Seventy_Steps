"""
How it ends (docs/creature_models/zann_window_thing.md, Phase 19b): a string goes, and the wind turns and goes out of the room, and his music after
it; the bow stops first, and the nodding a moment later; he is taken back in, small; the dark draws in from the rim, the leaves swing to, and
there are bare boards where it was, and no window.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

import zann_kit as kit
import zann_rig as rig
from zann_kit import MOVES, begun, breathing, bump, path, rung, sheet, shot, smooth

SNAP, GOES = 4, 24  # the string; when he begins to go
QUICKER = 0.72  # what follows is over so much sooner: the leaves are to be shut before the whole of it begins to go (data/bossDeathsWaking.ts, `modelFrom`)


def sooner(f):
    """The frame at which what is written below for frame `f` comes."""
    return f if f <= GOES else GOES + (f - GOES) * QUICKER


def written(f):
    """And the other way about."""
    return f if f <= GOES else GOES + (f - GOES) / QUICKER


def death():
    n = MOVES['death']['frames']
    c = shot('death', n, 1, only=True, music=[(SNAP - 1, 1.5), (SNAP + 1, 0.6, 'snap'), (SNAP + 14, 0.25), (30, 0.0)], shake=[(SNAP, 3.0, 'snap'), (SNAP + 14, 0.5), (28, 0.0)], windL=[(SNAP + 3, 0.9), (16, -0.7), (30, -1.4), (50, -1.1), (64, -0.1), (74, 0.04)], windR=[(SNAP + 2, 1.0), (18, -0.8), (32, -1.5), (48, -1.0), (62, -0.05), (73, 0.02)],
             flutter=[(16, 1.2), (48, 1.0), (72, 0.05)], parted=[(20, 1.0), (52, 0.9), (72, 0.12)], over=[(12, 0.5), (26, 0.0)], dark=[(SNAP, (0, 0, 0.9), 'snap'), (18, (0, 0, 0.35)), (32, (0, 0, 0.7)), (40, (0, 0.10, 0.4)), (56, (0, 0.55, 0.1)), (69, (0, 1.0, 0)), (n - 1, (0, 1.0, 0))],
             caseL=[(10, 150.0), (30, 132.0), (52, 74.0), (66, 3.0, 'in'), (70, 13.0), (76, 4.0)], caseR=[(12, 141.0), (32, 118.0), (55, 60.0), (69, 2.0, 'in'), (73, 10.0), (78, 3.0)])
    for name, keys in c.keys.items():  # (its latter half goes by quicker than it is written here)
        c.keys[name] = [(sooner(k[0]) if k[0] < n - 1 else k[0], *k[1:]) for k in keys]
    for name, keys in c.keys.items():  # (it is left as it falls)
        last = sorted((k for k in keys if k[0] < n), key=lambda k: k[0])[-1]
        c.keys[name] = [k for k in keys if k[0] < n] + [(float(n), last[1], 'cr')]
    goes = path((GOES, (0, 0, 0)), (GOES + 8, (0, 0.05, -0.35)), (GOES + 18, (0.0, 0.02, -2.6)), (GOES + 32, (0.12, -0.1, -8.5)), (GOES + 42, (0.2, -0.2, -15.0)))

    def layer(now, ch):
        f = written(now)
        k = smooth(GOES, GOES + 40, f)
        ch['seat'], ch['seat_rot'] = goes(f), np.array([-9.0 * bump(f, GOES, GOES + 26), 26.0 * k, 7.0 * sin(0.2 * (f - GOES)) * k])
        ch['size_man'] = np.array([1.0 - smooth(GOES + 36, GOES + 43, f)])
        nod = np.exp(-max(0.0, f - 10) / 14.0)  # (it goes on by itself, less and less)
        ch.add('head', (13.0 * smooth(2, 10, f) * nod * sin(tau * f / 17.0) + 17.0 * smooth(8, 30, f), 0.0, 9.0 * smooth(12, 30, f))).add('neck', (9.0 * smooth(8, 28, f), 0.0, 3.0 * smooth(12, 30, f)))
        ch.add('hips_rot', (-10.0 * bump(f, SNAP, SNAP + 14), 0.0, 4.0 * smooth(10, 28, f))).add('spine', (-7.0 * bump(f, SNAP, SNAP + 16) + 7.0 * smooth(12, 30, f), 0.0, 3.0 * smooth(10, 28, f)))
        ch.add('bow', (-0.10 * smooth(SNAP, SNAP + 9, f), 0.0, 0.05 * bump(f, SNAP, SNAP + 12))).add('bow_rot', (0.0, 0.0, 14.0 * smooth(SNAP + 6, 30, f))).add('handL', (0.0, -0.05 * smooth(12, 34, f), 0.0))
        r = rung(f - SNAP, 24, 9) * (1.0 - smooth(40, 60, f))
        shake = rung(f - 67, 12, 5)
        ch.add('frame_rot', (2.6 * r - 5.0 * bump(f, 14, 58) + 0.8 * shake, 0.0, 1.8 * r + 0.6 * shake)).add('frame', (0.0, 0.010 * abs(r), 0.0))
        ch['shut'] = np.array([kit.AWAY * (1.0 - smooth(34, 62, f) ** 1.6) + 2.0 * smooth(34, 62, f) + 7.0 * abs(rung(f - 62, 16, 5))])
        for s in range(rig.PAGES):  # (each in its turn is drawn over the sill, and down)
            at0, _ = kit.page_at(s, begun(s))
            sheet(ch, s, begun(s))
            start = 5.0 + 20.0 * kit.tossed(s, 4)
            t = smooth(start, start + 26.0, f)
            mouth = np.array([0.36 * (kit.tossed(s) - 0.5), 1.15 + 0.5 * (kit.tossed(s, 2) - 0.5), rig.PLANE])
            if at0[2] < rig.PLANE:
                mouth = at0 * [0.4, 1.0, 1.0]
            to = mouth + [0.0, 0.0, -13.0]
            way = (1 - t) ** 2 * at0 + 2 * t * (1 - t) * (1.5 * mouth - 0.25 * at0 - 0.25 * to) + t * t * to
            if t < 1.0 and way[2] < rig.PLANE:  # (inside the outline as it goes by)
                way[:2] = mouth[:2] + (way[:2] - mouth[:2]) * 0.4
            ch[f'page{s}_at'] = ch[f'page{s}_at'] + way - at0
            ch[f'page{s}'] = ch[f'page{s}'] + 420.0 * t * np.array([1.0, 0.4, 0.6])
            ch[f'size_page{s}'] = ch[f'size_page{s}'] * (1.0 - smooth(0.90, 1.0, t))
    c.layer(layer).mark(snd_snap=SNAP, snd_out=14, snd_paper=16, snd_glass=round(sooner(67)), snd_shut=round(sooner(68)), snd_shutter=round(sooner(62)))
    return breathing(c, 1, 0.0, vigour=lambda f: 1.0 - smooth(2, 9, f))


def clips(sk, mod):
    return [death()]

"""
What the cats that keep the investigator company do besides (docs/OUTSIDENESS.md 8.4, 8.5; src/render/company/): the cat of the streets sits, lies, washes and walks, and these
put up their back at what they have seen, fall over their own feet, lay something down before somebody, set a paw on a boot, lick a face, turn on the spot, trot and go off at a gallop.
`python3 -I tools/fauna/cat_company.py [--sheet out.png]` writes public/creatures/life/cat_company.s7m: clips alone, on the bones of cat.s7m (which it reads, and does not touch);
the game puts the two together (src/render/company/companyBody.ts). The keys are the old general's (cats_of_ulthar_pose.py), on the street cat's own joints (cat_body.py).
First: `node tools/creatures/export_data.mjs cats_of_ulthar` (his blows' numbers, which his modules read as they are loaded).
"""

from __future__ import annotations

import sys
from math import pi, sin, tau
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
LIFE = HERE.parents[1] / 'public' / 'creatures' / 'life'
for p in (HERE, HERE.parent / 'mounts', HERE.parent / 'creatures' / 'creatures', HERE.parent / 'creatures'):
    sys.path.insert(0, str(p))
import cat_body as body  # noqa: E402
import cat_clips as street  # noqa: E402
import cats_of_ulthar_clips as general  # noqa: E402
import keykit  # noqa: E402
import s7m  # noqa: E402
from biped_blow import point  # noqa: E402
from cats_of_ulthar_pose import CONTACTS, ERECT, LOW, ears, lag, paw, reachable, rest, tail, wave, whiskers  # noqa: E402
from keykit import Clip  # noqa: E402

CALM = dict(neck=(-4, 0, 0), head=(3, 0, 0), **tail(ERECT, up=-6))  # how it stands


def stood(r, **more):
    return dict(r, **{**CALM, **more})


def humped(r):
    """Its back up: on its toes, the spine bent like a bow, its tail on end, its ears flat, its chin in."""
    out = stood(r, hips=(0.0, 0.020, 0.030), hips_rot=(-34, 0, 0), loin=(16, 0, 0), spine=(36, 0, 0), chest=(20, 0, 0), neck=(-26, 0, 0), head=(8, 0, 0), jaw=(3, 0, 0),
                morph_bristle=(1.0,), **{**tail(((64, 84, 96, 92, 84, 88, 92), (0, 0, 0, 0, 0, 0, 0))), **ears(back=34, flat=34), **whiskers(-12)})
    for s in 'LR':  # the paws drawn in under it
        out['hand' + s] = r['hand' + s] + [0.0, 0.0, -0.050]
        out['foot' + s] = r['foot' + s] + [0.0, 0.0, 0.045]
    return out


def _gathers(c, r, to, at, back=False):
    """Each paw steps to where `to` has it (or home from there), one after another from frame `at` on."""
    for k, limb in enumerate(('handL', 'footR', 'handR', 'footL')):
        a, b = (to[limb], r[limb]) if back else (r[limb], to[limb])
        c.key(at + 3 * k, ease='smooth', **{limb: a, limb + '_rot': (0, 0, 0)})
        c.key(at + 3 * k + 4, ease='smooth', **{limb: (np.asarray(a) + b) / 2 + [0, 0.018, 0], limb + '_rot': (20, 0, 0)})
        c.key(at + 3 * k + 8, ease='smooth', **{limb: b, limb + '_rot': (0, 0, 0)})


def arch(sk, mod):
    """From standing to its back up: it starts, and then it grows."""
    n = 30
    r = rest(mod, sk)
    c = Clip('arch', n, base=mod.base(sk))
    up = humped(r)
    trunk = {k: v for k, v in up.items() if k not in CONTACTS and not (k[:4] in ('hand', 'foot') and k.endswith('_rot'))}
    c.key(0, ease='smooth', **{k: v for k, v in stood(r).items() if k in trunk})
    start = {**{k: v for k, v in stood(r).items() if k in trunk}, 'hips': (0.0, -0.020, -0.012), 'neck': (-8, 0, 0), 'head': (-2, 0, 0), **ears(back=-10)}
    c.key(6, ease='out', **start)  # it has seen it
    c.key(22, ease='smooth', **{**trunk, 'hips': (0.0, 0.022, 0.024)})
    c.key(n, ease='smooth', **trunk)
    _gathers(c, r, up, 7)
    lag(c, 0.6)
    return c.layer(reachable(mod, sk))


def arched(sk, mod):
    """And held: it stands there and shakes, it spits once, and its tail's end goes to and fro."""
    n = 150
    r = rest(mod, sk)
    c = Clip('arched', n, loop=True, base=mod.base(sk))
    up = humped(r)
    c.key(0, ease='smooth', **up)
    c.key(40, ease='smooth', **{**up, 'hips': (0.006, 0.018, 0.020), 'neck': (-28, 5, 0), 'head': (8, 4, 3)})
    c.key(58, ease='out', **{**up, 'hips': (0.004, 0.014, 0.034), 'neck': (-12, 2, 0), 'head': (-16, 2, 2), 'jaw': (27, 0, 0), **whiskers(-20)})  # (spat)
    c.key(74, ease='smooth', **{**up, 'hips': (0.0, 0.017, 0.022), 'neck': (-24, 0, 0), 'head': (4, 0, 0), 'jaw': (10, 0, 0)})
    c.key(112, ease='smooth', **{**up, 'hips': (-0.006, 0.018, 0.020), 'neck': (-25, -5, 0), 'head': (8, -4, -3)})

    def shakes(f, ch):
        u = f / n
        ch.add('spine', (0.5 * sin(tau * 15 * u), 0.0, 0.0))
        ch.add('hips_rot', (0.0, 0.0, 0.7 * sin(tau * 2 * u)))
        k = np.arange(7) / 6.0
        for i in range(1, 8):
            ch.add(f'tail{i}', (0.0, 0.0, 5.0 * k[i - 1] * sin(tau * 3 * u - 0.5 * i)))
    c.layer(shakes)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c.layer(reachable(mod, sk))


def trip(sk, mod):
    """It falls over its own feet: a forepaw comes down on the other, the chest goes after it and the chin, the rump is left standing in the air;
    it lies there for a moment as if that had been meant; up again, and its head shaken."""
    n = 78
    r = rest(mod, sk)
    c = Clip('trip', n, base=mod.base(sk))
    up = stood(r)
    c.key(0, ease='smooth', **up)
    caught = dict(up, hips=(0.0, 0.006, 0.020), hips_rot=(7, 3, 2), chest=(8, 4, 4), neck=(8, 4, 0), head=(-6, 2, 6), handL=r['handL'] + [-0.045, 0.012, 0.030], handL_rot=(26, 0, 0),
                  **ears(back=-12))
    c.key(8, ease='in', **caught)
    down = dict(up, hips=(0.008, -0.016, 0.052), hips_rot=(24, 6, 9), loin=(4, 0, 0), spine=(4, 2, 2), chest=(6, 2, 5), neck=(-6, 6, 4), head=(-14, 4, 12), jaw=(5, 0, 0),
                handL=r['handL'] + [-0.030, -0.006, 0.120], handR=r['handR'] + [-0.030, -0.006, 0.085], handL_rot=(-46, 0, 0), handR_rot=(-40, 0, 0),
                elbowL=(0.5, 0.2, -1.0), elbowR=(-0.5, 0.2, -1.0), **{**tail(ERECT, up=14, curl=20), **ears(back=10, flat=26)})
    c.key(18, ease='in', **down)  # on its chin
    c.key(23, ease='out', **dict(down, hips=(0.008, -0.008, 0.050), head=(-20, 4, 12)))
    c.key(36, ease='smooth', **dict(down, hips=(0.006, -0.014, 0.050), neck=(-8, -6, 4), head=(-12, -10, 4), jaw=(0, 0, 0), **ears(back=-4, turn=(10, 4))))
    c.key(50, ease='smooth', **dict(up, hips=(0.0, -0.006, 0.008), handL=r['handL'], handR=r['handR'] + [0, 0.014, 0.012], handR_rot=(16, 0, 0), neck=(4, 0, 0), head=(6, 0, 0)))
    for k, f in enumerate((56, 61, 66)):  # shaken
        m = (1, -1, 0.6)[k]
        c.key(f, ease='smooth', **dict(up, neck=(2, 5 * m, 8 * m), head=(4, 6 * m, 20 * m), **ears(back=8, flat=10 + 8 * m)))
    c.key(n, ease='smooth', **up)
    lag(c, 0.8)
    return c.layer(reachable(mod, sk))


def give(sk, mod):
    """It has brought something: it holds it, puts its head down, lets go of it, and steps back from it, and looks up. (Frame `let`: its mouth is open.)"""
    n = 92
    r = rest(mod, sk)
    c = Clip('give', n, base=mod.base(sk))
    held = stood(r, neck=(-8, 0, 0), head=(6, 0, 0), jaw=(15, 0, 0))
    c.key(0, ease='smooth', **held)
    low = dict(held, hips=(0.0, -0.014, 0.016), hips_rot=(8, 0, 0), chest=(10, 0, 0), neck=(52, 0, 0), head=(16, 0, 0), jaw=(15, 0, 0), elbowL=(0.35, 0.2, -1.0), elbowR=(-0.35, 0.2, -1.0),
               **{**tail(ERECT, up=6), **ears(back=-6)})
    c.key(26, ease='smooth', **low)
    c.key(33, ease='smooth', **dict(low, jaw=(26, 0, 0)))
    c.key(44, ease='smooth', **dict(low, neck=(46, 0, 0), head=(10, 0, 4), jaw=(4, 0, 0)))
    c.key(54, ease='smooth', **dict(low, neck=(47, 3, 0), head=(18, 2, 2), jaw=(0, 0, 0)))  # pushed once with its nose
    c.key(74, ease='smooth', **stood(r, hips=(0.0, 0.0, -0.014), neck=(-16, 0, 0), head=(-10, 0, 3), **ears(back=-10)))
    c.key(n, ease='smooth', **stood(r))
    c.mark(let=33)
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c.layer(reachable(mod, sk))


def pat(sk, mod):
    """From sitting: a forepaw put out, held in the air while it thinks better of it, and laid on what is before it (a boot; a pot on a sill). Twice. (Frames `touch`.)"""
    n = 96
    r = rest(mod, sk)
    s = street.sat(r)
    c = Clip('pat', n, base=mod.base(sk))
    c.key(0, ease='smooth', **s)
    lean = dict(general.turned(s, (-2, -2, 0), (2, -2, 0)), hips_rot=(s['hips_rot'][0] + 5, 0, 2), **ears(back=-8))
    lean['elbowR'] = (-0.15, -0.9, -0.4)
    high = paw(mod, sk, lean, 'R', [-0.030, 0.205, 0.285], turn=(-38, 0, 0))
    laid = paw(mod, sk, dict(lean, chest=np.asarray(lean['chest'], float) + [5, 0, 0]), 'R', [-0.022, 0.120, 0.330], turn=(-10, 0, 0))
    c.key(20, ease='smooth', **dict(high, curlR=(18,)))
    c.key(30, ease='smooth', **dict(high, curlR=(10,), head=np.asarray(high['head'], float) + [-2, 0, 6]))
    c.key(38, ease='out', **dict(laid, curlR=(-4,)))
    c.key(48, ease='smooth', **dict(laid, curlR=(4,)))
    c.key(57, ease='smooth', **dict(high, curlR=(14,)))
    c.key(65, ease='out', **dict(laid, curlR=(-4,)))
    c.key(74, ease='smooth', **dict(laid, head=np.asarray(laid['head'], float) + [-14, 0, 4]))
    c.key(n, ease='smooth', **s)
    c.mark(touch=[38, 65])
    for limb in ('handL', 'footL', 'footR'):
        c.plant(limb, 0, n)
    return c


def lick(sk, mod):
    """Over somebody who lies there: its head low and ahead, and long licks, one after another, upward; it looks at what it has done, and goes on."""
    n = 168
    r = rest(mod, sk)
    low = stood(r, hips=(0.0, -0.016, 0.014), hips_rot=(9, 0, 0), chest=(12, 0, 0), neck=(44, 3, 0), head=(-10, 3, -5), **{**tail(ERECT, up=4), **ears(back=4, turn=(6, 6)), **whiskers(-6)})
    c = Clip('lick', n, loop=True, base=mod.base(sk))
    for f in (0, 28, 56, 84, 112):
        c.key(f, ease='smooth', **dict(low, jaw=(13, 0, 0), neck=(48, 3, 0), head=(-3, 3, -5)))
        c.key(f + 15, ease='smooth', **dict(low, jaw=(5, 0, 0), neck=(37, 4, 0), head=(-24, 3, -8)))
    c.key(140, ease='smooth', **dict(low, neck=(26, 2, 0), head=(-6, -4, 8), jaw=(0, 0, 0), **ears(back=-8)))
    c.key(154, ease='smooth', **dict(low, neck=(27, 2, 0), head=(-5, -3, 7), jaw=(0, 0, 0), **ears(back=-8, turn=(4, 0))))
    c.layer(lambda f, ch: wave(ch, tau * 2 * f / n, 9.0, 2.0))
    for limb in CONTACTS:
        c.plant(limb, 0, n)
    return c.layer(reachable(mod, sk))


def _trot_life(u, ch):
    """In a hurry to be there first: it bounces, twice a stride, its head up and its ears forward, its tail on end and whipping a little behind the bounce."""
    a = tau * u
    ch.add('hips', (0.005 * sin(a), 0.004 + 0.011 * np.cos(2 * a + 0.9), 0.0))
    ch.add('hips_rot', (1.6 * sin(2 * a), 2.6 * sin(a), 2.4 * sin(a + 0.4)))
    ch.add('loin', (1.2 * sin(2 * a + 0.5), -1.4 * sin(a), 0.0))
    ch.add('spine', (1.4 * sin(2 * a + 0.8), -1.6 * sin(a), 0.0))
    ch.add('chest', (0.0, -2.0 * sin(a + 0.3), -2.0 * sin(a + 0.8)))
    ch.add('neck', (-9.0 - 2.0 * np.cos(2 * a + 0.6), 1.6 * sin(a + 0.6), 0.0))
    ch.add('head', (7.0 + 1.6 * np.cos(2 * a + 1.0), 1.0 * sin(a + 0.9), 1.4 * sin(a + 1.1)))
    for k, v in {**ears(back=-7.0 + 3.0 * sin(2 * a + 1.2)), **whiskers(6)}.items():
        ch.add(k, v)
    n = np.arange(7) / 6.0
    ch.add('tailup', -9.0 * n * np.sin(2 * a - 1.4 * n))
    for i in range(1, 8):
        ch.add(f'tail{i}', (0.0, 0.0, 3.2 * sin(a - 0.5 * i)))


trot = general.gait('trot', 26, 0.66, (0.46, 0.46), {'footL': 0.0, 'handR': 0.04, 'footR': 0.5, 'handL': 0.54}, (0.060, 0.055), _trot_life, fold=(62.0, 48.0), blades=18.0, splay=0.2)


def named(c, name):
    c.name = name
    return c


def clips(sk, mod):
    return [arch(sk, mod), arched(sk, mod), trip(sk, mod), give(sk, mod), pat(sk, mod), lick(sk, mod), general.turn(sk, mod), trot(sk, mod), named(general.run(sk, mod), 'gallop')]


SIDE, FRONT, BEHIND = (-1.2, 0.18), (-0.5, 0.2), (2.4, 0.3)
SHEET = [('arch', 6, SIDE), ('arch', 18, SIDE), ('arched', 0, SIDE), ('arched', 58, SIDE), ('arched', 58, FRONT), ('trip', 8, SIDE), ('trip', 18, SIDE), ('trip', 18, FRONT), ('trip', 36, SIDE), ('trip', 56, FRONT),
         ('give', 0, SIDE), ('give', 26, SIDE), ('give', 54, FRONT), ('give', 74, SIDE), ('lick', 0, SIDE), ('pat', 20, SIDE), ('pat', 38, SIDE), ('pat', 38, FRONT), ('pat', 74, SIDE), ('lick', 15, SIDE),
         ('turn', 8, FRONT), ('turn', 20, FRONT), ('gallop', 0, SIDE), ('gallop', 5, SIDE), ('gallop', 11, SIDE), ('trot', 0, SIDE), ('trot', 6, SIDE), ('trot', 13, FRONT), ('trot', 19, SIDE)]


def main(argv):
    mod = body.cat
    sk = mod.skeleton()
    meta, blob = s7m.unpack((LIFE / 'cat.s7m').read_bytes())
    assert [b['name'] for b in meta['bones']] == sk.names, 'the bones are not those of cat.s7m'
    solved = []
    for c in clips(sk, mod):
        rot, pos, notes = keykit.solve_clip(mod, sk, c)
        for line in sorted(notes) + keykit.qa(mod, sk, c, rot, pos):
            print('  WARN', line, flush=True)
        solved.append({'name': c.name, 'frames': c.frames, 'loop': c.loop, 'stride': c.stride, 'markers': c.markers, 'rot': rot, 'pos': pos})
    out = s7m.Blob()
    data = s7m.pack({'id': 'cat_company', 'plan': 'jointed', 'height': meta['height'], 'radius': meta['radius'], 'box': meta['box'], 'bones': meta['bones'], 'lods': [], 'pages': [],
                     'clips': [keykit.clip_block(out, sk, c) for c in solved]}, out)
    (LIFE / 'cat_company.s7m').write_bytes(data)
    print(LIFE / 'cat_company.s7m', len(data), 'bytes,', len(solved), 'clips')
    if '--sheet' in argv:
        import bake
        lod = s7m.lod(meta, blob, 1)
        raw = meta['lods'][1]
        lod['uv'] = np.frombuffer(bytes(blob), '<u2', raw['verts'] * 2, raw['uv']).reshape(-1, 2) / 65535.0
        page = meta['pages'][0]
        palette = np.frombuffer(bytes(blob), np.uint8, page['colours'] * 4, page['palette']).reshape(-1, 4)
        tex = palette[np.frombuffer(bytes(blob), np.uint8, page['size'] ** 2, page['texels']).reshape(page['size'], page['size'])][..., :3]
        bake.sheet(argv[argv.index('--sheet') + 1], lod, tex, sk, solved, SHEET, True)


if __name__ == '__main__':
    main(sys.argv[1:])

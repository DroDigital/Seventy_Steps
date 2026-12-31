"""What his left hand does (2026-12-22): the revolver drawn and fired, a flask of oil thrown, the Powder of Ibn Ghazi flung, a match struck for the lamp, each made for every weapon, since the
other hand still has it; and two things done as he walks on, the Laudanum and West's Reagent, one clip each, of which the game takes the arm that does it, the ribs and the head, and leaves
the rest to his stride (src/render/playerPose.ts). The third of that kind, six rounds into the cylinder, wants both his hands: clips/reload.py.

A thing is put where it goes by its own shape and not by the hand: the bottle's mouth to his lips, the needle's point to his neck, the match's head into the lamp (`touch`)."""
from functools import lru_cache
import numpy as np
import grip as G
from clipkit import timing
from clips import blow, stance
from motion import maths as M
from motion.take import Played, Take

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')
LIPS = np.array([-0.004, 0.088, 0.187])  # in the head's frame, and where the needle goes in: his neck behind the jaw, over the collar's edge
VEIN = np.array([0.068, 0.088, -0.004])
MOUTH = np.array([0.0, -0.031, 0.02])  # of the bottle, in its own frame (model_gear.py)
NEEDLE = np.array([0.0, -0.274, 0.02])
SPARK = np.array([0.0, -0.139, 0.02])
DRUM = np.array([0.0, -0.105, 0.02])  # the revolver's cylinder
CAGE = np.array([0.345, -0.215, 0.035])  # the lantern's flame, from the waist's joint, as it hangs
RING = np.array([0.29, -0.005, 0.02])  # the ring it hangs by, from the waist's joint (model_gear.py); and from that, as it hangs plumb:
SPOUT = np.array([0.046, -0.050, 0.022])  # ...where a bottle's lip is held for its oil to fall past the hood and the globe into the tank's filler (src/data/lanternLook.ts LANTERN_POUR),
KNOB = np.array([0.0, -0.092, 0.030])  # ...and the rim of its hood, which works the shutter
LOCK = np.array([0.0, -0.120, 0.020])  # the middle of the revolver's lock...
HOMED = 4  # frames his palm stays on it as it goes home there (`STOW.home` in src/render/weaponStow.ts)
LEATHER = np.array([0.1255, 0.2191, 0.1872])  # ...and where that is as it stands in its holster, from the waist's joint (`holstered` in src/data/player/playerIndex.ts, which the body's build says)


def way(az, el):
    a, e = np.radians(az), np.radians(el)
    return np.array([-np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])


def head_point(t, p):
    return t.head_at() + t.H @ np.asarray(p, float)


def leather(k, off=(0.035, -0.010, 0.035)):
    """Where the lock of the revolver is as his hand has it at the holster, on the one-frame pose `k`: `off` metres of where it stands in it, for there are fingers between it and his coat."""
    return k.hips[0] + k.T[0] @ (LEATHER + off)


def holstered(k, aim=(70, -55), roll=90.0, pole=(0.97, 0.14, 0.12), **off):
    """A key pose with his left hand on the revolver at its holster, to draw it or to put it back: the muzzle down and across him, as near to how it stands there as a wrist allows, and his elbow out at
    his side, for a forearm that came from behind him would come through his coat."""
    return holding(k, 'gun', LOCK, leather(k, **off), aim, pole, roll)


def touch(t, item, p, at, w=1.0):
    """The left wrist moved so the point `p` of what it holds is `at` (n, 3), by the share `w`."""
    o, W, _ = t.held('L', item)
    return t.put_wrist('L', t.wrist_at('L') + at - (o + W @ p), w)


def holding(k, item, p, at, aim, pole=(0.75, -0.6, 0.0), roll=None):
    """A key pose's left hand: the point `p` of `item` at the place `at`, the thing pointing `aim` (az, el), rolled about its own line and the elbow swung to where the wrist takes it best (or
    to `roll` degrees)."""
    d = way(*aim)
    up = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.9 else np.array([0.0, 0.0, 1.0])
    u = M.unit(np.cross(d, up))
    v = np.cross(u, d)
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
    a = np.radians(np.arange(0.0, 360, 10) if roll is None else np.array([float(roll)]))
    t = k.at(np.zeros(len(a)))  # (every roll tried, a frame each)
    t.hand['L'] = M.T(t.C) @ M.look(np.broadcast_to(d, (len(a), 3)), u * np.cos(a)[:, None] + v * np.sin(a)[:, None]) @ M.T(t.held('L', item)[2])
    for _ in range(2):
        touch(t, item, p, np.asarray(at, float)[None])
    t.easy('L', most=70.0, apart=True)
    tw, bend = t.strain('L')
    far = np.maximum(0.0, np.linalg.norm(t.wrist['L'], axis=-1) - 0.575)
    cost = (np.maximum(0, np.abs(tw) - 30) / 45) ** 2 + (np.maximum(0, bend - 20) / 30) ** 2 + (far / 0.02) ** 2
    return t.at([float(np.argmin(cost))])


def run_on(keys, item):
    """Keys whose left hand has a round thing: each rolled about the thing's own line to be as near as may be to how the hand was in the key before, so that it goes from the one to the next the
    short way and never over its own back. (The first and the last, when it has nothing yet, as they are.)"""
    was = keys[0][1]
    for _, k in keys[1:-1]:
        o, W, g = k.held('L', item)
        m = M.T(k.C @ was.hand['L']) @ W  # (from the hand of the key before, carried round with his ribs)
        q = (M.T(g) @ m)[0]
        Wr = W @ M.euler([(0, np.degrees(np.arctan2(q[2, 0] - q[0, 2], q[0, 0] + q[2, 2])), 0)])  # (where the trace of what is between the two is greatest)
        H, c = Wr @ M.T(g), np.array([0.0, 0.0, 0.02])
        k.hand['L'] = M.T(k.C) @ H
        k.put_wrist('L', o + W @ c - Wr @ c - np.einsum('nij,nj->ni', H, k.grasp('L', item)[1]))
        was = k
    return keys


def bent(base, hips=(0, 0, 0), B=(0, 0, 0), T=(0, 0, 0), C=(0, 0, 0), H=None):
    """`base` with its hips moved, and its pelvis, waist and ribs turned further (degrees, in his own axes); the arms go with the ribs, the head looks where it did or as `H` says."""
    k = base.copy()
    k.shift([(0, hips)])
    for part, v in (('B', B), ('T', T), ('C', C)):
        k.add(part, v)
    if H is not None:
        k.H = M.euler([H])
    return k


def turned(base, yaw, lean=0.0, tilt=0.0, hips=None, H=(0, 0, 0), share=(0.45, 0.75)):
    """`base` with its ribs set square to `yaw` (degrees toward his left), leant and tilted, the waist and the pelvis going the shares of the way; both arms go with the ribs."""
    k = base.copy()
    now = float(M.euler_of(k.C)[0, 1])
    b = float(M.euler_of(k.B)[0, 1])
    pelvis = b + (yaw - b) * share[0]
    waist = pelvis + (yaw - pelvis) * share[1]
    k.B, k.T, k.C = M.euler([(lean * 0.4, pelvis, tilt * 0.3)]), M.euler([(lean * 0.8, waist, tilt * 0.7)]), M.euler([(lean, yaw, tilt)])
    if hips is not None:
        k.hips = k.hips + np.asarray(hips, float)
    k.H = M.euler([H])
    return k


def taken(t, first, last, item, about=None, roll=0.0, line=1.0, elbow=0.6, quick=2.0, pin=None, **kw):
    """His left arm's way from its guard to the thing (in his hand by `first`) and back again (from `last`), as a man's arm goes (motion/wrist.py): the point `about` of the thing where it was
    keyed, the thing turned about its own line as his wrist likes (`roll`: how dear that is; 0 for a round one) and off it by a little (`line`), and while there is nothing in the hand yet by
    as much as he will."""
    n = t.n - 1
    w = M.bump(t.t, max(0, first - 2), first + 1, last - 1, last + 2)
    t.calm('L').turn('L', 0, first).turn('L', last, n)
    return t.settle('L', item=item, hold='kept', about=about, roll=roll * w, line=0.12 + (line - 0.12) * w, elbow=elbow, quick=quick, pin=(0, n) if pin is None else pin, **kw)


# ---- the revolver -------------------------------------------------------------------------------------------------------------------------------------

def shoot(w):
    """Drawn off his left hip and up on a straight arm, his side to the mark and the weapon let hang behind him; the kick goes up through the wrist, the elbow and the shoulder."""
    m = timing(w, 'shoot')
    n, s = m.frames, m.shot
    r = stance.ready(w)
    yaw = -52.0 if w != 'rapier' else 2.0
    G = lambda k, at, aim, pole=(0.22, -0.97, -0.05), roll=90.0: holding(k, 'gun', np.array([0.0, -0.10, 0.02]), at, aim, pole, roll)
    ahead = 0.0 if w != 'rapier' else -0.12  # (square to it, he has not his shoulder's breadth to add to his arm)
    home = holstered if w != 'rapier' else lambda k: holstered(k, (30, -55), 110.0, (0.67, 0.18, -0.72))
    hip = home(turned(r, yaw * 0.35 if w != 'rapier' else 38, 7, hips=(0.0, -0.03, -0.01), H=(3, 0, 0)))
    up = G(turned(r, yaw, 3, 2, hips=(0.01, -0.045, 0.02)), (0.075, 1.475, 0.80 + ahead), (1, 0))
    kick = G(turned(r, yaw + 9, -5, 4, hips=(0.0, -0.02, -0.045), H=(-3, 0, 3)), (0.085, 1.61, 0.67 + ahead), (4, 33))
    back = G(turned(r, yaw + 3, 1, 2, hips=(0.01, -0.045, 0.0)), (0.075, 1.49, 0.785 + ahead), (1, 4))
    down = home(turned(r, yaw * 0.4 if w != 'rapier' else 40, 5, hips=(0.0, -0.02, 0.0), H=(2, 0, 0)))
    palm = home(turned(r, yaw * 0.25 if w != 'rapier' else 34, 3, hips=(0.0, -0.01, 0.0), H=(1, 0, 0)))
    first, last = 3 if w != 'rapier' else 4.5, s + 17  # (his free hand has farther to come, from behind him)
    t = Take.keyed(n, [(0, r), (first, hip), (s - 1.6 if w != 'rapier' else s - 1, up), (s, up), (s + 2, kick), (s + 7, back), (s + 10, up), (last, down), (last + HOMED, palm), (n, r)],
                   lag={'hips': -1.0, 'B': -0.8, 'T': -0.4, 'C': 0.0, 'H': 0.0, 'R': 1.0, 'L': 0.0, 'hand': 1.5})
    st = r.boots()
    t.steps('R', st['R'][0], [], out=.15, heel=[(0, 5), (s, 14), (s + 2, 2), (s + 8, 10), (n, 5)], pivot=[(0, 0), (s, -14 if w != 'rapier' else 0), (s + 14, -12 if w != 'rapier' else 0), (n - 2, 0)])
    t.steps('L', st['L'][0], [], out=.12)
    if w == 'axe':
        f = t.t
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.shoot', taken(t, int(np.ceil(first)), last + HOMED, 'gun', about=(0, -0.105, 0.02), roll=2.5, line=0.7, elbow=2.5, quick=4.0, firm=(s, s + 1), edge=4.0), props=['gun'],
                  marks={'shot': s, 'took': int(np.ceil(first)), 'props': last})


# ---- thrown -------------------------------------------------------------------------------------------------------------------------------------------

def throw(w):
    """A flask lobbed over the shoulder: taken back past his ear with the weight on the rear boot, the hips round first, the arm after them, the hand last, and he follows it over his front foot."""
    m = timing(w, 'throw')
    n, v = m.frames, m.volley
    f = np.arange(n + 1)
    r = stance.ready(w)
    side = 1 if w != 'rapier' else 0  # his left boot is ahead of him; the rapier's man has the other
    F = lambda k, at, aim, pole=(0.8, 0.2, -0.5), roll=None: holding(k, 'flask', np.array([0.0, -0.15, 0.02]), at, aim, pole, roll)
    dip = F(turned(r, 16, 6, hips=(0, -0.03, -0.02), H=(3, 0, 0)), (0.34, 1.02, 0.10), (-10, -78), (0.7, -0.4, -0.6))
    wind = F(turned(r, 62, -7, -5, hips=(0.02, -0.06, -0.10), H=(-4, 0, 0)), (0.42, 1.56, -0.36), (-135, 15), (0.6, -0.5, -0.4))
    cock = F(turned(r, 40, -4, -6, hips=(0.01, -0.06, 0.0), H=(-3, 0, 0), share=(0.75, 0.55)), (0.40, 1.74, -0.22), (-115, 18), (0.95, 0.2, 0.1))
    let = F(turned(r, -24, 9, 5, hips=(-0.01, -0.05, 0.12), H=(0, 0, 0)), (0.12, 1.86, 0.44), (-35, 10), (0.9, -0.1, 0.0))
    past = F(turned(r, -44, 21, 4, hips=(-0.02, -0.09, 0.15), H=(6, 0, 0)), (-0.13, 1.30, 0.66), (-4, -34), (0.6, -0.8, 0.0))
    over = F(turned(r, -40, 22, 3, hips=(-0.02, -0.10, 0.13), H=(6, 0, 0)), (-0.14, 1.00, 0.44), (20, -70), (0.5, -0.8, 0.0))
    first = 3 if w != 'rapier' else 4
    keys = [(0, r), (first, dip), (8.5 if w != 'rapier' else 9, wind), (v - 4, cock), (v, let), (v + 4, past), (v + 9, over)]
    if not side:
        keys.append((n - 7, F(turned(r, -16, 14, 2, hips=(-0.01, -0.07, 0.08), H=(4, 0, 0)), (0.36, 1.10, 0.26), (-20, -40), (0.7, -0.6, -0.4))))  # (round the front of him to where he carries it, behind)
    t = Take.keyed(n, run_on([*keys, (n, r)], 'flask'),
                   lag={'hips': -1.0, 'B': -1.0, 'T': -0.6, 'C': -0.2, 'H': 0.0, 'R': 0.6, 'L': 0.0, 'hand': 0.8})
    st = r.boots()
    if side:
        (x, z, y) = st['L'][0]
        t.steps('L', (x, z, y), [(6, v - 3, x + 0.01, z + 0.16, y + 2, .08), (n - 12, n - 3, x, z, y, .04)], out=.15)
        t.steps('R', st['R'][0], [], out=.2, heel=[(0, 5), (8, 0), (v - 1, 30), (v + 5, 42), (n - 13, 34), (n - 6, 8), (n, 5)], pivot=[(0, 0), (8, -10), (v, 16), (v + 8, 20), (n - 3, 0)])
    else:
        (x, z, y) = st['R'][0]
        t.steps('R', (x, z, y), [(6, v - 3, x, z + 0.12, y, .07), (n - 12, n - 3, x, z, y, .04)], out=.05)
        t.steps('L', st['L'][0], [], out=.2, heel=[(0, 0), (v - 1, 24), (v + 5, 36), (n - 13, 28), (n - 4, 0)], pivot=[(0, 0), (v, -30), (v + 8, -36), (n - 3, 0)])
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.throw', taken(t, first, v + 9, 'flask', line=0.45, quick=2.5), props=['flask'], marks={'volley': v, 'props': v + 1})


def scatter(w):
    """A pinch of the Powder of Ibn Ghazi: the fist drawn in across him, then the whole arm flung out and up in a half circle, the hand opening at the end of it."""
    m = timing(w, 'scatter')
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    base = 0 if w != 'rapier' else 26
    F = lambda k, at, aim, pole=(0.7, -0.6, 0.0): holding(k, 'powder', np.array([0.0, -0.10, 0.03]), at, aim, pole)
    gather = F(turned(r, -46 + base, 8, -2, hips=(0, -0.045, -0.02), H=(4, 0, 0)), (-0.17, 1.22, 0.33), (55, -20), (0.55, -0.7, 0.45))
    sweep = F(turned(r, -8 + base, 6, 2, hips=(0, -0.06, 0.05), H=(0, 0, 0)), (0.15, 1.47, 0.55), (-6, -10), (0.7, -0.7, 0.0))
    fling = F(turned(r, 30 + base * 0.6, -3, 5, hips=(0.01, -0.03, 0.06), H=(-6, 0, 0)), (0.44, 1.64, 0.42), (-46, 26), (0.5, -0.8, -0.2))
    away = F(turned(r, 38 + base * 0.6, -2, 5, hips=(0.01, -0.025, 0.04), H=(-3, 0, 0)), (0.58, 1.54, 0.16), (-78, 0), (0.4, -0.85, -0.3))
    t = Take.keyed(n, [(0, r), (6, gather), (11, sweep), (14, fling), (19, away), (n, r)], lag={'R': 0.8, 'L': 0.0, 'hand': 1.0, 'H': 0.0})
    st = r.boots()
    lead = 'L' if w != 'rapier' else 'R'
    (x, z, y) = st[lead][0]
    t.steps(lead, (x, z, y), [(5, 10, x, z + 0.09, y, .05), (n - 10, n - 3, x, z, y, .04)], out=.15 if lead == 'L' else 0.05)
    rear = 'R' if lead == 'L' else 'L'
    t.steps(rear, st[rear][0], [], out=.2, heel=[(0, 4), (12, 24), (20, 20), (n - 3, 4)])
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.scatter', taken(t, 6, 19, 'powder', roll=0.3, line=0.45, quick=2.5), props=['powder'], marks={'props': 14})


def kindle(w):
    """The lamp lit again: a lucifer struck up the front of his coat, held off till it burns clean, and carried down to the lantern at his hip, which he has to bow to; shaken out as he straightens."""
    m = timing(w, 'kindle')
    n = m.frames
    f = np.arange(n + 1)
    r = stance.ready(w)
    sq = 0 if w != 'rapier' else 22
    F = lambda k, at, aim, pole=(0.75, -0.6, -0.1): holding(k, 'match', SPARK, at, aim, pole)
    look = lambda p, k: _gaze(k, p)
    low = turned(r, -4 + sq, 8, 0, hips=(0, 0.0, 0.0))
    strike0 = look((0.12, 1.02, 0.30), F(low, (0.13, 1.02, 0.205), (35, -48)))
    strike1 = look((0.14, 1.22, 0.36), F(turned(r, -8 + sq, 7, 0), (0.12, 1.24, 0.235), (40, -10)))
    flare = look((0.14, 1.46, 0.46), F(turned(r, -6 + sq, 3, 0), (0.15, 1.45, 0.45), (30, 52)))
    down = turned(r, 14 + sq * 0.6, 27, -17, hips=(0.03, -0.11, -0.07), share=(0.5, 0.6))
    cage = down.hips[0] + (down.T[0] @ np.array([0.29, -0.005, 0.02])) + np.array([0.035, -0.175, 0.012])  # the lamp hangs plumb from his belt, whichever way he leans
    bow = look(cage, F(down, cage, (28, -62), (0.85, -0.2, -0.45)))
    catch = look(cage, F(bent(down, (0, -0.008, 0)), cage + (0, -0.008, 0), (24, -66), (0.85, -0.2, -0.45)))
    shake = F(turned(r, 4 + sq, 10, -4, hips=(0.01, -0.03, -0.02), H=(4, 0, 0)), (0.52, 0.98, 0.14), (-50, -50), (0.6, -0.4, -0.7))
    first = 4 if w != 'rapier' else 6
    t = Take.keyed(n, run_on([(0, r), (first, strike0), (first + 3, strike1), (11, flare), (14, flare.copy()), (20, bow), (25, catch), (31, shake), (n, r)], 'match'), lag={'R': 0.6, 'L': 0.0, 'hand': 0.8, 'H': 0.0, 'hips': -0.5, 'B': -0.5})
    t.steps('R', r.boots()['R'][0], [], out=.2)
    t.steps('L', r.boots()['L'][0], [], out=.25)
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(0, n)).clasped(-0.235, pin=(0, n))
        t = Take.mix(t, k, np.maximum(M.ramp(f, 2, 0), M.ramp(f, n - 5, n)), legs=0.0)
    return Played(m, f'{w}.kindle', taken(t, first, 31, 'match', about=SPARK, roll=0.0, line=0.5), props=['match'], marks={'props': 30})


def _gaze(k, p, most=34.0):
    """The head turned to look at the place `p`, its chin no lower than `most` degrees."""
    d = np.asarray(p, float) - (k.head_at()[0] + (0, 0.12, 0.08))
    yaw, pitch = np.degrees(np.arctan2(d[0], d[2])), -np.degrees(np.arctan2(d[1], np.hypot(d[0], d[2])))
    k.H = M.euler([(float(np.clip(pitch * 0.72, -30, most)), float(np.clip(yaw, -60, 60)) * 0.8, 0)])
    return k


# ---- as he walks on -----------------------------------------------------------------------------------------------------------------------------------

@lru_cache(None)
def walking():
    """What these are laid over: square to the way he goes, his head up."""
    k = stance.ease('cane').copy()
    k.hips = np.array([[0.0, 0.90, 0.0]])
    k.B, k.T, k.C, k.H = (M.euler([v]) for v in ((1, 0, 0), (2, 0, 0), (4, 0, 0), (2, 0, 0)))
    return k


def belt(k, item, p, el=-70):
    """The hand at the pouches at the front of his belt, left of the buckle."""
    return holding(k, item, p, (0.175, 1.01 if item != 'gun' else 1.02, 0.205), (-6, el), (0.7, -0.3, -0.65))


def over_walk(cid, m, t, **kw):
    r = walking().boots()
    for s in 'RL':
        t.steps(s, r[s][0], [], out=.15)
    return Played(m, cid, t, **kw)


def drink():
    """The Laudanum: up from his belt with the thumb already off the cork, the neck of it to his lips and the head going back with it, one long pull, and the taste of it afterwards."""
    m = timing('cane', 'drink')
    n, it = m.frames, m.item
    b = walking()
    grip = np.array([0.0, -0.14, 0.02])
    H = lambda k, at, aim, pole=(0.85, -0.5, 0.1): holding(k, 'laudanum', grip, at, aim, pole)

    def lips(pitch, tip, lean, yaw=0.0):
        k = bent(b, C=(lean, yaw, 0), T=(lean * 0.5, yaw * 0.5, 0), H=(pitch, 0, 0))
        return holding(k, 'laudanum', MOUTH, head_point(k, LIPS)[0], (-5, tip), (0.85, -0.5, 0.15))

    keys = [(0, b), (4, belt(bent(b, C=(5, 4, 0), H=(15, 6, 0)), 'laudanum', grip, -78)), (9, H(bent(b, C=(1, 0, 0), H=(2, 2, 0)), (0.15, 1.42, 0.35), (-8, -38))), (13, lips(-8, 4, -2)),
            (17, lips(-22, 34, -5)), (it - 5, lips(-27, 44, -7)), (it - 2, lips(-31, 50, -8)), (it, lips(-26, 46, -5)), (it + 2, lips(-20, 32, -3)),
            (it + 6, H(bent(b, C=(5, -5, 2), H=(12, -11, 5)), (0.20, 1.36, 0.36), (6, -44))), (it + 10, H(bent(b, C=(5, 4, -1), H=(9, 9, -3)), (0.24, 1.15, 0.29), (4, -64))),
            (it + 14, belt(bent(b, C=(3, 2, 0), H=(4, -2, 0)), 'laudanum', grip, -80)), (n, b)]
    t = Take.keyed(n, run_on(keys, 'laudanum'), lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    touch(t, 'laudanum', MOUTH, head_point(t, LIPS), M.bump(t.t, 11, 13, it + 2, it + 4))
    return over_walk('drink', m, taken(t, 4, it + 14, 'laudanum', about=MOUTH, line=0.8, quick=1.6), props=['laudanum'], marks={'item': it, 'took': 4, 'props': it + 14})


def inject():
    """West's Reagent: held to the light and flicked, then round to the vein behind his jaw with the elbow high and the head laid over; the plunger goes home, and it takes him like a blow."""
    m = timing('cane', 'inject')
    n, it = m.frames, m.item
    b = walking()
    grip = np.array([0.0, -0.11, 0.02])
    H = lambda k, at, aim, pole=(0.85, -0.5, 0.1): holding(k, 'syringe', grip, at, aim, pole)

    def neck(out, C, head, aim=(94, -14)):
        k = bent(b, C=C, T=(C[0] * 0.5, C[1] * 0.5, C[2] * 0.5), H=head)
        return holding(k, 'syringe', NEEDLE, head_point(k, VEIN)[0] - way(*aim) * out, aim, (0.8, 0.25, 0.1))

    keys = [(0, b), (4, belt(bent(b, C=(5, 4, 0), H=(15, 6, 0)), 'syringe', grip, -72)), (10, H(bent(b, C=(2, 2, 0), H=(4, 8, -2)), (0.17, 1.54, 0.36), (-10, 70))),
            (13, H(bent(b, C=(2, 2, 0), H=(4, 8, -2)), (0.17, 1.545, 0.36), (-10, 72))), (14.5, H(bent(b, C=(3, 2, 0), H=(6, 8, -2)), (0.165, 1.525, 0.365), (-4, 66))),
            (16.5, H(bent(b, C=(2, 2, 0), H=(4, 8, -2)), (0.17, 1.54, 0.36), (-10, 72))), (22, neck(0.05, (0, -6, 5), (0, -16, 15))), (25, neck(0.0, (0, -7, 6), (0, -18, 18))),
            (it - 2, neck(-0.012, (4, -8, 7), (5, -20, 20))), (it, neck(-0.016, (6, -8, 8), (9, -21, 21))), (it + 2, neck(-0.008, (-7, -2, 5), (-12, -10, 13))),
            (it + 6, H(bent(b, C=(-9, 4, 2), H=(-17, 5, 4)), (0.44, 1.50, 0.26), (-30, 30))), (it + 11, H(bent(b, C=(9, 2, -1), H=(15, -4, -2)), (0.40, 1.20, 0.26), (-20, -30))),
            (it + 17, belt(bent(b, C=(4, 2, 0), H=(6, 2, 0)), 'syringe', grip, -76)), (n, b)]
    t = Take.keyed(n, run_on(keys, 'syringe'), lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    into = np.interp(t.t, [22, 25, it - 2, it, it + 2], [0.05, 0.0, -0.012, -0.016, -0.008])
    aim = way(94, -14)
    touch(t, 'syringe', NEEDLE, head_point(t, VEIN) - aim * into[:, None], M.bump(t.t, 20, 22, it + 2, it + 4))
    f = t.t.astype(float)
    shiver = np.exp(-np.maximum(f - it - 3, 0) / 7.0) * (f > it) * np.sin(2 * np.pi * (f - it) / 4.6)
    taken(t, 4, it + 17, 'syringe', about=NEEDLE, line=0.8, quick=1.6)
    t.add('C', np.stack([0.9 * shiver, 0 * f, 1.5 * shiver], -1)).add('H', np.stack([1.2 * shiver, 1.8 * shiver, 0 * f], -1))
    return over_walk('inject', m, t, props=['syringe'], marks={'item': it, 'took': 4, 'props': it + 17})


def hangs(k, p):
    """Where the point `p` of the lantern (metres from the ring it hangs by) is on the one-frame pose `k`: it hangs plumb from his belt, whichever way he leans."""
    return k.hips[0] + k.T[0] @ RING + np.asarray(p, float)


def pour():
    """An oil poured into the lantern (2026-12-28): the bottle out of his belt and the cork off with his thumb, his eye on it; then he bows over his hip with his elbow lifted out and holds its lip high over
    the lantern's outer side, and the oil falls in a thread past the glass into the filler of its tank. He tips it as it empties, gives it a shake for the last of it, and as the flame catches it and leaps
    his hand is away and his head up."""
    m = timing('cane', 'pour')
    n, it = m.frames, m.item
    b = walking()
    grip = np.array([0.0, -0.118, 0.02])
    H = lambda k, at, aim, pole=(0.85, -0.5, 0.1): holding(k, 'vial', grip, at, aim, pole)
    shake = {24: 0.040, 28: 0.018, 35: 0.012, it - 5: 0.008, it - 3.6: 0.034, it - 2.2: 0.004, it: 0.055}  # how far its lip is over `SPOUT`, by the frame

    def lip(t, tip, C, T, off=(0, 0, 0), az=-76.0, chin=36.0):
        k = bent(b, C=C, T=T)
        at = hangs(k, SPOUT) + (0, shake[t], 0) + np.asarray(off, float)
        return t, _gaze(holding(k, 'vial', MOUTH, at, (az, tip), (0.95, 0.2, -0.3)), hangs(k, SPOUT + (0, -0.12, 0))[None][0], chin)

    keys = [(0, b), (5, belt(bent(b, C=(6, 6, 0), H=(17, 8, 0)), 'vial', grip, -76)),
            (10, H(bent(b, C=(4, 3, 0), H=(15, 7, 0)), (0.175, 1.25, 0.33), (-10, -66))), (13, H(bent(b, C=(5, 4, -1), H=(17, 8, -1)), (0.185, 1.235, 0.335), (-4, -58))),
            (15, H(bent(b, C=(4, 5, -2), H=(16, 10, -2)), (0.20, 1.215, 0.325), (-16, -64))),
            lip(24, -18, (9, 9, -7), (6, 5, -3), (0.012, 0, 0.014), -66.0), lip(28, 8, (12, 10, -10), (8, 6, -5)), lip(35, 20, (13, 11, -11), (8, 6, -5)), lip(it - 5, 31, (14, 11, -12), (8, 6, -5)),
            lip(it - 3.6, 20, (13, 11, -11), (8, 6, -5)), lip(it - 2.2, 35, (14, 11, -12), (8, 6, -5)), lip(it, 4, (11, 9, -9), (7, 5, -4), (0.03, 0.0, 0.02), -70.0),
            (it + 4, _gaze(H(bent(b, C=(-3, 8, -3), T=(1, 4, -2)), (0.40, 1.13, 0.26), (-44, -34), (0.95, 0.0, -0.1)), (0.31, 0.78, 0.05), 24.0)),
            (it + 11, H(bent(b, C=(3, 4, -1), H=(8, 9, -2)), (0.22, 1.16, 0.32), (-12, -62))), (it + 19, belt(bent(b, C=(4, 2, 0), H=(7, 0, 0)), 'vial', grip, -79)), (n, b)]
    t = Take.keyed(n, run_on(keys, 'vial'), lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    over = np.stack([t.hips[i] + t.T[i] @ RING + SPOUT for i in range(n + 1)])
    over[:, 1] += np.interp(t.t, list(shake), list(shake.values()))
    touch(t, 'vial', MOUTH, over, M.bump(t.t, 25, 28, it - 2.2, it - 0.5))
    return over_walk('pour', m, taken(t, 5, it + 19, 'vial', about=MOUTH, line=0.8, quick=1.8), props=['vial'], marks={'item': it, 'took': 5, 'props': it + 19})


def hood():
    """The lantern's shutter let down or drawn up (2026-12-28): his hand comes down over the top of it, takes it between finger and thumb and gives it a turn, and is gone again; a glance goes with it."""
    m = timing('cane', 'hood')
    n, it = m.frames, m.item
    b = walking()

    def at(off, aim, C, T, chin=24.0):
        k = bent(b, C=C, T=T)
        p = hangs(k, KNOB) + np.asarray(off, float)
        return _gaze(holding(k, 'match', SPARK, p, aim, (0.95, -0.1, -0.3)), p, chin)

    keys = [(0, b), (it - 4, at((0.012, 0.05, 0.014), (-30, -66), (5, 8, -8), (4, 5, -5))), (it - 1.5, at((0, 0, 0), (-26, -74), (7, 9, -10), (5, 6, -6))),
            (it + 1, at((0.004, -0.016, 0.0), (26, -72), (8, 10, -11), (6, 6, -6))), (it + 4, at((0.004, -0.014, 0.002), (30, -72), (8, 9, -10), (6, 6, -6))),
            (it + 8, at((0.05, 0.06, 0.05), (-10, -60), (3, 5, -5), (3, 3, -3), 12.0)), (n, b)]
    t = Take.keyed(n, run_on(keys, 'match'), lag={'R': 0.0, 'L': 0.0, 'hand': 0.6, 'H': 0.5, 'C': -0.4, 'T': -0.6, 'B': 0.0, 'hips': 0.0})
    return over_walk('hood', m, taken(t, it - 2, it + 4, 'match', about=SPARK, line=0.6, quick=2.2), props=[], marks={'item': it})


DOOR = 0.56  # metres before his feet the leaf of the door is (`SHUT_IN.arm` in src/data/lifeTuning.ts)
KNUCKLES = np.array([-0.022, -0.118, -0.01])  # where a closed left hand meets the wood, in the hand's own frame
PALM_DOWN = (-0.78, 0.60, 0.10)  # which way his thumb is as he raps: the hand turned over far enough that its middle knuckles come to the wood before the little finger's


def knock():
    """At a lit door: his free hand up before his face and three raps of the knuckles, thrown from the wrist, each let spring back; then the hand waits by the wood, and his head goes over to it to hear
    who is there."""
    m = timing('cane', 'knock')
    n, raps = m.frames, m.d['raps']
    b = walking()

    def hand(k, at, fingers, thumb=(-0.55, 0.80, 0.10), pole=(0.42, -0.88, -0.20)):
        f, u = M.unit(np.array(fingers, float)), np.array(thumb, float)
        k.hand['L'] = M.T(k.C) @ M.look(f[None], M.unit(u - f * (u @ f))[None])
        k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
        return k.put_wrist('L', np.asarray(at, float)[None] - np.einsum('nij,j->ni', k.C @ k.hand['L'], KNUCKLES)).elbowed('L')

    # (his hips stay where his stride has them: the reach is his ribs' and his arm's)
    near = lambda lean=8.0, H=(2, 3, 0), turn=-10: bent(b, (0, -0.006, 0), T=(lean * 0.4, turn * 0.5, 0), C=(lean, turn, 0), H=H)
    lift = hand(near(4, (3, 2, 0), -4), (0.21, 1.21, 0.33), (-0.34, 0.14, 0.93), pole=(0.25, -0.92, -0.30))  # (led by the wrist: the hand hangs back a little and no more)
    cock = lambda y=1.50, off=0.115: hand(near(), (0.125, y, DOOR - off), (0.0, 0.90, 0.42), PALM_DOWN)
    hit = lambda y=1.43, off=0.0: hand(near(9.5, (3, 3, 0), -12), (0.115, y, DOOR - off), (0.05, 0.44, 0.90), PALM_DOWN)
    spring = lambda y=1.45: hand(near(8.8), (0.12, y, DOOR - 0.03), (0.03, 0.62, 0.78), PALM_DOWN)
    wait = hand(near(6, (4, -10, 8), -6), (0.14, 1.40, DOOR - 0.12), (-0.05, 0.60, 0.80))
    hear = hand(near(8, (5, -24, 13), -2), (0.155, 1.37, DOOR - 0.13), (-0.10, 0.54, 0.84))
    keys = [(0, b), (7, lift), (raps[0] - 5, cock(1.505, 0.13))]
    for i, r in enumerate(raps):
        if i:
            keys.append((r - 4.5, cock(1.485, 0.095)))
        keys += [(r, hit(1.43 - 0.004 * i)), (r + 1.8, spring(1.45 - 0.004 * i))]
    keys += [(raps[-1] + 7, wait), (raps[-1] + 13, hear), (n, b)]
    t = Take.keyed(n, keys, lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')})
    return over_walk('knock', m, t.elbowed('L', pin=(0, n)), marks={f'rap{i}': r for i, r in enumerate(raps)})


def build():
    return [c for w in WEAPONS for c in (shoot(w), throw(w), scatter(w), kindle(w))] + [drink(), inject(), pour(), hood(), knock()]

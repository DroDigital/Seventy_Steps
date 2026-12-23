"""The quiet ones (2026-12-22): the sword-cane's blade put away when a fight is over (`cane.sheathe`), the kneel before an Elder Sign with whatever weapon he leans
on or lays by (`<weapon>.kneel`, the game reads it by how far down he is), and the two long acts of the last fights, the incantation out of the little black book and his ten seconds at the
Alert's wheel. What is held in two hands is put together by its own shape, the blade down the middle of its sheath, each hand on the wheel's rim."""
import numpy as np
from clipkit import Timing, timing, LENGTH
from clips import stance
from clips.items import bent, turned, way
from model_arms import ends
from motion import maths as M
from motion.take import AT, SIDES, SIGN, Played, Take, through

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')
COLLAR = 0.124  # how far down the sword-cane the sheath's mouth is when the blade is home (model_arms.py), and the blade's length to its point
POINT = 0.90


# ---- the sword-cane -----------------------------------------------------------------------------------------------------------------------------------

def sheathe():
    """The blade put away: the mouth of the sheath held at his left hip, the point laid into it from over his shoulder and run home by the half, then the stick, whole again, set down
    beside his boot."""
    n, home = 46, 22
    m = Timing('cane', 'sheathe', {'frames': n})
    r, e = stance.ready('cane'), stance.ease('cane')
    f = np.arange(n + 1.0)
    to = (-160, -50)  # which way the sheath lies, its foot behind him and down

    def pair(k, mouth, depth, pole=(-0.75, 0.15, -0.5)):
        """Both hands: the sheath's mouth at a place, the blade `depth` metres down from the hilt at that mouth."""
        stance.wrist(k, 'L', mouth, to, None, (0.75, -0.35, -0.6))
        o, W, _ = k.held('L', 'sheath')
        k.put_wrist('L', k.wrist_at('L') + np.array([mouth]) - (o + W @ np.array([0, 0, 0.02])))
        k.pole['R'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
        k.aim([(0, to)])
        o, W = k.weapon()
        k.put_wrist('R', k.wrist_at('R') + np.array([mouth]) - (o + W @ np.array([0, -depth, 0.02])))
        return k.free('R')

    look = lambda k, h: setattr(k, 'H', M.euler([h])) or k
    over = pair(look(turned(r, 34, 5, 0, hips=(0, 0.01, 0.0)), (12, 22, 0)), (0.245, 0.99, -0.03), POINT + 0.04)
    enter = pair(look(turned(r, 34, 6, 0, hips=(0, 0.015, 0.0)), (16, 26, 0)), (0.245, 0.99, -0.03), POINT - 0.03)
    seat = pair(look(turned(r, 10, 6, 0, hips=(0, 0.03, 0.005)), (14, 14, 0)), (0.21, 1.02, 0.12), COLLAR)
    lift = e.copy()
    lift.C, lift.H = M.euler([(5, -8, 0)]), M.euler([(8, -6, 0)])
    stance.wrist(lift, 'R', (-0.22, 1.10, 0.27), (30, -72), None, (-0.7, -0.5, -0.5))
    lift.free('R', most=60.0)
    stance.wrist(lift, 'L', (0.27, 1.02, 0.15), None, None, (0.7, -0.4, -0.6))
    t = Take.keyed(n, [(0, r), (7, over), (9, enter), (home - 2, seat), (home + 2, seat), (34, lift), (n, e)], lag={k: 0.0 for k in ('hips', 'B', 'T', 'C', 'H', 'R', 'L', 'hand')}).calm('L').turn('L', 0, 7)
    # the blade kept in the sheath's line from when its point is in until it is home
    w = M.bump(f, 6, 9, home + 1, home + 5)
    depth = np.interp(f, [0, 7, 9, home - 2, n], [POINT + 0.04, POINT + 0.04, POINT - 0.03, COLLAR, COLLAR])
    o, W, _ = t.held('L', 'sheath')
    d, mouth = -W[:, :, 1], o + W @ np.array([0, 0, 0.02])
    _, Wr, g = t.held('R')
    t.hand['R'] = M.between(t.hand['R'], M.T(t.C) @ (M.aligned(-Wr[:, :, 1], d) @ Wr) @ g[:3, :3].T, w)
    o, Wr = t.weapon()
    t.put_wrist('R', t.wrist_at('R') + mouth - (o + np.einsum('nij,nj->ni', Wr, np.stack([0 * f, -depth, 0 * f + 0.02], -1))), w)
    t.easy('R', pin=[0, 1, 2, n - 2, n - 1, n]).calm('R', 0.2)
    return Played(m, 'cane.sheathe', t, root=np.zeros((n + 1, 3)), props=['sheath'], drawn=True, marks={'props': home})


# ---- before an Elder Sign ------------------------------------------------------------------------------------------------------------------------------

def over(k):
    """His left hand laid over the right fist: the palm down on its knuckles, the fingers closed across them, the forearm in from his left side."""
    at = k.wrist_at('R') + (k.C @ k.hand['R']) @ np.array([0.0, -0.075, 0.0])
    fingers = M.unit(np.repeat([[-0.90, -0.34, 0.26]], len(at), 0))
    thumb = M.unit(np.repeat([[0.10, -0.42, -0.90]], len(at), 0))
    k.hand['L'] = M.T(k.C) @ M.look(fingers, thumb)
    k.pole['L'] = np.einsum('nji,nj->ni', k.C, np.repeat([M.unit(np.array([0.8, -0.55, -0.25]))], len(at), 0))
    k.put_wrist('L', at + np.array([0.0, 0.052, 0.0]) - (k.C @ k.hand['L']) @ np.array([-0.018, -0.070, 0.0]))
    return k.easy('L')


def foot_of(t, w):
    """(n,) how high the far end of the weapon in his right hand is."""
    o, W = t.weapon()
    return np.min([o[:, 1] + (W @ np.array(p, float))[:, 1] for p in ends(w)], axis=0)


def within(shoulder, at, soft=0.45, most=0.55):
    """A hand's way kept within an arm's easy reach of the shoulder it hangs from: past `soft` metres it is held back more and more, and is never `most` away, so an elbow does not snap straight."""
    d = at - shoulder
    far = np.linalg.norm(d, axis=1, keepdims=True)
    held = np.where(far > soft, soft + (most - soft) * np.tanh((far - soft) / (most - soft)), far)
    return shoulder + d * held / np.maximum(far, 1e-6)


def kneel(w):
    """Down on the right knee: the weapon stood on its point (or the axe on its head) before him, the left hand laid over the right on it, his weight let down upon them both, and last of all his brow
    bent to them; the razor's hand goes to his thigh, the rapier's down beside it with the point laid to the ground before him, and the other to his knee. Backward, as he gets up, his head comes up first and his hands stay where they are until he is half way up."""
    n = 54
    m = Timing(w, 'kneel', {'frames': n})
    f = np.arange(n + 1.0)
    t = Take.perform('kneel', through([(0, 1), (8, 7), (20, 20), (32, 32), (44, 45), (n, 57)], n), still=True, weapon=w)
    e = stance.ease(w)
    t.slide((-t.hips[0, 0], 0, -t.hips[0, 2]))
    down = M.ramp(f, 20, n - 4)
    t.add('spine', np.stack([9 * down, 0 * down, 0 * down], -1))
    t.H = M.between(M.between(t.H, M.euler(np.repeat([[9.0, 0.0, 0.0]], n + 1, 0)), 0.8), M.euler(np.repeat([[34.0, 0.0, 0.0]], n + 1, 0)), M.ramp(f, 29, n - 1))
    last = t.at([n])
    x, z = last.hips[0, 0], last.hips[0, 2]
    L = LENGTH[w]
    by_him = w in ('razor', 'rapier')
    if by_him:
        if w == 'razor':
            stance.wrist(last, 'R', (x - 0.20, 0.60, z + 0.20), (20, -20), (30, 40), (-0.8, 0.0, -0.6))
        else:
            at = np.array([x - 0.27, 0.60, z + 0.06])
            for _ in range(4):
                stance.wrist(last, 'R', at, (14, -np.degrees(np.arcsin((at[1] - 0.012) / L))), None, (-0.7, -0.2, -0.7))
                at[1] += 0.012 - float(foot_of(last, w)[0])
        last.free('R', most=60.0)
        if w == 'rapier':
            last.put_wrist('R', last.wrist_at('R') + (0, 0.012 - float(foot_of(last, w)[0]), 0))
        stance.wrist(last, 'L', (x + 0.12, 0.625, z + 0.40), None, None, (0.8, 0.1, -0.5))
        last.loose('L', bend=(-6.0, 0.0, 0.0))
    else:
        top = {'cane': 0.90, 'axe': 0.88, 'cutlass': 0.755}[w]
        at = np.array([x - 0.035, top, z + {'cane': 0.40, 'axe': 0.40, 'cutlass': 0.42}[w]])
        for _ in range(5):  # its point on the ground before his knee
            fall = min(top - 0.01, L - 0.004)
            out = np.sqrt(max(L ** 2 - fall ** 2, 0.0))
            stance.wrist(last, 'R', at, (-4, -np.degrees(np.arctan2(fall, max(out, 1e-3)))), None, (-0.8, -0.62, -0.1))
            top += 0.012 - float(foot_of(last, w)[0])
            at[1] = top
        last.put_wrist('R', last.wrist_at('R') + (0, 0.012 - float(foot_of(last, w)[0]), 0))

    gone = {'R': (13, 32), 'L': (14, 33)} if by_him else {'R': (3, 27), 'L': (10, 32)}  # when each hand goes to its place

    def whole(last, best=True):
        k = Take.mix(e.at(np.zeros(n + 1)), t, M.ramp(f, -1, 14), legs=M.ramp(f, 0, 14))
        for s in SIDES:  # his arms as they hang, and each hand then to its own place in the world, where it stays while the rest of him goes down behind it
            k.hand[s][:], k.pole[s][:], k.wrist[s][:], k.clav[s][:] = e.hand[s], e.pole[s], e.wrist[s], e.clav[s]
            go = M.ramp(f, *gone[s])
            k.clav[s] = M.between(k.clav[s], np.repeat(last.clav[s], n + 1, 0), go)
            at, to = k.wrist_at(s), last.wrist_at(s)[0]
            way = at + (to - at) * go[:, None] + np.stack([0 * go, 0.12 * go * (1 - go), 0 * go], -1)
            k.put_wrist(s, way + (within(k.shoulder(s), way) - way) * M.ramp(f, 0, 14)[:, None])
            k.hand[s] = M.T(k.C) @ M.between(k.C @ k.hand[s], np.repeat(last.C @ last.hand[s], n + 1, 0), go)
            pole = M.unit(np.einsum('nij,nj->ni', k.C, k.pole[s]) * (1 - go)[:, None] + (last.C[0] @ last.pole[s][0]) * go[:, None])
            k.pole[s] = np.einsum('nji,nj->ni', k.C, pole)
        if w != 'razor':  # it goes round in his fist on its way to the ground, as his wrist likes, and nothing goes through the floor
            if best:
                k.rolling('R', w=M.bump(f, 1, 7, 24, 34))
            low = np.minimum(foot_of(k, w) - 0.012, 0)
            k.put_wrist('R', k.wrist_at('R') - np.stack([0 * low, low, 0 * low], -1))
        return k.easy('R', most=70.0, pin=[0, 1, 2]).calm('R', 0.1).calm('L')

    if by_him:
        t = whole(last)
    else:  # the weapon rolled in his fist to where neither wrist is wrung on the way or at the end
        best = None
        _, W, g = last.held('R')
        d, edge = -W[:, :, 1], W[:, :, 2]
        for a in np.radians(np.arange(0, 360, 24.0)):
            k = last.copy()
            k.hand['R'] = M.T(k.C) @ M.look(d, edge * np.cos(a) + np.cross(d, edge) * np.sin(a)) @ g[:3, :3].T
            for _ in range(3):  # (it turns about its own line, which does not go through his wrist)
                k.easy('R', most=60.0).put_wrist('R', k.wrist_at('R') + (0, 0.012 - float(foot_of(k, w)[0]), 0))
            over(k)
            end, k = k, whole(k, False)
            quick = np.max([np.linalg.norm(M.rotvec(M.T(H[:-1]) @ H[1:]), axis=1).max() for H in (k.C @ k.hand['R'], k.C @ k.hand['L'])])
            cost = sum(float((np.maximum(0, np.abs(tw) - 60) ** 2).mean() + (np.maximum(0, bend - 45) ** 2).mean()) for tw, bend in (k.strain(s) for s in SIDES)) + 2e4 * max(0.0, quick - 0.12) ** 2
            if best is None or cost < best[0]:
                best = (cost, end)
        t = whole(best[1])
    return Played(m, f'{w}.kneel', t, root=np.zeros((n + 1, 3)), marks={})


# ---- the incantation ---------------------------------------------------------------------------------------------------------------------------------

def chant():
    """Read aloud from the little black book held open on his left palm: the other arm rises with his voice until he is reading to the sky, and comes down like a sentence on the thing before him."""
    m = timing('cane', 'chant')
    n = m.frames
    r = stance.ready('cane')
    f = np.arange(n + 1.0)

    def key(C, H, book, R, hips=(0, 0, 0), T=None):
        k = r.copy()
        k.shift([(0, hips)])
        T = T or (C[0] * 0.5, C[1] * 0.6, C[2] * 0.5)
        k.B, k.T, k.C, k.H = M.euler([(C[0] * 0.2, C[1] * 0.35 - 6, 0)]), M.euler([T]), M.euler([C]), M.euler([H])
        k.pole['L'] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([[0.7, -0.7, -0.15]])))
        at, tip = book
        for _ in range(2):
            k.aim([(0, (4, -90 + tip, 4, tip))], s='L', item='book')
            o, W, _g = k.held('L', 'book')
            k.put_wrist('L', k.wrist_at('L') + np.array([at]) - (o + W @ np.array([0, -0.095, 0.09])))
        k.easy('L')
        stance.wrist(k, 'R', *R)
        return k

    low = ((0.05, 1.24, 0.40), 38)
    keys = [(0, r), (15, key((10, -8, 0), (25, 4, 0), low, ((-0.42, 1.00, 0.08), (40, -28), (110, -30), (-0.7, -0.4, -0.6)))),
            (42, key((9, -6, 0), (27, 3, 0), low, ((-0.50, 1.14, 0.14), (52, -8), (100, -40), (-0.6, -0.7, -0.4)))),
            (68, key((5, -8, 0), (22, 4, 0), ((0.05, 1.26, 0.40), 40), ((-0.54, 1.38, 0.14), (66, 24), (80, -50), (-0.5, -0.8, -0.3)))),
            (92, key((-3, -10, -2), (4, 6, 0), ((0.06, 1.31, 0.41), 44), ((-0.47, 1.78, 0.12), (62, 58), (60, -30), (-0.7, -0.5, -0.4)), (0, 0.02, -0.02))),
            (116, key((-10, -8, -3), (-20, 4, 0), ((0.07, 1.36, 0.42), 48), ((-0.27, 1.95, 0.12), (40, 78), (20, -10), (-0.8, -0.2, -0.4)), (0, 0.035, -0.035))),
            (132, key((-11, 6, 4), (-23, -3, 0), ((0.09, 1.37, 0.40), 48), ((-0.11, 1.89, 0.20), (-50, 74), (-20, -10), (-0.8, -0.1, -0.4)), (0.01, 0.035, -0.035))),
            (146, key((-13, -26, -4), (-14, 14, 0), ((0.12, 1.36, 0.36), 46), ((-0.42, 1.92, -0.16), (140, 62), (30, 20), (-0.8, -0.2, -0.5)), (0, 0.03, -0.055))),
            (155, key((14, 14, 2), (3, -4, 0), ((0.20, 1.20, 0.32), 40), ((-0.10, 1.44, 0.60), (-1, 1), (0, -89), (-0.7, -0.7, -0.1)), (0, -0.075, 0.09))),
            (166, key((13, 13, 2), (3, -4, 0), ((0.20, 1.18, 0.32), 38), ((-0.10, 1.43, 0.59), (-1, 0), (0, -89), (-0.7, -0.7, -0.1)), (0, -0.075, 0.085))), (n, r)]
    t = Take.keyed(n, keys, lag={'hips': -1.0, 'B': -1.0, 'T': -0.5, 'H': 0.0, 'R': 0.6, 'L': 0.0, 'hand': 1.2})
    voice = np.interp(f, [0, 20, 90, 140, 155, n], [0, 0.6, 1.0, 1.6, 0.4, 0])
    breath, shake = np.sin(2 * np.pi * f / 58), np.sin(2 * np.pi * f / 9.3) * np.sin(2 * np.pi * f / 37)
    t.add('C', np.stack([-1.1 * breath * voice, 0 * f, 0.5 * shake * voice], -1))
    t.reach('R', np.stack([0 * f, 0.012 * breath * voice, 0.006 * shake * voice], -1))
    b = r.boots()
    t.steps('R', b['R'][0], [(147, 154, -0.17, 0.30, -12, .12, 4), (168, n - 3, *b['R'][0], .05)], out=.2, heel=[(0, 5), (20, 2), (110, 16), (140, 22), (156, 0), (n, 5)])
    t.steps('L', b['L'][0], [], out=.15, heel=[(0, 0), (150, 0), (156, 16), (166, 14), (n - 4, 0)])
    return Played(m, 'chant', t.easy('R', most=60.0).calm('R', 0.2).supple('R', bend=66.0, twist=100.0), props=['book'])


# ---- at the wheel ------------------------------------------------------------------------------------------------------------------------------------

WHEEL, RIM = np.array([0.0, 1.16, 0.50]), 0.32  # the Alert's wheel, in his frame: before his belly, its rim at arm's length


def helm():
    """Set wide at the Alert's wheel, his eyes over the bows: the deck's roll and pitch are three slow swells that he rides with his hips, and he turns the wheel against them, hand over hand."""
    m = timing('cane', 'helm')
    n = m.frames
    f = np.arange(n + 1.0)
    step = lambda a, b: M.ramp(f, a, b)
    swell = lambda terms, late=0.0: sum(a * np.sin(2 * np.pi * (f - late) / p + h) for a, p, h in terms)
    at = step(6, 32) * (1 - step(n - 30, n - 4))  # at the wheel
    sea = step(14, 60) * (1 - step(n - 54, n - 8)) * (1 + 0.6 * np.exp(-((f - 215) / 28) ** 2) + 0.5 * np.exp(-((f - 425) / 30) ** 2))
    ROLL = [(5.0, 240, 0.7), (3.2, 160, 2.1), (1.8, 96, 4.0), (1.0, 60, 1.0)]
    roll, late = swell(ROLL) * sea, swell(ROLL, 9.0) * sea
    pitch = swell([(3.0, 160, 1.3), (2.0, 120, 0.2), (1.2, 96, 2.2)]) * sea
    heave = swell([(0.016, 120, 2.7), (0.009, 80, 0.4)]) * sea
    scan = swell([(1.0, 240, 0.3), (0.5, 120, 2.0), (0.25, 48, 1.0)]) * sea
    # the wheel: (frame, degrees it is put over by, which hand lets go to take it higher up after); they sum to nothing
    base, psi, slip, off, cur = {'R': 58.0, 'L': -58.0}, 0 * f, {s: 0 * f for s in SIDES}, {s: 0 * f for s in SIDES}, 0.0
    now = {'R': 0.0, 'L': 0.0}
    for a, d, s in [(66, 26, 'R'), (150, -20, 'L'), (232, 32, 'R'), (316, -26, 'L'), (392, 18, 'R'), (466, -30, 'L'), (498, 0, 'R')]:
        psi = psi + d * step(a, a + 22)
        cur += d
        slip[s] = slip[s] + (-cur * 0.85 - now[s]) * step(a + 25, a + 38)
        off[s] = np.maximum(off[s], 0.07 * np.sin(np.pi * np.clip((f - a - 25) / 13, 0, 1)))
        now[s] = -cur * 0.85
    work = np.gradient(psi)
    k = stance.ease('cane').at(np.zeros(n + 1))
    t = k.copy()
    Z = 0 * f
    t.hips = np.stack([-0.012 * roll, 0.812 + heave, -0.02 + 0.008 * pitch], -1)
    t.B = M.euler(np.stack([4 + 0.5 * pitch, 2.4 * work, -0.6 * roll], -1))
    t.T = M.euler(np.stack([8 + 0.6 * pitch, 4.5 * work + 1.5 * scan, -0.35 * late - 1.6 * work], -1))
    t.C = M.euler(np.stack([13 + 0.7 * pitch, 7.0 * work + 2.5 * scan, 0.15 * late - 3.2 * work], -1))
    t.H = M.euler(np.stack([1 + 0.4 * pitch, 15 * scan, 0.45 * roll], -1))
    for s in SIDES:
        a = np.radians(base[s] + psi + slip[s])
        out = np.stack([-np.sin(a), np.cos(a), Z], -1)
        run = np.stack([-np.cos(a), -np.sin(a), Z], -1) * (1 if s == 'R' else -1)  # the rim's way, down and round
        rim = WHEEL + out * (RIM + 0.4 * off[s])[:, None] + np.stack([Z, Z, -off[s]], -1)
        # the fist closed on the rim, the knuckles over its far side and the back of the hand up along the forearm
        so = t.shoulder(s)
        fore = M.unit(rim - so + np.array([0.0, 0.22, 0.0]))
        fingers = M.unit(fore - run * (fore * run).sum(-1, keepdims=True))
        t.hand[s] = M.T(t.C) @ M.look(fingers, -run)
        palm = (t.C @ t.hand[s]) @ np.array([0.012 if s == 'R' else -0.012, -0.076, 0.0])
        t.pole[s] = np.einsum('nji,nj->ni', t.C, np.repeat([M.unit(np.array([SIGN[s] * 0.75, -0.65, -0.1]))], n + 1, 0))
        t.put_wrist(s, rim - palm)
        t.easy(s, most=50.0)
    t = Take.mix(k, t, at)
    t.steps('R', stance.ease('cane').boots()['R'][0], [(9, 22, -0.24, 0.10, -18, .05), (426, 435, -0.27, 0.12, -20, .035), (518, 527, -0.24, 0.10, -18, .035), (574, 588, *stance.ease('cane').boots()['R'][0], .05)], out=.3)
    t.steps('L', stance.ease('cane').boots()['L'][0], [(3, 16, 0.23, -0.10, 18, .05), (258, 266, 0.26, -0.08, 20, .035), (500, 508, 0.23, -0.10, 18, .035), (566, 580, *stance.ease('cane').boots()['L'][0], .05)], out=.3)
    return Played(m, 'helm', t, bare=1)


def build():
    return [sheathe(), *(kneel(w) for w in WEAPONS), chant(), helm()]

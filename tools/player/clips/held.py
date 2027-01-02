"""What has him in its hands (2026-12-29, docs/AFFLICTIONS.md §5): eight ways of being held, each a loop in which he fights for his life (`held.<style>`, one for all his weapons: src/data/holdStyles.ts),
and the four ways out of a hold for each weapon, since he comes out of it on guard with the one he has (`<weapon>.tear`, `.kickoff`, `.flung`, `.dropped`).

A struggle goes in bouts: he strains, it fails him, he gets a breath, and strains again another way, the second bout never the first over again. The ribs begin it, the head and the limbs come after, and what
is held against a weight shivers with it. The weapon stays in his right hand, out to his side or trailed, where no length of it can come to his own body. src/render/playerHeld.ts plays these.
"""
import numpy as np
import frame as F
import solve as S
from clipkit import timing, LENGTH
from clips import dodges, hurts, stance
from clips.items import turned
from motion import wrist, maths as M
from motion.take import AT, BALL, SIDES, SIGN, Played, Take, stride

WEAPONS = ('cane', 'axe', 'razor', 'cutlass', 'rapier')


# ---- keys ----------------------------------------------------------------------------------------------------------------------------------------------

def hand(k, at, fingers, palm, pole=(0.7, -0.7, 0.0), s='L'):
    """An empty hand of a key pose: its palm's middle at the place `at`, its fingers pointing `fingers`, its palm facing `palm`, the elbow toward `pole` (all in his actor's axes)."""
    f, p = M.unit(np.array(fingers, float)), np.array(palm, float)
    p = M.unit(p - f * (p @ f))
    thumb = np.cross(p, f) if s == 'L' else np.cross(f, p)
    k.hand[s] = M.T(k.C) @ M.look(f[None], thumb[None])
    k.pole[s] = np.einsum('nji,nj->ni', k.C, M.unit(np.array([pole], float)))
    return k.put_wrist(s, np.asarray(at, float)[None] - np.einsum('nij,j->ni', k.C @ k.hand[s], (0.0, -0.085, 0.0)))


def key(hips, B=(0, 0, 0), T=(0, 0, 0), C=(0, 0, 0), H=(0, 0, 0), R=None, L=None, w='cane'):
    """A key pose: the pelvis's place, the pelvis, waist, ribs and head turned from upright, the weapon's hand `R` as stance.pose has it, the empty one `L` = (place of the palm, fingers, palm[, elbow])."""
    k = stance.pose(stance.ready(w), hips, B, T, C, H, R=R)
    return hand(k, *L) if L is not None else k


def cyc(keys, n):
    """Keys of a loop of `n` frames, three times over: what is made of them is cut out of the middle."""
    return [(k[0] + n * c, *k[1:]) for c in range(3) for k in keys]


def paces(moves, n):
    """The same of the steps of a loop (`Take.steps`): each lifted and set down once a round."""
    return [(lift + n * c, land + n * c, *to) for c in range(3) for lift, land, *to in moves]


def tread(t, s, start, moves, heel, out=0.0):
    """The footwork of a man who gets no footing: a boot on its ball at `start` (x, z, yaw), its heel up by the curve `heel` (degrees), picked up and set down for each of `moves` (lift, land, x, z,
    yaw, height, how far the toe drops on the way) with no more turn in it from frame to frame than an ankle has (`Take.steps` is for strides, and lets a raised heel go as the boot leaves)."""
    f = t.t.astype(float)
    x, z, yaw = start
    X, Z, Y = (np.full(t.n, float(v)) for v in start)
    P, L, air = t.curve(heel)[:, 0].copy(), np.zeros(t.n), np.zeros(t.n)
    for lift, land, nx, nz, nyaw, high, drop in moves:
        u = np.clip((f - lift) / (land - lift), 0, 1)
        e, bell = M.smooth(u), np.sin(np.pi * u) ** 2
        X, Z, Y = X + (nx - x) * e, Z + (nz - z) * e, Y + (nyaw - yaw) * e
        P, L, air = P + drop * bell, L + high * np.sin(np.pi * u) ** 1.3, air + bell
        x, z, yaw = nx, nz, nyaw
    P = np.maximum(P, 0)
    h = np.radians(Y)
    ball = np.stack([X + np.sin(h) * S.BALL, S.GROUND + L, Z + np.cos(h) * S.BALL], -1)
    t.foot[s] = M.euler(np.stack([P, Y, 0 * P], -1))
    t.ankle[s] = ball - t.foot[s] @ BALL
    t.toe[s] = np.minimum(S.BEND, P) * (1 - 0.6 * air)
    t.knee[s] = M.unit(np.stack([np.sin(h) + SIGN[s] * out, 0 * h, np.cos(h)], -1))
    return t


def cycled(n, keys, lag=None):
    """A loop's three rounds through its key poses."""
    keys = cyc(keys, n)
    keys.append((3 * n, keys[0][1]))
    return Take.keyed(3 * n, keys, lag=lag)


def middle(t, n, over=14):
    """The second of the three rounds, its last frames gone over into the end of the first, which its own beginning follows: so it joins on to itself."""
    f = np.arange(n, 2 * n)
    return Take.mix(t.at(f), t.at(f - n), M.ramp(f, 2 * n - 1 - over, 2 * n - 1))


def shiver(t, n, keys, parts, beats=(17, 23), seed=1):
    """What is held against a weight shakes with it: a small tremor of a few uneven beats over the loop, as strong as `keys` [(frame, 0 to 1)] says, laid on `parts` {part: degrees}."""
    k = t.curve(cyc(keys, n))[:, 0]
    rng = np.random.default_rng(seed)
    for part, deg in parts.items():
        a = rng.uniform(0, 2 * np.pi, (3, 2))
        u = 2 * np.pi * t.t / n
        t.add(part, np.stack([deg * k * (0.62 * np.sin(beats[0] * u + p) + 0.38 * np.sin(beats[1] * u + q)) for p, q in a], -1))
    return t


def _gauss(v, wide):
    r = int(3 * wide + 1)
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / wide) ** 2)
    pad = np.pad(v, ((r, r), *((0, 0),) * (v.ndim - 1)), mode='edge')
    return np.tensordot(k / k.sum(), np.stack([pad[i:len(pad) - 2 * r + i] for i in range(2 * r + 1)]), 1)


def evened(t, s, wide=2.2):
    """An arm's quickest turns taken out of it: its elbow's way and its hand's turn on the ribs gone over by `wide` frames to either side."""
    t.pole[s] = M.unit(_gauss(t.pole[s], wide))
    u, _, v = np.linalg.svd(_gauss(t.hand[s], wide * 0.8))
    u[:, :, 2] *= np.linalg.det(u @ v)[:, None]
    t.hand[s] = u @ v
    return t


def outside(t, s='L', least=1.32):
    """A hand that would go into his own breast brought out before it, over the frames about it."""
    chest = t.hips + t.T @ AT['chest']
    for _ in range(3):
        wrist = t.wrist_at(s)
        need = np.zeros(t.n)
        for off in (0.0, -0.08):
            p = np.einsum('nji,nj->ni', t.C, wrist + np.einsum('nij,j->ni', t.C @ t.hand[s], (0.0, off, 0.0)) - chest)
            by = M.smooth((p[:, 1] + 0.14) / 0.08) * (1 - M.smooth((p[:, 1] - 0.32) / 0.08))
            z = 0.01 + 0.125 * np.sqrt(np.maximum(least ** 2 - (p[:, 0] / 0.165) ** 2, 0))
            need = np.maximum(need, (z - p[:, 2]) * by)
        k = np.hanning(15)[1:-1]
        need = np.maximum(need, np.convolve(np.pad(need, 6, mode='edge'), k / k.sum(), mode='valid'))
        t.wrist[s] = t.wrist[s] + np.stack([0 * need, 0 * need, need], -1)
    return t


def within(t, s, easy=0.49, most=0.568, least=0.27):
    """An arm that would be stretched to its whole length and past it brought up softly short of that (a straight elbow snaps), and a hand that would go in to its own shoulder kept off before it."""
    near = t.wrist[s]
    need = np.maximum(np.sqrt(np.maximum(least ** 2 - (near[:, :2] ** 2).sum(-1), 0)) - near[:, 2], 0)
    k = np.hanning(13)[1:-1]
    need = np.maximum(need, np.convolve(np.pad(need, 5, mode='edge'), k / k.sum(), mode='valid'))
    t.wrist[s] = near + np.stack([0 * need, 0 * need, need], -1)
    d = np.linalg.norm(t.wrist[s], axis=-1)
    to = np.where(d > easy, easy + (most - easy) * np.tanh((d - easy) / (most - easy)), d)
    t.wrist[s] = t.wrist[s] * (to / d)[:, None]
    return t


def held(style, n, t, loose=(-34.0, 30.0), free=False, elbow=1.0, wide=2.2):
    """The clip of three rounds `t`: its arms put to what a man's give, one round of it cut out. (The arms are put so over all three: an elbow's way round is counted from where it began.)"""
    solved(t, loose, elbow, wide)
    return Played(timing('cane', 'held'), f'held.{style}', middle(t, n), loop=True, marks={}, cap=not free)


def solved(t, loose=(-34.0, 30.0), elbow=1.0, wide=2.2):
    """His arms put to what a man's give, his knees' way evened."""
    within(t, 'R').settle('R', roll=0.5, line=0.5, elbow=elbow, quick=1.6)
    within(outside(t), 'L').elbowed('L', quick=1.6)
    evened(t, 'L', wide).limber('L', flex=loose)
    for s in SIDES:
        t.knee[s] = M.unit(_gauss(t.knee[s], 4.0))
    return t


# ---- what the holds share ---------------------------------------------------------------------------------------------------------------------------------

def neck(t):
    return t.hips + t.T @ AT['chest'] + t.C @ (AT['head'] + (0, 0.02, 0))


def breast(t):
    return t.hips + t.T @ AT['chest'] + t.C @ np.array([0.0, 0.10, 0.08])


def fast(t, where, share, up=None):
    """What has hold of him does not go where he goes: the place `where` (a function of the take) keeps by its middle but for `share` of its way (`up`: of its way up and down), and the rest of him swings about it."""
    p = where(t)
    d = p - p.mean(0)
    k = np.array([share, share if up is None else up, share])
    return t.shift(d * (k - 1))


def legs(t, s, thigh, knee, out=0.0, foot=20.0, n=None):
    """A leg that stands on nothing, by its joints: the thigh raised before him, the knee bent, the leg spread, the toe pointed down (degrees: numbers, or the keys of a loop of `n` frames)."""
    v = lambda x: t.curve(cyc(x, n) if n else x)[:, 0] if isinstance(x, list) else np.full(t.n, float(x))
    a, b, o, p = v(thigh), v(knee), v(out), v(foot)
    hip = t.hips + t.B @ AT['leg' + s]
    up = t.B @ M.euler(np.stack([-a, 0 * a, SIGN[s] * o], -1))
    shin = up @ M.euler(np.stack([b, 0 * b, 0 * b], -1))
    t.ankle[s] = hip + up @ np.array([0.0, -S.THIGH, 0.0]) + shin @ np.array([0.0, -S.SHANK, 0.0])
    t.knee[s] = up[:, :, 2].copy()
    t.foot[s] = shin @ M.euler(np.stack([p, 0 * p, 0 * p], -1))
    t.toe[s] = np.zeros(t.n)
    return t


# ---- the eight --------------------------------------------------------------------------------------------------------------------------------------------

def throat():
    """Hands locked on his neck: his chin forced up by them, he is stretched up on his toes and hauls at a wrist with his free hand; the weapon comes half up and cannot get there; his knees jerk."""
    n = 112
    up = lambda dx=0.0, dy=0.0, dz=0.0: (0.0 + dx, 0.945 + dy, 0.0 + dz)
    claw = lambda x=0.06, y=1.50, z=0.27, f=(-0.45, 0.85, 0.10): ((x, y, z), f, (-0.80, -0.45, -0.35), (0.80, -0.65, 0.10))
    hang = key(up(), (-2, -6, -1), (-4, -8, 1), (-6, -10, 2), (-33, 5, -6), R=((-0.44, 1.05, -0.02), (62, -28), (150, -40), (-0.7, -0.3, -0.6)), L=claw())
    haul = key(up(.03, .012, .03), (-8, 6, -5), (-13, 14, -4), (-19, 20, -6), (-32, -9, 8), R=((-0.52, 1.24, 0.10), (56, -2), (140, -30), (-0.8, -0.2, -0.5)), L=claw(.075, 1.46, .285))
    wrung = key(up(.05, .02, .05), (-11, 12, -8), (-17, 24, -7), (-24, 33, -9), (-38, -15, 13), R=((-0.55, 1.33, 0.18), (70, 16), (150, -20), (-0.85, -0.2, -0.4)), L=claw(.09, 1.43, .30, (-0.5, 0.8, 0.1)))
    fail = key(up(-.01, -.03, -.03), (3, -4, 2), (5, -7, 3), (4, -10, 6), (-29, 10, -12), R=((-0.41, 0.98, -0.08), (56, -38), (150, -40), (-0.65, -0.3, -0.7)), L=claw(.055, 1.50, .255))
    gasp = key(up(-.025, -.012, -.01), (0, -10, 3), (-2, -14, 4), (-6, -18, 6), (-37, 17, -10), R=((-0.43, 1.02, -0.06), (66, -32), (150, -40), (-0.68, -0.3, -0.65)), L=claw(.06, 1.51, .26))
    turn = key(up(-.06, .006, .01), (-4, -20, 8), (-9, -25, 8), (-14, -32, 11), (-28, 26, -16), R=((-0.44, 1.12, -0.24), (96, -14), (170, -30), (-0.75, -0.2, -0.6)), L=claw(-.03, 1.47, .36, (-0.35, 0.90, 0.15)))
    t = cycled(n, [(0, hang), (10, haul), (17, wrung), (23, haul), (30, wrung), (41, fail), (53, gasp), (62, hang), (71, turn), (77, hang), (84, turn), (96, fail), (105, gasp)], lag=dict(hips=-1.5, B=-1.0, T=-0.5, C=0.0, H=2.5, R=2.5, L=1.0, hand=4.0))
    shiver(t, n, [(0, .25), (12, .9), (31, 1), (42, .15), (55, .1), (70, .8), (84, .9), (96, .2)], {'C': 1.1, 'H': 1.7, 'R.arm': 1.6, 'L.arm': 1.2}, (15, 21))
    fast(t, neck, 0.3)
    tread(t, 'R', (-0.125, -0.02, -24), paces([(19, 30, -0.145, 0.03, -30, .17, 16), (70, 78, -0.125, -0.05, -20, .06, 14), (97, 104, -0.125, -0.02, -24, .035, 12)], n), cyc([(0, 30), (16, 40), (30, 40), (42, 26), (55, 28), (70, 36), (84, 38), (97, 24)], n), out=.22)
    tread(t, 'L', (0.105, 0.05, 10), paces([(32, 43, 0.115, 0.02, 14, .19, 16), (81, 92, 0.105, 0.05, 10, .13, 14)], n), cyc([(0, 32), (17, 42), (31, 38), (45, 22), (60, 32), (74, 42), (85, 36), (98, 24)], n), out=.18)
    return held('throat', n, t)


def clasp():
    """Crushed against a breast: his arms pinned from the elbows up, he twists his shoulders to get one out, throws his head back from its face, and his boots slip as he pushes off from it."""
    n = 118
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, 0.875 + dy, -0.035 + dz)
    palm = lambda x=0.13, y=1.20, z=0.27, f=(-0.35, 0.90, 0.25): ((x, y, z), f, (-0.15, 0.10, 1.0), (0.55, -0.80, -0.25))
    low = lambda x=-0.30, y=0.98, z=0.13, az=48, el=-30: ((x, y, z), (az, el), (140, -50), (-0.45, -0.3, -0.85))
    crushed = key(at(), (4, 0, 0), (3, 2, 1), (-4, 3, 2), (-16, 24, -8), R=low(), L=palm())
    push = key(at(.01, -.035, -.05), (14, 8, -2), (4, 14, -3), (-13, 20, -5), (-30, 30, -12), R=low(-.33, 1.03, .17, 52, -18), L=palm(.12, 1.23, .30))
    wrench = key(at(.025, -.02, -.06), (12, 16, -5), (2, 26, -8), (-15, 38, -11), (-34, 8, -4), R=low(-.38, 1.07, .20, 56, -8), L=palm(.10, 1.25, .29))
    back = key(at(-.03, -.03, -.03), (10, -14, 4), (3, -24, 7), (-9, -34, 11), (-20, -26, 12), R=low(-.32, .99, .06, 66, -26), L=palm(.15, 1.21, .32))
    squeezed = key(at(.0, .012, .01), (-1, -3, 1), (-3, -4, 2), (-10, -5, 3), (-27, 12, 4), R=low(-.29, 1.0, .12, 44, -34), L=palm(.12, 1.18, .235, (-0.5, 0.8, 0.2)))
    slack = key(at(-.008, -.03, .0), (6, -4, 1), (8, -5, 2), (6, -6, 4), (6, 30, -13), R=low(-.28, .955, .11, 42, -40), L=palm(.13, 1.175, .245))
    t = cycled(n, [(0, crushed), (10, push), (19, wrench), (27, push), (34, wrench), (44, squeezed), (57, slack), (68, crushed), (77, back), (84, crushed), (91, back), (102, squeezed), (111, slack)], lag=dict(hips=-2.5, B=-1.5, T=-0.7, C=0.0, H=2.5, R=2.0, L=1.0, hand=3.5))
    shiver(t, n, [(0, .3), (12, .9), (35, 1), (45, .5), (58, .1), (76, .8), (92, 1), (104, .4)], {'C': 1.0, 'H': 1.5, 'R.arm': 1.2, 'L.arm': 1.3}, (16, 23), 2)
    fast(t, breast, 0.35)
    tread(t, 'R', (-0.15, -0.22, -28), paces([(13, 20, -0.155, -0.31, -32, .05, 14), (47, 55, -0.15, -0.22, -28, .05, 10), (79, 85, -0.17, -0.27, -34, .05, 12), (104, 111, -0.15, -0.22, -28, .04, 10)], n), cyc([(0, 14), (22, 30), (36, 32), (47, 12), (60, 8), (78, 18), (92, 28), (104, 12)], n), out=.25)
    tread(t, 'L', (0.13, 0.10, 8), paces([(28, 35, 0.135, 0.03, 10, .07, 10), (60, 68, 0.13, 0.10, 8, .05, -10), (87, 93, 0.14, 0.05, 14, .06, 10), (111, 117, 0.13, 0.10, 8, .04, -8)], n), cyc([(0, 4), (24, 12), (36, 22), (48, 16), (62, 2), (80, 8), (93, 22), (106, 10)], n), out=.2)
    return held('clasp', n, t)


def borne():
    """Held up off the ground round the ribs: his legs pedal for a footing there is none of, never both together, and he beats at what holds him with his free fist, looks down, and hangs a moment."""
    n = 124
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, 0.93 + dy, dz)
    fist = lambda x, y, z, f=(-0.25, 0.35, 0.9), p=(-0.5, -0.8, 0.2), e=(0.75, -0.45, -0.2): ((x, y, z), f, p, e)
    hang = key(at(), (6, -4, 2), (4, -4, 2), (8, -6, 3), (14, 6, -5), R=((-0.44, 1.10, -0.02), (70, -34), (150, -40), (-0.75, -0.3, -0.5)), L=fist(.24, 1.24, .36))
    up1 = key(at(.0, .0, -.02), (-4, -14, 3), (-6, -20, 4), (-8, -26, 6), (4, 20, -4), R=((-0.52, 1.18, -0.14), (96, -20), (170, -40), (-0.8, -0.2, -0.5)), L=fist(.30, 1.66, .20, (-0.1, 0.9, 0.35), (-0.4, -0.2, 0.9), (0.9, -0.1, -0.3)))
    hit1 = key(at(.0, .0, .03), (12, 8, -2), (14, 14, -3), (20, 24, -5), (20, -10, 4), R=((-0.46, 1.16, -0.10), (84, -18), (160, -40), (-0.8, -0.2, -0.55)), L=fist(.13, 1.18, .47, (-0.15, -0.30, 0.95), (-0.45, -0.85, -0.2)))
    arch = key(at(.0, .01, .05), (-16, 6, -6), (-20, 10, -8), (-26, 16, -10), (-30, -14, 8), R=((-0.60, 1.38, -0.06), (90, 8), (160, -30), (-0.8, -0.3, -0.5)), L=fist(.34, 1.30, .28, (0.0, 0.2, 0.95), (-0.6, -0.75, 0.0)))
    twist = key(at(-.01, .0, .0), (2, -22, 8), (4, -34, 10), (6, -46, 14), (16, 34, -14), R=((-0.40, 1.08, -0.26), (110, -24), (180, -40), (-0.75, -0.25, -0.6)), L=fist(.10, 1.20, .40, (-0.5, 0.0, 0.85), (-0.5, -0.85, -0.1)))
    limp = key(at(.0, -.008, .0), (12, -2, 1), (14, -3, 2), (22, -4, 3), (34, 8, -8), R=((-0.40, 0.98, 0.04), (58, -44), (150, -40), (-0.7, -0.3, -0.6)), L=fist(.22, 1.08, .32, (-0.2, -0.3, 0.9), (-0.7, -0.6, -0.2)))
    t = cycled(n, [(0, hang), (9, up1), (16, hit1), (24, up1), (31, hit1), (42, arch), (51, twist), (59, arch), (69, twist), (81, limp), (93, limp), (108, up1), (115, hit1)], lag=dict(hips=0.0, B=1.5, T=0.6, C=0.0, H=2.0, R=2.5, L=-0.5, hand=4.0))
    shiver(t, n, [(0, .3), (28, .6), (42, 1), (60, 1), (82, .1), (98, .1), (110, .5)], {'C': 1.0, 'H': 1.5, 'R.arm': 1.6}, (17, 25), 3)
    fast(t, breast, 0.3)
    legs(t, 'R', [(0, 34), (9, 62), (18, 8), (27, -14), (36, 48), (45, 70), (54, 12), (64, -10), (74, 30), (86, 14), (99, 10), (110, 42), (118, 58)], [(0, 60), (8, 92), (17, 40), (27, 34), (35, 96), (45, 70), (54, 24), (64, 52), (74, 58), (86, 30), (99, 26), (109, 72), (118, 84)],
         [(0, 6), (40, 12), (66, 4), (90, 7)], [(0, 28), (18, 46), (36, 20), (54, 44), (86, 36), (110, 22)], n)
    legs(t, 'L', [(0, 4), (8, -12), (17, 38), (26, 66), (34, 20), (43, -16), (53, 28), (62, 74), (72, 26), (84, 6), (97, 20), (108, 12), (117, -4)], [(0, 34), (8, 50), (16, 84), (26, 78), (34, 30), (43, 46), (53, 90), (62, 88), (72, 32), (84, 22), (97, 40), (108, 30), (117, 24)],
         [(0, 8), (30, 4), (52, 14), (80, 8)], [(0, 40), (17, 22), (34, 48), (53, 24), (72, 44), (97, 34)], n)
    return held('borne', n, t, free=True)


def wrapped():
    """Coils drawn tight about his waist and his thighs: bent over them with his knees held together, he prises at one with his free hand and is dragged a little to one side and the other as it works."""
    n = 126
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, 0.815 + dy, -0.03 + dz)
    prise = lambda x=0.10, y=1.00, z=0.235, f=(-0.55, -0.70, 0.10): ((x, y, z), f, (-0.45, 0.25, -0.85), (0.85, -0.05, -0.35))
    bent = key(at(), (12, 2, 0), (22, 3, 0), (32, 4, 1), (22, 6, -3), R=((-0.45, 0.93, 0.10), (62, -26), (150, -40), (-0.7, -0.2, -0.6)), L=prise())
    pull = key(at(.05, .02, -.03), (8, 10, -5), (15, 18, -6), (20, 27, -8), (12, 2, 6), R=((-0.52, 1.10, 0.10), (66, -6), (150, -30), (-0.8, -0.2, -0.5)), L=prise(.17, 1.04, .30, (-0.7, -0.45, 0.1)))
    strain = key(at(.07, .035, -.05), (2, 14, -8), (4, 25, -9), (3, 36, -11), (-14, -6, 10), R=((-0.55, 1.22, 0.04), (76, 8), (160, -20), (-0.85, -0.2, -0.4)), L=prise(.20, 1.08, .32, (-0.75, -0.35, 0.1)))
    drawn = key(at(-.06, -.035, .02), (18, -8, 6), (32, -12, 6), (44, -16, 8), (30, 10, -8), R=((-0.44, 0.86, 0.10), (62, -22), (150, -40), (-0.7, -0.2, -0.6)), L=prise(.07, .97, .235))
    other = key(at(-.08, .01, -.02), (8, -14, 8), (13, -26, 10), (16, -38, 13), (4, 16, -10), R=((-0.44, 0.99, -0.14), (92, -18), (170, -30), (-0.75, -0.2, -0.6)), L=prise(.08, 1.03, .30))
    fail = key(at(.01, -.05, .01), (16, 0, 0), (30, 2, 1), (43, 3, 2), (38, -6, 5), R=((-0.42, 0.85, 0.12), (54, -26), (150, -40), (-0.65, -0.2, -0.7)), L=prise(.09, .96, .23))
    t = cycled(n, [(0, bent), (11, pull), (20, strain), (28, pull), (35, strain), (46, drawn), (58, fail), (70, bent), (79, other), (86, bent), (94, other), (107, drawn), (117, fail)], lag=dict(hips=-2.5, B=-1.5, T=-0.5, C=0.0, H=3.0, R=2.0, L=1.0, hand=3.5))
    shiver(t, n, [(0, .3), (13, .8), (36, 1), (47, .4), (60, .1), (78, .8), (95, 1), (108, .3)], {'C': 1.1, 'H': 1.4, 'R.arm': 1.4, 'L.arm': 1.3}, (17, 23), 4)
    tread(t, 'R', (-0.095, -0.06, -14), paces([(20, 25, -0.055, -0.07, -10, .025, 8), (45, 51, -0.135, -0.04, -18, .045, 8), (90, 95, -0.165, -0.06, -20, .03, 8), (112, 118, -0.095, -0.06, -14, .03, 8)], n), cyc([(0, 10), (20, 26), (36, 28), (47, 8), (60, 6), (80, 14), (95, 10), (108, 8)], n), out=-.12)
    tread(t, 'L', (0.085, 0.05, 6), paces([(26, 32, 0.125, 0.04, 8, .03, 8), (51, 57, 0.055, 0.06, 4, .04, 8), (96, 101, 0.025, 0.05, 4, .03, 8), (119, 124, 0.085, 0.05, 6, .03, 8)], n), cyc([(0, 8), (20, 10), (35, 12), (47, 10), (60, 4), (80, 24), (95, 28), (108, 8)], n), out=-.12)
    return held('wrapped', n, t)


def engulfed():
    """Sunk to the breast in something soft: his arms up out of it, he hauls himself up by nothing, his free hand clutching ahead for a hold, and is drawn down again farther than he had come."""
    n = 128
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, 0.745 + dy, -0.04 + dz)
    grope = lambda x=0.26, y=1.58, z=0.30, f=(-0.05, 0.75, 0.65), p=(-0.25, -0.65, 0.72), e=(0.85, -0.45, -0.25): ((x, y, z), f, p, e)
    arm = lambda x=-0.50, y=1.46, z=0.08, az=84, el=38: ((x, y, z), (az, el), (170, -20), (-0.85, -0.45, -0.25))
    sunk = key(at(), (4, 0, 0), (2, 0, 1), (-2, 0, 2), (-22, 4, -4), R=arm(), L=grope())
    reach = key(at(.03, .06, .03), (8, -10, -2), (12, -20, -4), (17, -30, -6), (-20, 14, 6), R=arm(-.55, 1.50, -.08, 104, 30), L=grope(.17, 1.60, .44, (-0.1, 0.65, 0.75), (-0.1, -0.75, 0.65)))
    haul = key(at(.02, .125, .0), (-4, 6, -3), (-8, 12, -5), (-14, 18, -8), (-34, -6, 8), R=arm(-.56, 1.66, .14, 70, 48), L=grope(.24, 1.50, .37, (-0.1, 0.55, 0.8), (-0.1, -0.85, 0.5)))
    top = key(at(-.02, .145, -.01), (-6, -4, 4), (-12, -8, 7), (-18, -12, 11), (-30, 12, -10), R=arm(-.56, 1.63, .02, 88, 44), L=grope(.32, 1.62, .26, (0.1, 0.85, 0.5)))
    down = key(at(.0, -.04, -.02), (12, 4, 1), (16, 6, 0), (18, 8, -1), (-4, -8, 8), R=arm(-.51, 1.37, .10, 78, 26), L=grope(.31, 1.44, .22, (0.05, 0.9, 0.4)))
    gulp = key(at(-.01, -.062, -.03), (6, -4, 1), (6, -6, 2), (4, -8, 4), (-30, 8, -4), R=arm(-.49, 1.38, .06, 82, 30), L=grope(.29, 1.46, .20, (0.1, 0.95, 0.25)))
    t = cycled(n, [(0, sunk), (11, reach), (20, haul), (28, reach), (39, haul), (48, top), (62, down), (74, gulp), (86, sunk), (95, reach), (106, haul), (116, down)], lag=dict(hips=0.0, B=-1.0, T=-0.5, C=0.0, H=2.5, R=3.0, L=-1.0, hand=4.0))
    shiver(t, n, [(0, .2), (14, .7), (40, 1), (52, .8), (63, .2), (78, .1), (106, .9), (118, .2)], {'C': 1.0, 'H': 1.4, 'R.arm': 1.8, 'L.arm': 1.6}, (18, 25), 5)
    tread(t, 'R', (-0.19, -0.16, -30), paces([(30, 38, -0.17, -0.12, -26, .06, 10), (64, 71, -0.19, -0.16, -30, .05, 10)], n), cyc([(0, 10), (20, 26), (46, 34), (62, 8), (76, 4), (104, 28), (117, 8)], n), out=.45)
    tread(t, 'L', (0.17, 0.10, 14), paces([(16, 23, 0.16, 0.14, 12, .06, 8), (76, 84, 0.17, 0.10, 14, .06, 10)], n), cyc([(0, 6), (24, 18), (46, 26), (62, 6), (76, 6), (104, 22), (117, 6)], n), out=.4)
    return held('engulfed', n, t, wide=4.0)


FLAT = 0.140  # how high his hips' joint is as he lies on his back


def pinned():
    """On his back with a weight on his breast: his forearm thrust up across it to keep the teeth off, one knee drawn up and shoving, the other boot scrabbling for the ground to heave him over, his head turned from it."""
    n = 116
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, FLAT + dy, dz)
    bar = lambda x=-0.03, y=0.56, z=-0.36, f=(-0.93, 0.22, 0.10), p=(0.05, 0.25, 0.95), e=(0.95, 0.0, 0.35): ((x, y, z), f, p, e)
    out = lambda x=-0.65, y=0.10, z=-0.27, az=116, el=3: ((x, y, z), (az, el), (0, 60), (-0.3, -0.9, -0.1))
    flat = key(at(), (-88, 0, 0), (-80, 0, 0), (-72, 0, 0), (-58, 26, -6), R=out(), L=bar())
    heave = key(at(.01, .055, .0), (-98, 3, 2), (-84, 6, 4), (-70, 9, 6), (-50, -24, 8), R=out(-.60, .21, -.22, 108, 16), L=bar(-.05, .64, -.34))
    twist = key(at(.02, .035, .0), (-94, 5, 3), (-80, 10, 6), (-66, 14, 8), (-52, -36, 12), R=out(-.56, .30, -.18, 98, 28), L=bar(-.08, .63, -.32))
    pressed = key(at(.0, -.004, .0), (-87, -2, -1), (-83, -4, -2), (-79, -6, -3), (-70, 40, -12), R=out(-.66, .095, -.30, 120, 2), L=bar(.0, .47, -.38))
    roll = key(at(-.01, .03, .0), (-94, -5, -2), (-82, -10, -5), (-68, -13, -7), (-54, 36, -10), R=out(-.65, .12, -.36, 126, 5), L=bar(-.04, .61, -.38))
    gasp = key(at(.0, .004, .0), (-87, 0, 0), (-79, 1, 0), (-74, 2, 0), (-66, 14, -4), R=out(-.65, .10, -.28, 117, 3), L=bar(-.01, .50, -.37))
    t = cycled(n, [(0, flat), (10, heave), (17, twist), (24, heave), (32, twist), (43, pressed), (55, gasp), (64, flat), (72, roll), (79, flat), (86, roll), (98, pressed), (108, gasp)], lag=dict(hips=-2.0, B=-1.5, T=-0.5, C=0.0, H=3.0, R=2.5, L=0.5, hand=3.5))
    kept = {s: (t.wrist_at(s), t.C @ t.hand[s]) for s in SIDES}
    turn = t.curve(cyc([(0, 0), (10, 18), (18, 32), (25, 20), (33, 34), (44, -3), (56, 0), (71, -22), (79, -8), (87, -26), (99, 0)], n))[:, 0]  # he rolls his shoulders to the one side and the other to be out from under it, the hips after
    for part, share, late in (('C', 1.0, 0), ('T', 0.6, 2), ('B', 0.35, 4)):
        t.add(part, np.stack([0 * turn, share * np.roll(turn, late), 0 * turn], -1), own=True)
    for s, (at_w, H) in kept.items():
        t.put_wrist(s, at_w)
        t.hand[s] = M.T(t.C) @ H
    shiver(t, n, [(0, .3), (12, .9), (33, 1), (44, .7), (56, .2), (73, .8), (87, 1), (99, .5)], {'C': 0.9, 'H': 1.5, 'L.arm': 1.7, 'R.arm': .8}, (17, 24), 6)
    legs(t, 'R', [(0, 92), (11, 112), (18, 78), (26, 116), (34, 74), (46, 104), (58, 88), (71, 108), (80, 84), (88, 70), (100, 98), (109, 90)], [(0, 104), (11, 118), (18, 70), (26, 122), (34, 62), (46, 116), (58, 100), (71, 112), (80, 92), (88, 66), (100, 112), (109, 104)],
         [(0, 16), (34, 8), (60, 22), (88, 10)], [(0, 6), (18, -12), (34, -14), (58, 14), (88, -10)], n)
    tread(t, 'L', (0.17, 0.47, 10), paces([(24, 31, 0.18, 0.55, 12, .08, -10), (44, 52, 0.17, 0.47, 10, .06, 8), (74, 81, 0.20, 0.42, 16, .09, 8), (99, 107, 0.17, 0.47, 10, .05, 8)], n), cyc([(0, 2), (12, 22), (33, 26), (46, 0), (72, 10), (87, 28), (99, 2)], n))
    t.knee['L'] = M.unit(np.stack([0.30 + 0 * t.t, 1.0 + 0 * t.t, 0.10 + 0 * t.t], -1))
    return held('pinned', n, t, free=True, elbow=3.0)


def slain(w):
    """Dead under it: one more heave that comes to nothing, and it goes out of him from the breast outward: his head falls aside, the forearm that kept the teeth off slides from his breast to the ground, his knees fall
    out and his heels run away from him. He lies on his back, whatever he has still loose in his right hand."""
    m = timing(w, 'death')
    n = m.frames
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, FLAT + dy, dz)
    bar = lambda x=-0.03, y=0.56, z=-0.36, f=(-0.93, 0.22, 0.10), p=(0.05, 0.25, 0.95), e=(0.95, 0.0, 0.35): ((x, y, z), f, p, e)
    out = lambda x=-0.65, y=0.10, z=-0.27, az=116, el=3: ((x, y, z), (az, el), (0, 60), (-0.3, -0.9, -0.1))
    flat = key(at(), (-88, 0, 0), (-80, 0, 0), (-72, 0, 0), (-58, 26, -6), R=out(), L=bar())
    heave = key(at(.0, .035, .0), (-94, 2, 1), (-82, 4, 3), (-68, 6, 4), (-44, 6, 2), R=out(-.63, .13, -.25, 113, 7), L=bar(-.05, .63, -.34))
    fails = key(at(.0, .004, .0), (-89, 1, 0), (-83, 1, 1), (-78, 2, 1), (-70, 18, -6), R=out(-.66, .10, -.27, 117, 3), L=bar(.02, .47, -.36))
    slips = key(at(.0, -.006, .0), (-89, 0, 0), (-86, -1, 0), (-84, -2, 0), (-82, 46, -14), R=((-.67, .095, -.26), (104, 1), (0, 60), (-0.3, -0.9, -0.1)), L=((.27, .30, -.29), (-0.15, 0.55, 0.8), (-0.6, -0.55, 0.5), (0.95, -0.2, 0.2)))
    fallen = key(at(.0, -.010, .0), (-90, 0, 0), (-88, -2, 0), (-87, -3, 0), (-86, 62, -16), R=((-.67, .092, -.25), (104, 1), (0, 60), (-0.3, -0.9, -0.1)), L=((.54, .06, -.16), (0.75, -0.02, 0.62), (-0.35, 0.55, 0.75), (0.5, 0.0, -0.8)))
    t = Take.keyed(n, [(0, flat), (8, heave), (19, fails), (31, slips), (43, fallen), (n, fallen)], lag=dict(hips=0.0, B=0.0, T=0.5, C=1.0, H=4.0, R=2.0, L=0.0, hand=2.0))
    legs(t, 'R', [(0, 92), (9, 110), (22, 84), (38, 50), (56, 14), (70, 5), (n, 5)], [(0, 104), (9, 114), (22, 104), (40, 74), (58, 24), (72, 9), (n, 9)], [(0, 16), (30, 24), (60, 16), (n, 16)], [(0, 6), (30, 14), (60, 26), (n, 28)])
    legs(t, 'L', [(0, 46), (9, 50), (24, 48), (44, 46), (64, 28), (86, 12), (n, 12)], [(0, 84), (9, 88), (24, 88), (44, 86), (66, 54), (88, 22), (n, 22)], [(0, 12), (30, 20), (64, 34), (n, 38)], [(0, 10), (30, 6), (64, 18), (n, 24)])
    solved(t, elbow=3.0)
    for s, x, z, a, b, elbow in (('R', -.58, -.18, 20, 46, (0, -.45, -.9)), ('L', .60, -.27, 26, 48, (0, -.4, -.9))):  # each arm let down along the ground, its elbow on it beside him, the hand as his forearm has it
        by = M.ramp(t.t, a, b)[:, None]
        t.put_wrist(s, t.wrist_at(s) * (1 - by) + np.array([x, .055, z]) * by)
        t.pole[s] = M.unit(t.pole[s] * (1 - by) + M.T(t.C) @ np.array(elbow) * by)
    was = wrist.of(t, 'R')
    hurts.lay_down(t, np.ones(t.n), 'R', length=hurts.LENGTH[w], thick=hurts.THICK[w], lies=46)
    by = M.ramp(t.t, 22, 46)
    wrist.bend(t, 'R', *(a + (b - a) * by for a, b in zip(was, wrist.of(t, 'R'))))  # (turned over by the forearm as a man turns it, not the short way through the air)
    raised(t, w)
    for s in SIDES:
        cleared(t, s)
    return Played(m, f'{w}.slain', t, marks={}, drawn=False)


def clung():
    """A small thing fast to his breast and his right shoulder: his face turned from it, he staggers round and back, tears at it with his free hand, and it does not come away."""
    n = 122
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, 0.845 + dy, dz)
    tear = lambda x=-0.06, y=1.37, z=0.20, f=(-0.85, 0.35, -0.15): ((x, y, z), f, (-0.15, -0.15, -1.0), (0.55, -0.70, 0.45))
    arm = lambda x=-0.50, y=1.06, z=-0.10, az=88, el=-24: ((x, y, z), (az, el), (170, -40), (-0.75, -0.25, -0.6))
    has = key(at(), (4, 4, 0), (4, 8, -2), (4, 12, -4), (-4, 40, -14), R=arm(), L=tear())
    haul = key(at(.02, -.02, -.02), (0, 12, -4), (-4, 24, -7), (-8, 38, -10), (-10, 48, -18), R=arm(-.55, 1.16, .06, 72, -8), L=tear(.03, 1.36, .24, (-0.9, 0.3, 0.0)))
    rip = key(at(.03, -.01, -.04), (-4, 18, -6), (-9, 32, -9), (-14, 48, -12), (-16, 40, -20), R=arm(-.55, 1.24, .12, 66, 6), L=tear(.07, 1.33, .27, (-0.9, 0.25, 0.1)))
    dig = key(at(-.01, -.04, .01), (10, -6, 3), (16, -10, 5), (22, -15, 8), (12, 44, -10), R=arm(-.46, .97, -.14, 94, -32), L=tear(-.10, 1.34, .20, (-0.8, 0.5, -0.2)))
    shake = key(at(-.03, -.03, .01), (8, -18, 5), (12, -32, 8), (14, -46, 11), (6, 10, 8), R=arm(-.44, 1.06, -.30, 118, -20), L=tear(-.07, 1.36, .22))
    gasp = key(at(.0, -.025, .02), (8, 0, 0), (12, 2, 1), (16, 4, 2), (4, 52, -16), R=arm(-.47, .98, -.06, 80, -34), L=tear(-.05, 1.35, .20))
    t = cycled(n, [(0, has), (9, dig), (17, haul), (24, rip), (31, haul), (37, rip), (47, gasp), (57, dig), (65, shake), (73, haul), (81, shake), (90, rip), (101, gasp), (112, has)], lag=dict(hips=-2.0, B=-1.0, T=-0.5, C=0.0, H=2.0, R=3.0, L=0.0, hand=4.0))
    shiver(t, n, [(0, .2), (18, .8), (37, 1), (48, .2), (74, .7), (90, .9), (102, .1)], {'C': 0.9, 'H': 1.3, 'L.arm': 1.7, 'R.arm': 1.2}, (17, 23), 7)
    turn = t.curve(cyc([(0, 0), (14, -8), (36, 26), (52, 34), (68, 4), (84, -26), (100, -20), (114, -3)], n))[:, 0]
    way = t.curve(cyc([(0, (0, 0, 0)), (16, (.02, 0, -.06)), (36, (.07, 0, -.10)), (52, (.05, 0, -.05)), (70, (-.02, 0, .02)), (88, (-.08, 0, .04)), (104, (-.05, 0, .02))], n))
    t.face(turn, about=(0, 0)).slide(way)
    tread(t, 'R', (-0.15, -0.14, -30), paces([(12, 20, -0.09, -0.25, -8, .07, 12), (38, 46, -0.10, -0.19, 4, .06, 10), (62, 70, -0.16, -0.10, -34, .07, -8), (88, 96, -0.21, -0.05, -48, .06, 8), (113, 120, -0.15, -0.14, -30, .05, 8)], n), cyc([(0, 8), (10, 20), (30, 6), (48, 12), (60, 24), (78, 4), (100, 14)], n), out=.25)
    tread(t, 'L', (0.13, 0.13, 6), paces([(24, 32, 0.22, 0.02, 34, .08, 10), (52, 60, 0.15, 0.13, 20, .07, -8), (76, 84, 0.03, 0.20, -18, .08, -8), (101, 109, 0.13, 0.13, 6, .06, 8)], n), cyc([(0, 4), (22, 20), (40, 2), (52, 18), (74, 22), (90, 4), (100, 18)], n), out=.2)
    return held('clung', n, t)


def shoulder():
    """A hand on his right shoulder that bends him: his knees give under it on that side, his own left hand is across on that wrist, he tries to turn out from under it, comes half up, and is put down again."""
    n = 120
    at = lambda dx=0.0, dy=0.0, dz=0.0: (dx, 0.70 + dy, -0.05 + dz)
    grip = lambda x=-0.13, y=1.27, z=0.24, f=(-0.80, 0.50, -0.05): ((x, y, z), f, (-0.35, -0.55, -0.75), (0.55, -0.75, 0.35))
    arm = lambda x=-0.45, y=0.86, z=-0.02, az=72, el=-14: ((x, y, z), (az, el), (150, -40), (-0.75, -0.25, -0.6))
    bowed = key(at(), (8, -4, 4), (14, -7, 9), (20, -10, 15), (2, 20, -8), R=arm(), L=grip())
    rise = key(at(.02, .07, -.02), (6, 5, 2), (9, 10, 6), (12, 16, 10), (-12, -14, -4), R=arm(-.50, 1.03, .06, 66, 0), L=grip(-.11, 1.37, .27))
    turned = key(at(.05, .085, -.03), (6, 16, -1), (9, 32, 1), (10, 48, 4), (-10, -20, -10), R=arm(-.44, 1.10, .20, 52, 6), L=grip(-.05, 1.36, .33, (-0.85, 0.40, 0.1)))
    crushed = key(at(-.03, -.085, .01), (14, -8, 7), (24, -13, 13), (31, -17, 21), (18, 26, -14), R=arm(-.45, .74, .0, 74, -6), L=grip(-.15, 1.12, .25))
    under = key(at(.0, -.03, -.03), (12, -16, 3), (21, -30, 6), (27, -44, 10), (6, 30, -6), R=arm(-.41, .84, -.22, 100, -10), L=grip(-.19, 1.20, .17, (-0.80, 0.50, -0.2)))
    gasp = key(at(-.02, -.06, .0), (12, -6, 6), (20, -10, 11), (27, -13, 18), (30, 6, -6), R=arm(-.44, .77, -.01, 72, -10), L=grip(-.14, 1.16, .24))
    t = cycled(n, [(0, bowed), (11, rise), (19, turned), (26, rise), (33, turned), (44, crushed), (58, gasp), (70, bowed), (79, under), (87, turned), (99, crushed), (111, gasp)], lag=dict(hips=-2.5, B=-1.5, T=-0.7, C=0.0, H=3.0, R=2.5, L=0.8, hand=3.5))
    shiver(t, n, [(0, .3), (13, .8), (34, 1), (46, .3), (60, .1), (80, .7), (88, 1), (101, .2)], {'C': 1.1, 'H': 1.3, 'R.arm': 1.4, 'L.arm': 1.1}, (16, 23), 8)
    tread(t, 'R', (-0.15, 0.10, -14), paces([(26, 32, -0.13, 0.15, 4, .04, 8), (54, 61, -0.15, 0.10, -14, .05, -8)], n), cyc([(0, 2), (19, 18), (33, 24), (46, 4), (60, 0), (86, 20), (100, 2)], n), out=.06)
    tread(t, 'L', (0.15, -0.20, 26), paces([(12, 19, 0.18, -0.12, 40, .05, 8), (45, 53, 0.15, -0.20, 26, .06, 12), (80, 87, 0.17, -0.14, 34, .05, 8), (102, 109, 0.15, -0.20, 26, .05, 12)], n), cyc([(0, 24), (18, 10), (34, 14), (46, 34), (60, 36), (74, 26), (88, 12), (100, 34)], n), out=.06)
    return held('shoulder', n, t)


LOOPS = dict(throat=throat, clasp=clasp, borne=borne, wrapped=wrapped, engulfed=engulfed, pinned=pinned, clung=clung, shoulder=shoulder)


# ---- the ways out -----------------------------------------------------------------------------------------------------------------------------------------

DRAWN = {'tear': 27, 'kickoff': 50, 'flung': 78, 'dropped': 53}  # the frame by which his left hand is at his belt for the sword-cane's sheath, and has it


def shod(w, dz=0.0):
    """(the boot ahead, the one behind, where each stands on guard, the actor carried `dz` along)."""
    lead, rear, (fx, fz, fy), (bx, bz, by) = hurts.boots_of(w)
    return lead, rear, (fx, fz + dz, fy), (bx, bz + dz, by)


def landed(t, s, start, moves, heel, a, b, out=0.1):
    """A leg that was in the air has its boot on the ground from the frame `b`, coming to it from `a`: then it goes as `tread` has it."""
    on = tread(t.copy(), s, start, moves, heel, out)
    w = M.ramp(t.t, a, b)
    over = M.ramp(t.t, a, b - 1.5)  # (over the place it is to stand on, and then onto it)
    t.ankle[s] = t.ankle[s] + (on.ankle[s] - t.ankle[s]) * np.stack([over, w, over], -1)
    t.knee[s] = t.knee[s] + (on.knee[s] - t.knee[s]) * w[:, None]
    t.foot[s] = M.between(t.foot[s], on.foot[s], w)
    t.toe[s] = t.toe[s] + (on.toe[s] - t.toe[s]) * w
    t.knee[s] = M.unit(t.knee[s])
    return cleared(t, s, .06 * M.ramp(-t.t, -b, -(b - 4)))


def cleared(t, s, least=0.0):
    """A boot kept as high over the ground as `least` (one height, or one to a frame): what of it would be lower is brought up, over the frames about it."""
    k = np.hanning(9)[1:-1]
    for _ in range(3):
        need = np.maximum(least - t.low(s), 0)
        smooth = np.convolve(np.pad(need, 3, mode='edge'), k / k.sum(), mode='valid')
        t.ankle[s][:, 1] += np.maximum(need, np.where(need.max() > .004, np.minimum(smooth, np.maximum(least, .02)), 0) * (t.low(s) > .004))
    return t


def pressed(t, s, at, a, b, yaw=0.0, over=6):
    """A hand flat on the ground at `at` (x, z) from the frame `a` to `b`, brought there and taken from there over some frames: it stays where it is put, whatever he does over it."""
    w = M.bump(t.t, a - over, a, b, b + over)
    y = np.radians(yaw)
    ahead = np.array([[np.sin(y), -0.10, np.cos(y)]])
    down = np.array([[0.0, -1.0, 0.0]])
    H = M.look(M.unit(ahead), np.cross(down, M.unit(ahead)) * (1.0 if s == 'L' else -1.0))
    t.hand[s] = M.between(t.hand[s], M.T(t.C) @ np.repeat(H, t.n, 0), w)
    palm = np.array([at[0], 0.032, at[1]]) - H[0] @ np.array([0.0, -0.085, 0.0])
    return within(t.put_wrist(s, np.repeat(palm[None], t.n, 0), w), s, easy=0.54, most=0.574, least=0.0)


def aloft(t, a, b, least=0.05):
    """An elbow or a wrist that would be in the ground between two frames has its hand brought up by as much, over the frames about it."""
    from motion.take import two_bone
    k = np.hanning(11)[1:-1]
    for s in SIDES:
        for _ in range(2):
            wrist = t.wrist_at(s)
            E = two_bone(t.shoulder(s), wrist, F.UPPER, F.FORE, np.einsum('nij,nj->ni', t.C, t.pole[s]))[0]
            need = np.maximum(least - np.minimum(E[:, 1], wrist[:, 1]), 0) * M.bump(t.t, a - 1, a, b, b + 3)
            need = np.maximum(need, np.convolve(np.pad(need, 4, mode='edge'), k / k.sum(), mode='valid'))
            t.put_wrist(s, wrist + np.stack([0 * need, need, 0 * need], -1))
    return t


def off_floor(t, w, least=0.05):
    """What he has in his right hand turned up by as much as its far end would be in the ground, over the frames about it, before his arm is put to it (`Take.settle`)."""
    k = np.hanning(17)[1:-1]
    for _ in range(4):  # (it is held off the wrist, so turning the hand moves it)
        o, W = t.weapon()
        need = np.maximum(least - (o[:, 1] - W[:, 1, 1] * LENGTH[w]), 0) / LENGTH[w]
        need = np.maximum(need, np.convolve(np.pad(need, 7, mode='edge'), k / k.sum(), mode='valid'))
        d = -W[:, :, 1]
        t.hand['R'] = M.T(t.C) @ M.aligned(d, d + np.stack([0 * need, need, 0 * need], -1)) @ t.C @ t.hand['R']
    return t


def raised(t, w, least=0.012):
    """...and what the arm gave of that made good by the hand."""
    k = np.hanning(9)[1:-1]
    for _ in range(2):
        o, W = t.weapon()
        need = np.maximum(least - np.min([o[:, 1] + (W @ np.array(p, float))[:, 1] for p in dodges.ends(w)], axis=0), 0)
        need = np.maximum(need, np.convolve(np.pad(need, 3, mode='edge'), k / k.sum(), mode='valid'))
        t.put_wrist('R', t.wrist_at('R') + np.stack([0 * need, need, 0 * need], -1))
    return t


def on_guard(t, w, move, back, press=()):
    """A way out finished: each arm put to what a man's gives, the last frame as his guard has it. An axe is caught again by the left hand over the frames `back`; the sword-cane's sheath is taken from
    his belt at DRAWN and is in that hand from there on. `press`: hands on the ground, as `pressed` has them."""
    n = t.n - 1
    was = t.copy()
    off_floor(within(t, 'R'), w).settle('R', roll=0.4, line=0.8, quick=2.0, pin=(n,))
    raised(t, w)
    had = {k: getattr(t, k)['L'].copy() for k in ('wrist', 'pole', 'hand')}
    within(outside(t), 'L', least=0.24)
    for args in press:
        pressed(t, *args)
    t.elbowed('L', quick=2.0, pin=(n,))
    evened(t, 'L', 1.6)
    end = M.ramp(t.t, n - 9, n - 2)
    for k, v in had.items():
        x = getattr(t, k)
        x['L'] = M.between(x['L'], v, end) if k == 'hand' else x['L'] + (v - x['L']) * end[:, None]
    if w == 'cane':
        free = t.copy().limber('L')
        for k, v in had.items():
            getattr(t, k)['L'] = v
        t.settle('L', roll=0.0, line=0.4, quick=2.0, pin=(n,))
        return Take.mix(free, t, M.ramp(t.t, DRAWN[move] - 7, DRAWN[move] + 2), legs=0.0)
    if w == 'axe':
        k = t.copy().both(-0.235, pole=(0.5, -0.8, 0.1), pin=(n,)).clasped(-0.235, quick=2.0, pin=(n,))
        t.limber('L')
        return Take.mix(t, k, M.ramp(t.t, *back), legs=0.0)
    return t.limber('L')


def way_out(t, w, move, path):
    """The clip of it."""
    return Played(timing(w, move), f'{w}.{move}', t, root=path, marks={'sheath': DRAWN[move]} if w == 'cane' else {}, drawn=False)


def crouched(w, down, lean, H=(0, 0, 0), yaw=0.0):
    """His guard, let down and bent."""
    r = stance.ready(w)
    return turned(r, float(M.euler_of(r.C)[0, 1]) + yaw, lean, 0, hips=(0, -down, 0), H=H)


def belt(k, hips):
    """The left hand of a key at his belt, where the sheath is."""
    return hand(k, (hips[0] + 0.235, hips[1] + 0.10, hips[2] + 0.055), (0.1, -0.75, 0.6), (-0.95, -0.1, 0.0), (0.75, 0.1, -0.75))


def tear(w):
    """Torn out of it on his feet: he gathers under it, his right shoulder goes through and both arms burst outward and up, and he reels back three steps from it before he has himself on guard."""
    m = timing(w, 'tear')
    n = m.frames
    path = stride(m)
    K = lambda *a, **k: key(*a, w=w, **k)
    grip = K((0.0, 0.82, 0.01), (8, 4, 0), (13, 6, 0), (17, 8, 0), (2, 6, 0), R=((-0.38, 1.03, 0.20), (58, -10), (150, -40), (-0.7, -0.3, -0.6)), L=((0.16, 1.13, 0.40), (-0.35, 0.35, 0.87), (-0.85, -0.25, -0.3), (0.7, -0.7, -0.2)))
    coil = K((0.0, 0.765, 0.0), (15, -8, 2), (24, -16, 3), (32, -24, 5), (22, 6, -4), R=((-0.33, 0.98, 0.20), (52, -8), (150, -40), (-0.7, -0.3, -0.6)), L=((0.12, 1.02, 0.47), (-0.45, 0.25, 0.85), (-0.85, -0.25, -0.4), (0.75, -0.6, -0.3)))
    burst = K((0.02, 0.88, -0.02), (-4, 22, -2), (-8, 36, -4), (-12, 48, -6), (-16, -14, 6), R=((-0.36, 1.52, 0.40), (70, 44), (0, -40), (-0.7, -0.7, 0.0)), L=((0.42, 1.52, -0.06), (0.45, 0.85, 0.1), (0.75, -0.35, 0.55), (0.5, -0.7, -0.5)))
    wide = K((0.0, 0.87, -0.06), (-9, 4, 0), (-15, 6, 0), (-22, 8, 0), (-4, -4, 4), R=((-0.60, 1.56, 0.02), (108, 36), (40, -30), (-0.5, -0.8, -0.3)), L=((0.60, 1.53, 0.02), (0.85, 0.45, 0.2), (0.35, -0.5, 0.8), (0.4, -0.8, -0.4)))
    catch = K((0.0, 0.76, -0.04), (14, -10, 2), (24, -14, 3), (33, -18, 4), (16, 4, 0), R=((-0.53, 1.01, 0.12), (74, -14), (150, -40), (-0.7, -0.3, -0.6)), L=((0.42, 1.02, 0.28), (0.35, -0.35, 0.85), (-0.35, -0.9, -0.2), (0.75, -0.4, -0.5)))
    keys = [(0, grip), (4, coil), (10, burst), (14, wide), (21, catch)]
    low = crouched(w, .06, 11, (6, 0, 0))
    keys += [(27, belt(low, (0.0, 0.79, -0.02))), (34, crouched(w, .025, 4, (2, 0, 0)))] if w == 'cane' else [(29, low)]
    t = Take.keyed(n, [*keys, (n, stance.ready(w))], lag=dict(hips=-0.5, B=0.0, T=0.0, C=0.0, H=2.0, R=0.8, L=1.2, hand=1.6)).slide(path)
    lead, rear, (fx, fz, fy), (bx, bz, by) = shod(w)
    tread(t, rear, (bx, bz + .02, by), [(3, 9, bx * 1.15, bz - .62, by, .09, 10), (15, 21, bx * 1.2, bz - 1.20, by, .07, 12), (30, 36, bx, bz - 1.1, by, .035, 4)], [(0, 14), (3, 16), (9, 30), (15, 34), (21, 30), (26, 14), (n, float(M.euler_of(stance.ready(w).foot[rear])[0, 0]))], .25)
    tread(t, lead, (fx, fz, fy), [(7, 14, fx * 1.1, fz - .95, fy, .10, 6), (23, 29, fx, fz - 1.1, fy, .04, 4)], [(0, 4), (3, 12), (7, 34), (14, 22), (22, 12), (30, 2), (n, 0)], .15)
    return way_out(on_guard(t, w, 'tear', (n - 14, n - 5)), w, 'tear', path)


def backward(w, z, t0, pace=1.0):
    """[(frame, key)]: over backward on his shoulders, from the kick (hips at `z`) until he is on a knee and a hand, 1.3 m farther back. `pace`: how long it takes, 1 the quickest."""
    K = lambda *a, **k: key(*a, w=w, **k)
    at = lambda f: t0 + f * pace
    arm = lambda x, y, dz, az, el, edge, e: ((x, y, z + dz), (az, el), edge, e)  # (his weapon lies out to his side and turns with him: what points along the way he turns about stays level)
    off = lambda x, y, dz, f, p, e=(0.4, 0.15, 0.9): ((x, y, z + dz), f, p, e)
    kick = K((0.0, 0.37, z - .10), (-140, 0, 0), (-120, 2, 0), (-94, 6, 0), (-58, 4, 0), R=arm(-.62, .13, -.42, 104, 4, (180, 84), (-0.4, 0.1, 0.9)), L=off(.64, .06, -.36, (0.85, 0.0, 0.5), (0, -1, 0)))
    over = K((0.0, 0.60, z - .42), (-186, 0, 4), (-166, 2, 8), (-126, 4, 12), (-78, 0, 16), R=arm(-.62, .24, -.60, 94, 3, (180, 78), (-0.4, 0.1, 0.9)), L=off(.62, .15, -.60, (0.95, 0.15, 0.2), (0.1, 0.3, 0.95), (0.4, 0.3, 0.85)))
    past = K((0.02, 0.60, z - .84), (-246, 0, 6), (-222, 0, 12), (-178, 0, 18), (-128, -4, 22), R=arm(-.54, .33, -.80, 88, -2, (180, 32), (-0.8, 0.0, 0.6)), L=off(.52, .20, -.86, (0.8, -0.3, -0.3), (0.3, 0.3, -0.9), (0.6, 0.75, 0.3)))
    down = K((0.0, 0.45, z - 1.24), (-312, 0, 3), (-292, -3, 4), (-279, -6, 5), (-300, 0, 4), R=arm(-.50, .27, -.64, 80, -3, (180, -69), (-0.8, 0.5, -0.2)), L=off(.22, .035, -.70, (-0.1, -0.1, 1.0), (0, -1, 0), (0.85, 0.1, -0.2)))
    return [(at(0), kick), (at(7), over), (at(13), past), (at(21), down)]


def risen(w, z):
    """[kneeling, half up]: on the one knee, his free hand on the other to get him up by, his eyes on what is before him."""
    K = lambda *a, **k: key(*a, w=w, **k)
    x = max(shod(w)[2][0] * .9, .06)  # (the rapier has his other foot ahead: his hand stays on its own side of that knee)
    out = (1.0, 0.1, 0.2) if w == 'rapier' else None
    kneel = K((0.0, 0.395, z + .11), (18, 0, 2), (26, -5, 3), (33, -10, 4), (12, 4, 0), R=((-0.46, 0.56, z + 0.36), (74, -8), (150, -40), (-0.7, 0.1, -0.7)), L=((x, 0.575, z + 0.47), (-0.2, -0.45, 0.87), (0, -0.9, -0.45), out or (0.85, 0.0, -0.3)))
    half = K((0.0, 0.63, z + .05), (17, -4, 0), (25, -8, 0), (32, -12, 0), (6, 4, 0), R=((-0.46, 0.86, z + 0.24), (66, -14), (150, -40), (-0.7, -0.2, -0.6)), L=((x + .04, 0.66, z + 0.45), (-0.1, -0.5, 0.85), (0, -0.85, -0.5), out or (0.85, -0.1, -0.4)))
    return kneel, half


def kickoff(w):
    """From under what had him on his back: his knees drawn up to his breast, both boots driven up and out, and over backward after them on a shoulder, to a knee and a hand and onto guard."""
    m = timing(w, 'kickoff')
    n = m.frames
    path = stride(m)
    end = float(path[-1][2])
    K = lambda *a, **k: key(*a, w=w, **k)
    under = K((0.0, FLAT, 0.0), (-90, 0, 0), (-81, 0, 0), (-73, 0, 0), (-56, 6, 0), R=((-0.64, 0.10, -0.28), (114, 3), (0, 60), (-0.3, -0.9, -0.1)), L=((.10, .57, -.34), (-0.3, 0.92, 0.15), (0.1, -0.1, 1.0), (0.95, 0.0, 0.2)))
    coil = K((0.0, FLAT + .045, -0.01), (-116, 0, 0), (-97, 0, 0), (-72, 0, 0), (-38, 0, 0), R=((-0.62, 0.11, -0.30), (110, 3), (0, 60), (-0.3, -0.9, -0.1)), L=((.28, .46, -.26), (0.25, 0.85, 0.35), (0.0, -0.35, 0.95), (0.9, 0.0, -0.2)))
    kneel, half = risen(w, end)
    r = stance.ready(w).copy().slide((0, 0, end))
    low = crouched(w, .045, 7, (4, 0, 0)).slide((0, 0, end))
    late = [(50, belt(half.copy(), (0.0, 0.70, end))), (58, low)] if w == 'cane' else [(57, low)]
    t = Take.keyed(n, [(0, under), (5, coil), *backward(w, 0.0, 11), (39, kneel), (47, half), *late, (n, r)], lag=dict(hips=0.0, B=0.0, T=0.0, C=0.0, H=1.0, R=0.5, L=0.5, hand=1.0))
    legs(t, 'R', [(0, 96), (5, 138), (11, 14), (16, 58), (24, 104), (32, 96)], [(0, 106), (5, 138), (11, 8), (17, 60), (24, 104), (32, 118)], [(0, 12), (6, 14), (24, 8)], [(0, 0), (5, -14), (11, -18), (18, 20), (28, 10)])
    legs(t, 'L', [(0, 84), (6, 136), (12.5, 18), (18, 66), (26, 112), (34, 92)], [(0, 100), (6, 138), (12.5, 10), (19, 74), (26, 112), (34, 112)], [(0, 10), (6, 12), (24, 8)], [(0, 0), (6, -14), (12.5, -18), (20, 20), (30, 10)])
    lead, rear, front, behind = shod(w, end)
    foot = float(M.euler_of(stance.ready(w).foot[rear])[0, 0])
    landed(t, rear, behind, [], [(0, 66), (40, 62), (47, 34), (56, 12), (n, foot)], 24, 32, .1)
    landed(t, lead, front, [], [(0, 30), (39, 14), (46, 4), (n, 0)], 27, 36, .15)
    dodges.lift(t, 0, 34)
    aloft(t, 1, 34)
    t = on_guard(t, w, 'kickoff', (n - 16, n - 6), [('L', (0.22, end + .70), 31, 33, -6, 7)])
    return way_out(t, w, 'kickoff', path)


def flung(w):
    """Thrown from it: folded about where it had him, his arms and legs trailing after, he comes down on his back and a shoulder, slides, goes over backward on them to a knee and a hand, stays there for the
    breath it has cost him, and gets up."""
    m = timing(w, 'flung')
    n = m.frames
    path = stride(m)
    end = float(path[-1][2])
    K = lambda *a, **k: key(*a, w=w, **k)
    at = lambda f, off: float(path[int(f)][2]) + off
    thrown = lambda z, x, y, dz, az, el: ((x, y, z + dz), (az, el), (150, -40), (-0.7, -0.4, -0.4))
    open_ = lambda z, x, y, dz, f, p: ((x, y, z + dz), f, p, (0.7, -0.5, -0.3))
    z = [at(0, 0), at(5, .10), at(13, .24), at(19, .30), at(22, .32), at(30, .22)]
    loose = K((0.0, 0.93, z[0]), (-4, 0, 0), (2, 0, 0), (8, 0, 0), (12, 0, 0), R=thrown(z[0], -.44, 1.14, .22, 66, -6), L=open_(z[0], .36, 1.22, .36, (0.1, 0.5, 0.85), (-0.3, -0.8, 0.5)))
    fold = K((0.0, 1.00, z[1]), (-6, 0, -3), (14, 2, -5), (30, 4, -6), (42, 0, -4), R=thrown(z[1], -.42, 1.20, .52, 52, 4), L=open_(z[1], .30, 1.30, .60, (0.1, 0.25, 0.95), (-0.2, -0.95, 0.2)))
    fly = K((0.0, 0.84, z[2]), (-42, 0, -5), (-28, 6, -8), (-12, 10, -10), (12, 4, -4), R=thrown(z[2], -.60, 1.36, .10, 90, 28), L=open_(z[2], .58, 1.40, .14, (0.75, 0.6, 0.3), (0.3, -0.6, 0.75)))
    drop = K((0.0, 0.42, z[3]), (-74, 0, -5), (-64, 6, -9), (-54, 10, -12), (-20, 4, -4), R=((-.66, .42, z[3] - .28), (104, 16), (0, 60), (-0.4, -0.8, 0.0)), L=open_(z[3], .64, .42, -.22, (0.9, -0.2, 0.2), (0.0, -1.0, 0.1)))
    flat = K((0.0, FLAT + .01, z[4]), (-93, 0, -2), (-87, 4, -4), (-80, 8, -6), (-46, 4, -2), R=((-.66, .10, z[4] - .34), (112, 3), (0, 60), (-0.3, -0.9, -0.1)), L=((.64, .06, z[4] - .22), (0.85, 0.0, 0.5), (0, -1, 0), (0.4, 0.15, 0.9)))
    slide = K((0.0, FLAT + .05, z[5]), (-112, 0, 0), (-98, 2, 0), (-82, 5, 0), (-44, 2, 0), R=((-.63, .11, z[5] - .32), (108, 4), (0, 60), (-0.3, -0.9, -0.1)), L=((.64, .06, z[5] - .24), (0.85, 0.0, 0.5), (0, -1, 0), (0.4, 0.15, 0.9)))
    kneel, half = risen(w, end)
    spent = K((0.0, 0.385, end + .14), (46, 0, 3), (66, -3, 4), (80, -6, 5), (62, 2, 0), R=((-0.48, 0.24, end + 0.56), (78, -3), (150, -40), (-0.7, 0.1, -0.7)), L=((0.22, 0.035, end + 0.70), (-0.1, -0.1, 1.0), (0, -1, 0), (0.8, 0.1, -0.2)))
    r = stance.ready(w).copy().slide((0, 0, end))
    low = crouched(w, .05, 8, (4, 0, 0)).slide((0, 0, end))
    late = [(78, belt(half.copy(), (0.0, 0.70, end))), (86, low)] if w == 'cane' else [(85, low)]
    keys = [(0, loose), (5, fold), (13, fly), (19, drop), (22, flat), (30, slide), *backward(w, z[5] - .02, 36), (62, spent), (69, kneel), (76, half), *late, (n, r)]
    t = Take.keyed(n, keys, lag=dict(hips=0.0, B=0.0, T=0.0, C=0.0, H=1.5, R=1.0, L=1.0, hand=1.0))
    legs(t, 'R', [(0, 10), (5, 62), (13, 50), (19, 42), (23, 30), (30, 86), (36, 40), (42, 62), (49, 104), (57, 96)], [(0, 24), (5, 44), (13, 30), (19, 40), (23, 34), (30, 74), (36, 26), (43, 64), (49, 104), (57, 118)], [(0, 6), (13, 16), (23, 14), (36, 8)], [(0, 34), (6, 10), (22, 10), (30, 20), (43, 20), (52, 10)])
    legs(t, 'L', [(0, 4), (6, 46), (14, 70), (20, 58), (25, 40), (32, 96), (38, 50), (44, 72), (51, 110), (59, 92)], [(0, 30), (6, 62), (14, 52), (20, 34), (25, 46), (32, 84), (38, 34), (45, 80), (51, 112), (59, 112)], [(0, 6), (13, 12), (23, 18), (36, 8)], [(0, 38), (7, 14), (22, 6), (32, 22), (45, 20), (54, 10)])
    lead, rear, front, behind = shod(w, end)
    foot = float(M.euler_of(stance.ready(w).foot[rear])[0, 0])
    landed(t, rear, behind, [], [(0, 66), (68, 62), (75, 34), (85, 12), (n, foot)], 49, 57, .1)
    landed(t, lead, front, [], [(0, 30), (62, 14), (74, 4), (n, 0)], 52, 61, .15)
    dodges.lift(t, 16, 59)
    aloft(t, 20, 59)
    t = on_guard(t, w, 'flung', (n - 21, n - 6), [('L', (0.22, end + .70), 57, 64, -6, 7)])
    return way_out(t, w, 'flung', path)


FALL = 18  # the frame by which he is down who is let fall (src/render/playerHeld.ts brings him down from as high as he hung)


def dropped(w):
    """Let fall, back off what held him: his arms go up as he goes down, his boots take it, then his knees and a hand; he coughs, head down, twice, and gets up."""
    m = timing(w, 'dropped')
    n = m.frames
    path = stride(m)
    end = float(path[-1][2])
    K = lambda *a, **k: key(*a, w=w, **k)
    ground = lambda f=(-0.1, -0.1, 1.0): ((0.21, 0.035, 0.74), f, (0, -1, 0), (0.8, 0.1, -0.2))
    side = lambda y=.24, z=.62, el=-3: ((-0.47, y, z), (78, el), (150, -40), (-0.7, 0.1, -0.7))
    hung = K((0.0, 0.93, 0.0), (4, 0, 0), (6, 0, 0), (9, 0, 0), (16, 0, 0), R=((-0.45, 1.10, 0.06), (72, -16), (150, -40), (-0.7, -0.3, -0.6)), L=((0.34, 1.18, 0.30), (0.1, 0.4, 0.9), (-0.4, -0.85, 0.3), (0.7, -0.6, -0.3)))
    fall = K((0.0, 0.92, 0.0), (2, 0, 0), (0, 2, 0), (-3, 4, 0), (20, 0, 0), R=((-0.57, 1.44, 0.10), (92, 22), (40, -30), (-0.5, -0.8, -0.3)), L=((0.55, 1.50, 0.14), (0.7, 0.65, 0.3), (0.3, -0.6, 0.75), (0.5, -0.8, -0.3)))
    touch = K((0.0, 0.84, 0.0), (8, 0, 0), (12, 0, 0), (16, 0, 0), (16, 0, 0), R=((-0.60, 1.32, 0.10), (88, 8), (90, -40), (-0.6, -0.7, -0.3)), L=((0.48, 1.02, 0.44), (0.25, -0.15, 0.95), (-0.1, -0.98, -0.15), (0.75, -0.5, -0.4)))
    deep = K((0.0, 0.56, .04), (26, 0, 0), (38, 0, 0), (50, 0, 0), (34, 0, 0), R=((-0.52, 0.56, 0.44), (78, -6), (150, -40), (-0.7, 0.0, -0.6)), L=((0.26, 0.26, 0.62), (-0.1, -0.4, 0.9), (0, -0.9, -0.4), (0.8, 0.0, -0.3)))
    knees = K((0.0, 0.438, .13), (50, 0, 2), (69, -3, 3), (81, -6, 5), (74, 2, 0), R=side(.24), L=ground())
    sag = K((0.0, 0.424, .14), (52, 0, 2), (74, -3, 4), (90, -6, 6), (104, 3, -2), R=side(.21), L=ground())
    cough = K((0.0, 0.441, .10), (44, 0, 2), (70, -3, 3), (95, -7, 4), (76, 4, 2), R=side(.23, .61), L=ground())
    breath = K((0.0, 0.438, .13), (50, 0, 2), (68, -3, 3), (78, -6, 5), (80, 2, 0), R=side(.25, .61), L=ground())
    kneel, half = risen(w, 0.0)
    r = stance.ready(w)
    low = crouched(w, .045, 7, (4, 0, 0))
    late = [(53, belt(half.copy(), (0.0, 0.68, 0.0))), (60, low)] if w == 'cane' else [(58, low)]
    t = Take.keyed(n, [(0, hung), (9, fall), (FALL, touch), (22, deep), (26, knees), (30, sag), (33, cough), (36, sag), (39, cough), (43, breath), (47, kneel), (51 if w != 'cane' else 50, half), *late, (n, r)],
                   lag=dict(hips=0.0, B=0.0, T=0.0, C=0.0, H=1.2, R=1.5, L=0.6, hand=1.5)).slide(path)
    legs(t, 'R', [(0, 10), (8, 26), (15, 14)], [(0, 22), (8, 40), (15, 22)], 5, [(0, 40), (15, 26)])
    legs(t, 'L', [(0, 4), (8, 14), (15, 20)], [(0, 34), (8, 30), (15, 26)], 6, [(0, 44), (15, 24)])
    lead, rear, front, behind = shod(w, end)
    foot = float(M.euler_of(stance.ready(w).foot[rear])[0, 0])
    landed(t, rear, (behind[0] * .9, end - .13, behind[2] * .6), [(56, 62, *behind, .03, 0)], [(0, 24), (FALL, 14), (22, 40), (26, 70), (44, 70), (51, 40), (58, 14), (n, foot)], 11, FALL, .1)
    landed(t, lead, (front[0] * .9, end - .07, front[2] * .6 + 6), [(43, 50, *front, .05, 10)], [(0, 24), (FALL, 14), (22, 42), (26, 66), (42, 66), (49, 10), (54, 2), (n, 0)], 11, FALL, .1)
    t = on_guard(t, w, 'dropped', (n - 20, n - 5), [('L', (0.21, end + .74), 26, 40, -6, 7)])
    return way_out(t, w, 'dropped', path)


OUT = dict(tear=tear, kickoff=kickoff, flung=flung, dropped=dropped)


def build():
    return [f() for f in LOOPS.values()] + [f(w) for w in WEAPONS for f in (*OUT.values(), slain)]

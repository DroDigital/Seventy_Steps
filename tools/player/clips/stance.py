"""How he stands with each weapon: `ready`, on guard, what every blow begins from and comes back to and what he keeps while a fight lasts, and `ease`, how he stands when there is none.
One frame each, as takes (motion/take.py); locomotion.py breathes them into loops.

He is no soldier, but he has learnt: the sword-cane low and to the side, the axe in both hands over the right shoulder, the razor close behind a raised left hand, the cutlass high and
broad, the rapier side-on with its point in the other's face.
"""
from functools import lru_cache
import numpy as np
from motion import maths as M
from motion.take import Take


def from_source(name, weapon, frame=0.0, mirrored=False):
    t = Take.perform(name, [frame], still=True, weapon=weapon)
    return t.mirrored() if mirrored else t


def boots(t, R, L, heelR=0.0, heelL=0.0, outR=0.12, outL=0.12):
    """The boots stood at (x, z, yaw), a heel up by degrees."""
    t.steps('R', R, out=outR, heel=[(0, heelR)])
    t.steps('L', L, out=outL, heel=[(0, heelL)])
    return t


def upright(t, k):
    """The spine and hips `k` of the way back to upright."""
    eye = np.repeat(np.eye(3)[None], t.n, 0)
    for part in 'BTC':
        m = getattr(t, part)
        e = M.euler_of(m)
        e[:, [0, 2]] *= 1 - k
        setattr(t, part, M.euler(e))
    return t


def wrist(t, side, at, blade=None, edge=None, pole=None):
    """A wrist put at a place in his own axes, the elbow bent toward `pole`; the right hand turned so the weapon points `blade` (az, el), its edge toward `edge` (az, el)."""
    if pole is not None:
        t.pole[side] = np.einsum('nji,nj->ni', t.C, M.unit(np.repeat([np.asarray(pole, float)], t.n, 0)))
    if side == 'R':
        t.hold = Take(t.n, t.arm).hold  # (places are keyed for a weapon held as it is keyed: `settle` comes after)
    t.put_wrist(side, np.repeat([np.asarray(at, float)], t.n, 0))
    if blade is not None:
        t.aim([(0, tuple(blade) + (tuple(edge) if edge else ()))], s=side)
        t.put_wrist(side, np.repeat([np.asarray(at, float)], t.n, 0))
        return t.easy(side)
    return t.loose(side)


def pose(base, hips=None, B=None, T=None, C=None, H=None, R=None, L=None, slack=1.0):
    """A key pose made from another: the pelvis at `hips`, the pelvis, waist, ribs and head turned to `B`, `T`, `C`, `H` (x forward, y to his left, z to his right, degrees), the right hand
    `R` = (place, blade (az, el)[, edge (az, el)[, elbow's way]]) and the left `L` = (place[, elbow's way[, what it holds (az, el)]]), the hands' places reckoned from the floor under
    his root."""
    t = base.copy()
    arms = {s: t.wrist_at(s) - t.hips for s in 'RL'}
    if hips is not None:
        t.hips = np.array([hips], float)
    for k, v in (('B', B), ('T', T), ('C', C), ('H', H)):
        if v is not None:
            setattr(t, k, M.euler([v]))
    if R is not None:
        wrist(t, 'R', *R)
    else:
        t.put_wrist('R', t.hips + arms['R'])
    if L is not None:
        wrist(t, 'L', L[0], L[2] if len(L) > 2 else None, None, L[1] if len(L) > 1 else None)
        if len(L) < 3:
            t.loose('L', slack)
    else:
        t.put_wrist('L', t.hips + arms['L'])
    return t


def ready_cane():
    t = upright(from_source('idle-sword', 'cane'), 0.35)
    t.hips = np.array([[-0.01, 0.835, -0.02]])
    boots(t, (-0.17, -0.20, -38), (0.13, 0.21, 4), heelR=6)
    wrist(t, 'R', (-0.41, 0.93, 0.05), (26, -20), (120, -30), pole=(-0.6, -0.3, -0.7)).settle('R')
    wrist(t, 'L', (0.27, 1.02, 0.27), (12, 34), pole=(0.8, -0.5, -0.3)).settle('L', roll=0.0)
    return t


def ready_axe():
    t = upright(from_source('idle-shield', 'axe'), 0.2)
    t.hips = np.array([[0.0, 0.85, -0.03]])
    t.add('B', (0, -16, 0)).add('spine', (6, -14, 0))
    boots(t, (-0.17, -0.21, -40), (0.14, 0.20, -4), heelR=4)
    wrist(t, 'R', (-0.34, 1.26, 0.10), (165, 52), (-15, 38), pole=(-0.75, -0.6, -0.2)).settle('R')
    return t.both(-0.235, pole=(0.5, -0.8, 0.1)).clasped(-0.235)


def ready_razor():
    t = upright(from_source('fighting-idle', 'razor', mirrored=True), 0.0)
    t.hips = np.array([[0.0, 0.85, 0.0]])
    t.add('spine', (8, 0, 0))
    boots(t, (-0.15, -0.20, -32), (0.12, 0.19, 0), heelR=16)
    wrist(t, 'R', (-0.24, 1.17, 0.17), (28, 34), (20, -50), pole=(-0.7, -0.7, -0.2)).settle('R')
    wrist(t, 'L', (0.13, 1.30, 0.36), pole=(0.55, -0.8, 0.0))
    return t


def ready_cutlass():
    t = upright(from_source('idle-shield', 'cutlass'), 0.5)
    t.hips = np.array([[0.0, 0.85, -0.02]])
    t.add('B', (0, -14, 0)).add('spine', (2, -12, 0))
    boots(t, (-0.20, -0.20, -42), (0.16, 0.22, 2), heelR=3)
    wrist(t, 'R', (-0.52, 1.33, 0.02), (25, 58), (15, -30), pole=(-0.5, -0.85, -0.2)).settle('R')
    wrist(t, 'L', (0.36, 1.06, 0.22), pole=(0.8, -0.4, -0.5))
    return t


def ready_rapier():
    t = upright(from_source('fighting-idle', 'rapier'), 0.6)
    t.hips = np.array([[0.0, 0.84, 0.0]])
    t.B = M.euler([(0, 48, 0)])
    t.T = M.euler([(2, 54, 0)])
    t.C = M.euler([(4, 60, 0)])
    boots(t, (-0.10, 0.25, 4), (0.09, -0.25, 74), heelL=0, outR=0.0, outL=0.2)
    wrist(t, 'R', (-0.19, 1.25, 0.46), (-2, 14), (0, -76), pole=(-0.55, -0.8, -0.1)).settle('R')
    wrist(t, 'L', (0.27, 1.59, -0.38), pole=(0.4, -0.7, -0.6))
    return t


READY = {'cane': ready_cane, 'axe': ready_axe, 'razor': ready_razor, 'cutlass': ready_cutlass, 'rapier': ready_rapier}


@lru_cache(None)
def _ready(weapon):
    t = READY[weapon]()
    t.H = np.eye(3)[None]
    return t


def ready(weapon, n=1):
    return _ready(weapon).at(np.zeros(n))


# ---- on his guard ------------------------------------------------------------------------------------------------------------------------------------

def low_stance(weapon, hips, yaw=(-10, -14, -16), lean=6, R=(-0.17, -0.19, -34), L=(0.13, 0.20, 4), heelR=8):
    """Set to take a blow: the knees bent, the weight between the boots, the chin down."""
    t = ready(weapon).copy()
    t.hips = np.array([hips], float)
    t.B, t.T, t.C, t.H = (M.euler([v]) for v in ((lean * 0.5, yaw[0], 0), (lean, yaw[1], 0), (lean + 2, yaw[2], 0), (9, -3, 0)))
    return boots(t, R, L, heelR=heelR)


def guard_cane():
    """The cane whole, in both hands, a bar before his face from high on the right to low on the left."""
    t = low_stance('cane', (0.0, 0.80, 0.0), yaw=(-6, -8, -10), lean=5)
    wrist(t, 'R', (-0.29, 1.43, 0.32), (-82, -22), pole=(-0.8, -0.55, -0.1))
    t.settle('R', roll=0.0).both(0.52, item='sheath', pole=(0.7, -0.75, 0.0))
    return t.clasped(0.52, 'sheath')


def guard_axe():
    """The haft upright before him in both hands, the head over his right eye."""
    t = low_stance('axe', (0.0, 0.80, -0.01), yaw=(-14, -20, -24), lean=5)
    wrist(t, 'R', (-0.13, 1.30, 0.36), (48, 64), (-10, 20), pole=(-0.8, -0.6, 0.0)).settle('R')
    return t.both(-0.235, pole=(0.7, -0.75, 0.0)).clasped(-0.235)


def guard_razor():
    """The left forearm up before his face, the razor drawn back behind it."""
    t = low_stance('razor', (0.0, 0.79, 0.0), yaw=(-20, -30, -38), lean=9)
    wrist(t, 'R', (-0.33, 1.13, 0.06), (10, 24), (20, -60), pole=(-0.6, -0.5, -0.6)).settle('R')
    wrist(t, 'L', (0.02, 1.47, 0.36), pole=(0.55, -0.85, 0.1))
    return t


def guard_cutlass():
    """The hilt high at the right and the blade across his brow, the left palm braced behind its point."""
    t = low_stance('cutlass', (0.0, 0.80, -0.02), yaw=(-8, -10, -12), lean=5)
    wrist(t, 'R', (-0.27, 1.40, 0.35), (-80, 12), (0, 60), pole=(-0.7, -0.7, 0.0)).settle('R')
    tip = t.blade(0.42)[0][0]
    wrist(t, 'L', (tip[0] + 0.02, tip[1] - 0.06, tip[2] - 0.05), pole=(0.75, -0.65, 0.0))
    return t


def guard_rapier():
    """The point up and the hilt before his breast, the left hand open beside it to beat the other's blade away."""
    t = ready('rapier').copy()
    t.hips = np.array([[0.0, 0.81, -0.05]])
    t.B, t.T, t.C = M.euler([(0, 40, 0)]), M.euler([(2, 42, 0)]), M.euler([(3, 42, 0)])
    boots(t, (-0.10, 0.25, 4), (0.09, -0.25, 74), outR=0.0, outL=0.2)
    wrist(t, 'R', (-0.16, 1.15, 0.34), (-14, 62), (-5, -30), pole=(-0.65, -0.75, -0.1)).settle('R')
    wrist(t, 'L', (0.13, 1.30, 0.19), pole=(0.8, -0.5, -0.4))
    return t


def wary_cane():
    """With a foe before him and no blow struck yet: the cane whole still, held low before him in both hands, the right on the handle by his belt and the left ahead of it about the sheath, its
    foot toward the foe: the one drawn back and the other put forward, it is a blade and a stick."""
    t = ready('cane').copy()
    t.hips = np.array([[-0.005, 0.825, -0.01]])
    t.B, t.T, t.C = M.euler([(3, -8, 0)]), M.euler([(8, -10, 0)]), M.euler([(12, -12, 0)])
    t.H = np.eye(3)[None]
    wrist(t, 'R', (-0.115, 0.995, 0.17), (-30, 14), pole=(-0.75, -0.55, -0.3))
    t.settle('R', roll=0.0).both(0.24, item='sheath', pole=(0.75, -0.6, -0.2))
    return t.clasped(0.24, 'sheath')


@lru_cache(None)
def _wary():
    return wary_cane()


def wary(weapon, n=1):
    """How he stands to a foe with what he has not yet used: the sword-cane whole; anything else as he will strike with it."""
    return _wary().at(np.zeros(n)) if weapon == 'cane' else ready(weapon, n)


GUARD = {'cane': guard_cane, 'axe': guard_axe, 'razor': guard_razor, 'cutlass': guard_cutlass, 'rapier': guard_rapier}


@lru_cache(None)
def _guard(weapon):
    return GUARD[weapon]()


def guard(weapon, n=1):
    return _guard(weapon).at(np.zeros(n))


# ---- at his ease -------------------------------------------------------------------------------------------------------------------------------------

def standing(weapon, hips=(0.018, 0.905, 0.0), tilt=3.5):
    """His weight on the left leg, the right knee slack, his shoulders level over it."""
    t = upright(from_source('idle-subtle', weapon), 0.6)
    t.hips = np.array([hips], float)
    t.B = M.euler([(1, 6, -tilt)])
    t.T = M.euler([(2, 3, tilt * 0.35)])
    t.C = M.euler([(4, -2, tilt * 0.7)])
    t.H = M.euler([(2, 0, 0)])
    boots(t, (-0.15, 0.09, -24), (0.105, -0.045, 14), outR=0.35, outL=0.15)
    return hanging(t)


HANG = np.array([0.182, -0.529, 0.075])  # metres from his left shoulder to that wrist as the arm hangs: out from the coat, with light between the two, the hand outside and before the lantern at his hip


def hanging(t, late=0):
    """The left arm let hang of its own weight, slack at the elbow and clear of his skirts, the thumb ahead and the palm to his thigh: nothing holds it up. In a loop it follows what his shoulder does `late` samples after."""
    S = t.shoulder('L')
    mean = S.mean(0)
    at = mean + HANG + np.roll(S - mean, late, 0)
    t.pole['L'] = np.einsum('nji,nj->ni', t.C, M.unit(np.repeat([[0.55, 0.0, -0.8]], t.n, 0)))
    return t.put_wrist('L', at).loose('L', bend=(4.0, 14.0, -4.0))


def ease_cane():
    """Leant a little on his stick, planted out before his right boot, his hand laid over the knob."""
    t = standing('cane', hips=(-0.004, 0.900, 0.0), tilt=1.5)
    t.pole['R'] = np.einsum('nji,nj->ni', t.C, M.unit(np.array([[-0.55, -0.35, -0.75]])))
    return t.lean_on((-0.40, 0.012, 0.42), (-0.32, 0.955, 0.265))


def ease_axe():
    """The axe over his shoulder."""
    from clips import gaits
    t = standing('axe')
    return gaits.shouldered(t, 0.0)


def ease_razor():
    t = standing('razor')
    wrist(t, 'R', (-0.285, 0.945, 0.04), (20, -40), (200, -50), pole=(-0.5, -0.1, -0.9))
    return t.settle('R', roll=0.3)


def ease_cutlass():
    t = standing('cutlass')
    wrist(t, 'R', (-0.33, 0.955, 0.05), (48, -42), (60, -70), pole=(-0.6, -0.1, -0.8))
    return t.settle('R', roll=0.3)


def ease_rapier():
    """The long blade let down before his boot."""
    t = standing('rapier')
    wrist(t, 'R', (-0.31, 0.940, 0.05), (20, -42), (200, -48), pole=(-0.6, -0.1, -0.8))
    return t.settle('R', roll=0.3)


EASE = {'cane': ease_cane, 'axe': ease_axe, 'razor': ease_razor, 'cutlass': ease_cutlass, 'rapier': ease_rapier}


@lru_cache(None)
def _ease(weapon):
    return EASE[weapon]()


def ease(weapon, n=1):
    return _ease(weapon).at(np.zeros(n))

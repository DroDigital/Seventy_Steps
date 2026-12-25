"""The rapier (2026-12-22): side-on, the point always in the other's face. A lunge off the left leg and a second off the back boot gathered up, and for the heavy blow the fleche: he falls after
his own point and has to run to keep his feet. Keyed here."""
from clipkit import timing
from clips import blow, parries, stance
from motion.take import Played

W = 'rapier'
EDGE = (0, -86)


def P(hips, B, T, C, H, R, blade, L, pole=(-0.5, -0.85, -0.05), lpole=(0.4, -0.7, -0.6)):
    """The hands from the floor under his hips, the way he is going: he stands side-on to it all."""
    z = hips[2]
    return stance.pose(stance.ready(W), hips, B, T, C, H, R=((R[0], R[1], z + R[2]), blade, EDGE, pole), L=((L[0], L[1], z + L[2]), lpole))


def wielded(m, t, edge=4.0):
    """The arm put to the blow (motion/wrist.py): the blade as it was keyed while it lands, its edge by `edge`, and joined to what goes before and after."""
    return t.settle('R', firm=(m.hit0 - 1, m.hit1), edge=edge, quick=2.0, pin=(0, t.n - 1)).elbowed('L', wrist=0.0, quick=2.0, pin=(0, t.n - 1)).loose('L')


def light1():
    m = timing(W, 'light1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    draw = P((-0.01, 0.80, -0.05), (0, 46, 0), (0, 50, 0), (2, 52, 0), (4, 0, 0), (-.22, 1.24, .30), (4, 6), (.27, 1.60, -.33))
    reach = P((0.0, 0.80, 0.20), (2, 50, 0), (6, 56, 2), (8, 62, 4), (3, 0, 0), (-.12, 1.36, .70), (0, 3), (.31, 1.54, -.38))
    out = P((0.0, 0.70, 0.66), (4, 56, 2), (12, 64, 5), (14, 74, 9), (2, 2, 0), (-.05, 1.36, .82), (0, 0), (.22, 1.16, -.52))
    held = P((0.0, 0.69, 0.70), (4, 57, 2), (12, 66, 5), (14, 76, 9), (2, 2, 0), (-.05, 1.34, .82), (0, -1), (.22, 1.12, -.54))
    t = blow.keyed(m, r, [(3, draw), (h0 - 4, reach), (h0 + 1, out), (h1 + 4, held)], r, (n - 13, n - 1), {
        'R': dict(steps=[(3, h0, -.09, 1.26, 2, .07), (n - 11, n - 2, 'home')], out=0.0),
        'L': dict(steps=[(h0 - 5, h0 + 3, .09, .14, 82, .015, 6), (n - 12, n - 1, 'home')], heel=[(0, 0), (h0 - 5, 6), (h0 + 3, 14), (n - 13, 12), (n - 12, 0)], out=.2)})
    return Played(m, 'rapier.light1', wielded(m, t))


def light2(before=None):
    """The left boot gathered up under him, and again, from higher."""
    m = timing(W, 'light2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light1(), 20)
    draw = P((0.0, 0.79, 0.12), (0, 48, 0), (2, 52, 0), (4, 54, -2), (4, 0, 0), (-.24, 1.40, .30), (4, -4), (.28, 1.55, -.34))
    reach = P((0.0, 0.80, 0.34), (2, 50, 0), (6, 56, 2), (8, 62, 3), (4, 0, 0), (-.13, 1.50, .66), (0, -5), (.31, 1.52, -.38))
    out = P((0.0, 0.69, 0.72), (6, 56, 2), (14, 64, 5), (18, 74, 8), (0, 2, 0), (-.05, 1.42, .82), (0, -8), (.22, 1.16, -.52))
    held = P((0.0, 0.68, 0.76), (6, 57, 2), (14, 66, 5), (18, 76, 8), (0, 2, 0), (-.05, 1.40, .82), (0, -9), (.22, 1.12, -.54))
    t = blow.keyed(m, s, [(4, draw), (h0 - 3, reach), (h0 + 1, out), (h1 + 4, held)], r, (n - 13, n - 1), {
        'R': dict(steps=[(4, h0, -.09, 1.30, 2, .07), (n - 11, n - 2, 'home')], out=0.0),
        'L': dict(steps=[(0, 5, .09, .20, 78, .05, 6), (n - 12, n - 1, 'home')], heel=[(0, 14), (3, 0), (h0 - 2, 0), (h0 + 2, 14), (n - 13, 12), (n - 12, 0)], out=.2)})
    return Played(m, 'rapier.light2', wielded(m, t))


def heavy1():
    m = timing(W, 'heavy1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    far = m.motion[2]
    sink = P((-0.01, 0.745, -0.12), (0, 46, 0), (-2, 50, -2), (0, 54, -4), (6, 0, 0), (-.24, 1.20, .22), (4, 8), (.27, 1.52, -.31))
    wait = P((-0.01, 0.735, -0.14), (0, 46, 0), (-2, 50, -2), (0, 54, -4), (6, 0, 0), (-.24, 1.20, .20), (4, 8), (.27, 1.54, -.31))
    fall = P((-0.02, 0.80, 0.36), (14, 46, 4), (24, 50, 8), (28, 54, 12), (-6, 0, 0), (-.08, 1.40, .84), (0, 2), (.28, 1.40, -.36))
    run = P((-0.03, 0.84, 1.62), (22, 36, 4), (34, 44, 6), (38, 52, 8), (-14, 0, 0), (-.05, 1.36, .94), (0, 1), (.24, 1.20, -.36))
    out = P((-0.03, 0.76, far - .16), (20, 34, 4), (34, 46, 6), (38, 58, 8), (-14, 0, 0), (-.05, 1.28, .96), (0, 0), (.28, 1.16, -.38))
    held = P((-0.03, 0.72, far + .04), (16, 34, 3), (28, 46, 5), (32, 58, 7), (-10, 0, 0), (-.06, 1.20, .92), (0, -2), (.30, 1.12, -.36))
    t = blow.keyed(m, r, [(8, sink), (11, wait), (h0 - 7, fall), (h0 - 2, run), (h0 + 3, out), (h1 + 6, held)], r, (n - 19, n - 2), {
        'L': dict(steps=[(h0 - 8, h0 + 2, .10, far + .12, 22, .24), (n - 11, n - 1, 'home')], heel=[(0, 0), (9, 0), (h0 - 8, 34), (h0 - 6, 20), (h0 + 1, 0)], out=.15),
        'R': dict(steps=[(11, h0 - 5, -.08, 1.30, 2, .10), (h0 - 4, h0 + 3, -.12, far - .36, -8, .12, 10), (n - 17, n - 6, 'home')], heel=[(0, 0), (h0 - 6, 0), (h0 - 4, 22), (h0 - 1, 10), (h0 + 3, 14), (n - 20, 18), (n - 17, 6), (n - 15, 0)], out=.05)})
    return Played(m, 'rapier.heavy1', wielded(m, t))


def build():
    a = light1()
    return [a, light2(a), heavy1(), parries.parry(W)]

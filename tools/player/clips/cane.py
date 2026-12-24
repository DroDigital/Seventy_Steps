"""The sword-cane's blows (2026-12-22): a chain of three that walks him forward, right boot, left boot, right (a rising cut out of the tail guard, a backhand passed through with the left
boot, a fencer's lunge), and two heavy blows, a cleave from over the head into a deep lunge and a wheel right round into another. From CC0 performances (motion/CREDITS.md), timed, stepped
and finished here."""
import numpy as np
from clipkit import timing
from clips import blow, dodges, parries, stance
from motion import maths as M
from motion.take import Played, Take

W = 'cane'
BACK = 0.3  # metres


def wielded(m, t, edge=4.0):
    """The arm put to the blow (motion/wrist.py): the blade as it was keyed while it lands, its edge by `edge`, and joined to what goes before and after."""
    ends = (0, t.n - 1)
    t.settle('R', firm=(m.hit0 - 1, m.hit1), edge=edge, quick=1.6, pin=ends)
    return dodges.off_ground(dodges.swung_clear(t).settle('L', roll=0.0, line=0.5, quick=1.6, pin=ends), W)


def light1():
    m = timing(W, 'light1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    t = blow.perform(m, 'sword-regular-a', [(0, 0.8), (4, 2.3), (h0 - 3, 4.2), (h0, 5.1), (h0 + 2, 6.05), (h1, 6.9), (h1 + 6, 8.2), (n, 9.0)])
    t.upright(34, 16).shift([(0, (0, 0, 0)), (h0 - 6, (0, .05, -.07)), (h0 - 2, (0, .06, -.06)), (h0 + 2, (0, .05, .06)), (h1 + 4, (0, .04, .06))])
    t = blow.between(m, t, r, r, (0, 6), (n - 15, n - 2), {
        'R': dict(steps=[(3, h0, -.20, .80, -8), (n - 12, n - 3, 'home')], out=.15),
        'L': dict(heel=[(0, 0), (6, 8), (h0, 38), (h1 + 6, 34), (n - 9, 26), (n - 6, 0)], pivot=[(4, 0), (h0, 26), (n - 9, 30), (n - 6, 0)], steps=[(n - 9, n - 1, 'home')])})
    return Played(m, 'cane.light1', wielded(m, t), drawn=True, props=['sheath'])


def light2(before=None):
    m = timing(W, 'light2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light1(), 22)
    t = blow.perform(m, 'sword-regular-b', [(0, 0), (6, 3.4), (h0 - 1, 4.75), (h0, 5.15), (h0 + 2, 6.05), (h1, 7.0), (h1 + 3, 8.1), (h1 + 9, 9.6), (n, 11)])
    t.upright(34, 16).shift([(0, (0, .06, 0)), (h0, (0, .09, .01)), (h1 + 6, (0, .06, .02))])
    t = blow.between(m, t, s, r, (0, 5), (n - 15, n - 2), {
        'L': dict(steps=[(2, h0, .20, .80, 14), (n - 8, n - 1, 'home')], out=.15),
        'R': dict(heel=[(0, 0), (5, 14), (h0, 40), (h1 + 5, 36), (n - 11, 24), (n - 8, 0)], pivot=[(3, 0), (h0 + 1, -30), (n - 12, -34), (n - 8, 0)], steps=[(n - 11, n - 3, 'home')])})
    return Played(m, 'cane.light2', wielded(m, t), drawn=True, props=['sheath'])


def light3(before=None):
    """The lunge: he gathers over the left boot with the hilt drawn back at his ribs and the open left hand out at the mark, then the right boot goes, the hips behind it, and the arm
    straightens last, the left thrown back to balance it."""
    m = timing(W, 'light3')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or light2(), 22)
    coil = stance.pose(r, (0.03, 0.80, 0.12), (6, -34, 0), (8, -44, 2), (8, -58, 3), (4, -4, 0),
                       R=((-0.27, 1.17, -0.13), (-3, 3), (0, -85), (-0.6, -0.1, -0.8)), L=((0.08, 1.33, 0.56), (0.7, -0.7, 0.1), (6, 20)))
    drive = stance.pose(r, (0.02, 0.745, 0.60), (8, 4, 0), (12, 8, 2), (14, 6, 4), (4, 0, 0),
                        R=((-0.20, 1.15, 0.86), (-2, 2), (0, -85), (-0.6, -0.7, -0.2)), L=((0.33, 1.13, 0.52), (0.7, -0.6, -0.3), (-60, 16)))
    out = stance.pose(r, (0.0, 0.70, 0.86), (8, 40, 3), (12, 52, 9), (10, 62, 16), (4, 4, 0),
                      R=((-0.05, 1.22, 1.74), (-2, -2), (0, -85), (-0.4, -0.9, 0.0)), L=((0.36, 1.18, 0.44), (0.3, -0.2, -0.9), (-160, 12)))
    held = stance.pose(r, (0.0, 0.695, 0.90), (8, 41, 3), (12, 54, 10), (10, 64, 18), (4, 4, 0),
                       R=((-0.05, 1.19, 1.77), (-2, -4), (0, -85), (-0.4, -0.9, 0.0)), L=((0.38, 1.25, 0.42), (0.3, -0.2, -0.9), (-162, 24)))
    t = Take.keyed(n, [(0, s), (6, coil), (9, coil), (h0 - 1, drive), (h0 + 2, out), (h1 + 8, held), (n, held)])
    f = np.arange(n + 1)
    t = Take.mix(t, r.at(np.zeros(n + 1)).slide(blow.stride(m)[-1]), M.ramp(f, n - 20, n - 2))
    b, home, z1 = s.boots(), r.boots(), m.motion[2]
    t.steps('R', b['R'][1], [(8, h0 + 1, -0.13, 1.30, -4, .07), (n - 9, n - 1, home['R'][1][0], home['R'][1][1] + z1, home['R'][1][2])], out=.12, heel=[(0, 20), (8, 30), (h0, 0)])
    t.steps('L', b['L'][1], [(n - 20, n - 8, home['L'][1][0], home['L'][1][1] + z1, home['L'][1][2], .09)], out=.2,
            heel=[(0, 0), (9, 0), (h0 + 1, 38), (n - 20, 36), (n - 12, 0)], pivot=[(0, 0), (8, 30), (h0 + 2, 52), (n - 20, 48), (n - 12, 0)])
    return Played(m, 'cane.light3', wielded(m, t), drawn=True, props=['sheath'])


def heavy1():
    """The cleave: the blade carried up and behind as the left hand reaches for the mark, then the right boot and the whole weight of him come down through it."""
    m = timing(W, 'heavy1')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    t = blow.perform(m, 'sword-attack-rm', [(0, 1), (8, 4.2), (h0 - 8, 8.2), (h0 - 4, 10.2), (h0, 11.9), (h0 + 2, 12.9), (h1, 14.6), (h1 + 4, 16.2), (h1 + 12, 20), (n, 26)])
    t.upright(50, 30).slide(np.stack([0 * t.t, 0 * t.t, -t.hips[:, 2]], -1))
    t.shift([(0, (0, 0, 0)), (h0 - 6, (0, 0, -.10)), (h0 + 3, (0, -.02, .04)), (n, (0, 0, .04))])
    t = blow.between(m, t, r, r, (0, 9), (n - 19, n - 2), {
        'R': dict(steps=[(h0 - 11, h0 + 1, -.17, 1.34, -8, .10), (n - 16, n - 6, 'home')], out=.12, heel=[(0, 6), (h0 - 14, 8), (h0 - 11, 0)]),
        'L': dict(heel=[(0, 0), (h0 - 6, 6), (h0 + 2, 40), (n - 16, 36), (n - 11, 0)], pivot=[(0, 0), (h0 - 12, 12), (h0 + 2, 40), (n - 15, 30), (n - 11, 0)], steps=[(n - 12, n - 3, 'home')], out=.15)})
    return Played(m, 'cane.heavy1', wielded(m, t), drawn=True, props=['sheath'])


def heavy2(before=None):
    """The wheel: he goes right round on the right boot with the blade laid out behind him, leaves the ground, and lands on the left with it coming down."""
    m = timing(W, 'heavy2')
    h0, h1, n = m.hit0, m.hit1, m.frames
    r = stance.ready(W)
    s = blow.pose_of(before or heavy1(), 44)
    t = blow.perform(m, 'sword-regular-c-rm', [(0, 3.4), (5, 6.0), (h0 - 14, 8.4), (h0 - 8, 11), (h0 - 4, 13), (h0, 14.6), (h0 + 2, 15.4), (h1, 16.8), (h1 + 6, 18), (n, 23)])
    b = s.boots()
    f = np.arange(n + 1)
    t.upright(42, 24).slide((b['R'][1][0] - t.ankle['R'][6, 0], 0, b['R'][1][1] - t.ankle['R'][6, 2]))
    t.shift([(0, (0, 0, 0)), (5, (0, 0, -.14)), (10, (0, 0, -.12)), (h0 - 10, (0, 0, 0)), (n, (0, 0, 0))])
    t.slide(np.stack([0 * f, 0 * f, -BACK * M.ramp(f, h0 - 12, h0 - 2)], -1))  # (the performer comes down well ahead of where the game has him: his head would be in the one he strikes)
    t = Take.mix(s.at(np.zeros(n + 1)), t, M.ramp(f, 0, 7))
    blow.own_steps(t, {'R': [(0, h0 - 7, b['R'][1]), (h0 + 3, n, (-.10, .62 - BACK, -46))], 'L': [(0, 1, b['L'][1]), (h0 - 1, n)]})
    t = Take.mix(t, r.at(np.zeros(n + 1)).slide(blow.stride(m)[-1]), M.ramp(f, n - 20, n - 2), legs=0.0)
    home, z1 = r.boots(), m.motion[2]
    t = blow.settle(t, h1 + 4, {
        'R': dict(steps=[(n - 19, n - 8, home['R'][1][0], home['R'][1][1] + z1, home['R'][1][2])], heel=[(0, 36), (n - 19, 36), (n - 12, 0)], out=.12),
        'L': dict(steps=[(n - 9, n - 1, home['L'][1][0], home['L'][1][1] + z1, home['L'][1][2])], out=.12)})
    t.on_ball('R', h0 + 3, n - 20, -24)
    return Played(m, 'cane.heavy2', wielded(m, t), drawn=True, props=['sheath'])


def build():
    a = light1()
    b = light2(a)
    c = light3(b)
    d = heavy1()
    return [a, b, c, d, heavy2(d), parries.parry(W)]

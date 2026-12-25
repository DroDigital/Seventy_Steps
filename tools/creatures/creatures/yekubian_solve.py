"""
The Yekubian's pose from its clips' channels (yekubian_clips.py and the rest): a worm bent in an L, turned joint by joint up from its bend and
back from it, its limbs reached by two bones each, and what stands round its head.

Channels (metres, or degrees; a limb's end in its name, `s`: R, L the front arms, R2, L2 the second pair, L0..R5 the walking legs):
    root, root_rot              the whole of it moved, and turned (pitch, yaw, roll) about the middle of its bend
    bow, up0..up5               the raised half bowed, shared over its six joints; and each joint's own turn
    trail, hind0..hind6         the same of the half that lies along the ground
    look, level, disc           the way the disc is held (0: ahead), how much of the trunk's turning it is held against, and its own turn
    foot<s>, ride<s>, knee<s>   a claw's place on the ground; how far it is carried by the trunk instead; more to the way its knee stands
    wrist<s>, elbow<s>          a wrist's place, and more to the way the elbow stands off, both as the stretch of trunk the arm leaves lay at rest
    turn<s>                     the forearm turned about its own line (up to TWIST), so that the palm faces where it should
    flex<s>, side<s>            the hand bent toward its palm, and toward its thumb
    dig<s>, thumb<s>            the three claws, and the thumb, closed
    box, box_rot, box_spin      the box moved, turned, and spun about the line between the palms that hold it
    grip                        1: the second pair's hands go with the box; 0: they go where they are told
    lost, fell, fell_rot        1: the box is out of its hands, its middle at `fell` in the model and turned so
    flat                        the ring of spikes: 0 standing as at rest, 1 laid down along the neck
    spk<k>, spt<k>              a spike's own turn (down along the neck, round it), and its outer half's
    cil<j>                      a tuft of the fringe folded ahead over the disc's face, and swept round the rim
    fan_open, fan_flap, fan<j>  the fan spread (1) or drawn together (-1), lifted, and each rib's own (lift, spread)
    morph_comb0..4, morph_gape, morph_purse, scale_<bone>       the skin's shapes (yekubian_morphs.py) and swells (scales.py)

An elbow and a knee bend about their own hinge. A hand never twists on its forearm: the forearm turns, as one shell in the elbow's socket.
A hand on the box keeps to the side it holds as the box is tilted, as far as a wrist bends. And whatever the channels ask, the ground holds
it up (`rests`): its belly presses into it by two centimetres and no more, its tail and its fan lie along it, its hands, its fringe and the box
come to rest on it.
"""

from __future__ import annotations

from math import atan2, degrees, exp

import numpy as np

from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp

import yekubian_body as made
import yekubian_box as box_
import yekubian_limbs as limbs
import yekubian_rig as rig_
from yekubian_rig import ARMS, CILS, FANS, FAN_WAY, HIND, LEGS, SPIKES, UP

ACROSS = np.array([1.0, 0.0, 0.0])
RISE = np.array([0.0, 1.0, 0.0])
PIVOT = np.array([0.0, 0.33, -0.05])  # what the whole of it turns about: under the raised half
BOW = (0.10, 0.17, 0.20, 0.21, 0.18, 0.14)  # how a bow is shared up the raised half
TRAIL = (0.10, 0.15, 0.17, 0.17, 0.16, 0.14, 0.11)  # and back along the other
GAZE = (0.22, 0.34)  # what the last two joints of the neck take of the disc's holding still; the disc's own joint has the rest
NOD = 48.0  # the most the disc's own joint bends, degrees
TWIST = 110.0  # the most a forearm turns in its elbow
FLEX, SIDE = (-40.0, 60.0), (-26.0, 26.0)  # how far a hand bends back and toward its palm, and aside
REACH = 0.90  # past this share of its length a limb is slow to straighten, and it never does wholly
CARRY = 0.6  # how far the knee of a leg that stands goes round with the trunk
KNEE = 0.045  # the least height of a knee
STRIDE = (0.94, 0.995)  # the same for a leg that walks, which comes nearer to straight: from this share of its length, and up to this
HIP = 0.030  # how far a hip gives in the soft flank after a claw it cannot quite reach, metres
SHORT = 0.012  # a claw further than this from where it was set on the ground is said
DOWN = 84.0  # a spike laid flat: degrees off the way out from the neck
PRESSED = 0.020  # how far its soft belly gives where it lies on the ground
SOFT = 0.012  # metres over which a thing comes to rest on the ground
BELLY = (0.244, 0.239, 0.250, 0.237, 0.225, 0.207, 0.199, 0.189)  # from the bend to the tail's cuff, joint by joint: its middle's height over its belly
EDGE = {  # what each rib of the fan holds of its edge: from what it opens about, so far down the trunk's line, to its left, toward its back
    'fanL1': ((0.60, 0.40, -0.05), (0.45, 0.57, -0.07), (0.21, 0.45, -0.14)), 'fanL0': ((0.60, 0.06, -0.06), (0.62, 0.26, -0.02)),
    'fanR0': ((0.585, -0.33, -0.08), (0.53, -0.07, -0.075)), 'fanR1': ((0.55, -0.45, -0.09), (0.40, -0.57, -0.12), (0.25, -0.52, -0.135))}
TUFT = 0.10  # a strand of the fringe
BOX = 0.5 * box_.SIZE * np.array([[x, y, z] for x in (-1.12, 1.12) for y in (-1.10, 1.10) for z in (-1.10, 1.10)])  # the box's corners, near enough


def unit(v):
    return v / max(float(np.linalg.norm(v)), 1e-9)


def square(v, axis):
    """`v` square to `axis`, one long."""
    return unit(v - axis * float(v @ axis))


def laid(d0, n0, d1, n1):
    """The turn that carries the way d0 onto d1, and n0 (square to it) onto n1 (square to d1)."""
    q = between(d0, d1)
    m = qrot(q, n0)
    return qmul(quat(d1, degrees(atan2(float(np.cross(m, n1) @ d1), float(m @ n1)))), q)


def held(v, low, high):
    return float(min(max(float(v), low), high))


def rests(under):
    """How far a thing `under` metres below where it may lie is lifted: nothing well above it, and all of it once it is under."""
    return 0.5 * (under + float(np.hypot(under, SOFT))) if under > -8.0 * SOFT else 0.0


def eased(d, whole, slow=REACH, most=0.985):
    """A distance to reach made slow to use up the limb's whole length."""
    near = slow * whole
    if d <= near:
        return d
    left = most * whole - near
    return near + left * (1.0 - exp(-(d - near) / left))


def reached(root, l1, l2, target, pole, stretch=(REACH, 0.985)):
    """A limb of two bones bent to reach: (its middle joint, its end, the way from its root to its end, the way its middle stands off)."""
    to = target - root
    d = float(np.linalg.norm(to))
    axis = to / max(d, 1e-9)
    d = max(eased(d, l1 + l2, *stretch), abs(l1 - l2) + 0.02)
    side = square(pole, axis)
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    return root + axis * a + side * np.sqrt(max(l1 * l1 - a * a, 0.0)), root + axis * d, axis, side


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.head = [np.asarray(h, float) for h in sk.head]
        self.arm = {s: self._arm_of(s) for s in ARMS}
        self.leg = {s: self._leg_of(s) for s in LEGS}
        self.cuff = rig_.at(rig_.CUFF)
        self.spike = [self._spike_of(k) for k in range(SPIKES)]
        self.cil = [self._cil_of(j) for j in range(CILS)]
        self.fan = [self._fan_of(j) for j in range(len(FANS))]

    # -- what is at rest ------------------------------------------------------------------------------------------------------------

    def _limb(self, a, b, c):
        d1, d2, axis = unit(b - a), unit(c - b), unit(c - a)
        side = square(b - a, axis)
        n = np.cross(axis, side)
        return {'l1': float(np.linalg.norm(b - a)), 'l2': float(np.linalg.norm(c - b)), 'd1': d1, 'd2': d2, 'side': side, 'n1': square(n, d1), 'n2': square(n, d2)}

    def _arm_of(self, s):
        a, b, c = rig_.arm(s)
        parent = self.sk.parent[self.at['arm' + s]]
        g = self._limb(a, b, c)
        palm = square(limbs.turned(s, (0.0, -1.0, 0.0)), g['d2'])
        thumb = square(np.cross(palm, g['d2']) * (1.0 if limbs.turned(s, (0.0, 0.0, 1.0)) @ np.cross(palm, g['d2']) > 0 else -1.0), g['d2'])
        root, tip, ball, end, hollow = limbs.digits(s)
        close = np.cross(end - ball, hollow - ball)
        g.update(parent=parent, root=a - self.head[parent], wrist=c, palm=palm, bend=np.cross(g['d2'], palm), aside=np.cross(g['d2'], thumb),
                 dig=np.cross(unit(tip - root), palm), close=unit(close), hand=1.0 if s[0] == 'R' else -1.0, points=[p - c for p in (root, tip, end)])
        return g

    def _leg_of(self, s):
        hip, knee, claw = rig_.leg(s)
        parent = self.sk.parent[self.at['leg' + s]]
        g = self._limb(hip, knee, claw)
        g.update(parent=parent, root=hip - self.head[parent], claw=claw)
        return g

    def _spike_of(self, k):
        root, mid, end = rig_.spike(k)
        _, t, back = made.rest().at(np.array([rig_.SPIKE_S]))
        w = rig_.around(k)
        out = np.array([np.cos(w), 0.0, 0.0]) + np.sin(w) * back[0]
        down = np.cross(out, t[0])
        lean = degrees(atan2(float(unit(mid - root) @ t[0]), float(unit(mid - root) @ out)))
        return {'down': down, 'round': t[0], 'lean': lean}

    def _cil_of(self, j):
        a = 2 * np.pi * (j + 0.5) / CILS
        root, out, ahead = rig_.rim(a)
        return {'fold': np.cross(out, ahead), 'round': ahead, 'tip': root + TUFT * out}

    def _fan_of(self, j):
        way = np.radians(FAN_WAY[j])
        _, t, _ = made.rest().at(np.array([rig_.FAN_AT]))
        d = np.cos(way) * t[0] + np.sin(way) * ACROSS
        lift = np.cross(d, RISE)
        at = self.head[self.at[FANS[j]]]
        return {'lift': unit(lift), 'way': FAN_WAY[j], 'edge': [rig_.at(rig_.FAN_AT + along, left, back) - at for along, left, back in EDGE[FANS[j]]]}

    # -- the trunk ------------------------------------------------------------------------------------------------------------------

    def trunk(self, ch):
        """The trunk's joints' own turns, the root's place, and where each of its bones then is: (rot, pos, {bone's index: (turn, place)})."""
        rot, pos, world = {}, {}, {}
        q = euler(*ch.v('root_rot'))
        rest = self.head[self.at['root']]
        rot['root'] = q
        pos['root'] = PIVOT + ch.v('root') + qrot(q, rest - PIVOT) - rest
        world[self.at['root']] = (q, rest + pos['root'])
        bow, trail = ch.v('bow'), ch.v('trail')
        sunk = rests(BELLY[0] - PRESSED - float(world[self.at['root']][1][1]))
        pos['root'] = pos['root'] + RISE * sunk
        world[self.at['root']] = (q, rest + pos['root'])
        level = held(ch.v('level', (0.45,)).ravel()[0], 0.0, 1.0)
        want = qmul(q, euler(*ch.v('look')))
        for names, shares, whole in ((UP, BOW, bow), (HIND, TRAIL, trail)):
            parent = self.at['root']
            for i, name in enumerate(names):
                own = euler(*(whole * shares[i] + ch.v(name)))
                if names is UP and i >= len(UP) - 2 and level > 0.0:
                    own = qmul(own, self._still(qmul(world[parent][0], own), want, level * GAZE[i - len(UP) + 2]))
                self._put(rot, world, name, parent, own)
                parent = self.at[name]
        self._grounded(rot, world)
        neck = self.at[UP[-1]]
        own = self._still(world[neck][0], want, level, NOD)
        self._put(rot, world, 'disc', neck, qmul(own, euler(*ch.v('disc'))))
        return rot, pos, world

    def _grounded(self, rot, world):
        """The half along the ground held up by it: each joint that would be under it is lifted, and the bones go from joint to joint as they
        then stand."""
        i = [self.at[n] for n in HIND]
        ends = [self.head[k] for k in i[1:]] + [self.cuff]
        place = [world[k][1] for k in i] + [world[i[-1]][1] + qrot(world[i[-1]][0], self.cuff - self.head[i[-1]])]
        lift = [rests(BELLY[k] - PRESSED - float(p[1])) for k, p in enumerate(place)]
        if max(lift[1:]) < 1e-4:
            return
        before, at = world[self.at['root']][0], place[0]
        for k, n in enumerate(HIND):
            along = place[k + 1] - place[k]
            to = place[k + 1] + RISE * lift[k + 1] - at
            q = qnorm(qmul(between(unit(along), unit(to)), world[i[k]][0]))
            rot[n] = qmul(qinv(before), q)
            world[i[k]] = (q, at)
            before, at = q, at + qrot(q, ends[k] - self.head[i[k]])

    @staticmethod
    def _still(q, want, share, most=180.0):
        """What must be added, in its own frame, to a bone turned `q` for it to be held `share` of the way to `want`."""
        off = slerp(IDENT, qmul(qinv(q), want), share)
        angle = 2.0 * degrees(np.arccos(min(1.0, abs(float(off[3])))))
        return off if angle <= most else slerp(IDENT, off, most / angle)

    def _put(self, rot, world, name, parent, own):
        i = self.at[name]
        pq, pp = world[parent]
        rot[name] = own
        world[i] = (qnorm(qmul(pq, own)), pp + qrot(pq, self.head[i] - self.head[parent]))

    def carried(self, world, bone, p):
        """A point of the rest pose where the trunk's bone carries it."""
        q, at = world[bone]
        return at + qrot(q, np.asarray(p, float) - self.head[bone])

    def uncarried(self, world, bone, p):
        q, at = world[bone]
        return self.head[bone] + qrot(qinv(q), np.asarray(p, float) - at)

    # -- the limbs ------------------------------------------------------------------------------------------------------------------

    def fore(self, s, ch, world, wrist=None):
        """An arm reached: (its upper joint's turn, its fore joint's with no turn of its own, the way that runs, where its wrist is)."""
        g = self.arm[s]
        up = g['parent']
        root = world[up][1] + qrot(world[up][0], g['root'])
        want = self.carried(world, up, ch.v('wrist' + s, g['wrist'])) if wrist is None else wrist
        pole = qrot(world[up][0], g['side'] + ch.v('elbow' + s))
        mid, end, axis, side = reached(root, g['l1'], g['l2'], want, pole)
        n = np.cross(axis, side)
        d1, d2 = unit(mid - root), unit(end - mid)
        return laid(g['d1'], g['n1'], d1, square(n, d1)), laid(g['d2'], g['n2'], d2, square(n, d2)), d2, end

    def facing(self, s, fore, way, palm):
        """The turn of a forearm (degrees, + the same way for both sides) that has its palm face `palm`, the forearm lying along `way`."""
        g = self.arm[s]
        p0, p1 = qrot(fore, g['palm']), square(np.asarray(palm, float), way)
        return g['hand'] * degrees(atan2(float(np.cross(p0, p1) @ way), float(p0 @ p1)))

    def _hold(self, ch, world):
        """The box where it is held: its bone's own turn and offset, and its middle and turn (without its spin) in the model."""
        up = self.sk.parent[self.at['box']]
        q, by = euler(*ch.v('box_rot')), ch.v('box')
        lost = held(ch.v('lost', (0.0,)).ravel()[0], 0.0, 1.0)
        if lost > 0.0:
            q = slerp(q, qmul(qinv(world[up][0]), euler(*ch.v('fell_rot'))), lost)
            by = by + (self.uncarried(world, up, ch.v('fell', box_.AT)) - box_.AT - by) * lost
        at = self.carried(world, up, box_.AT + by)
        spin = quat(ACROSS, float(ch.v('box_spin', (0.0,)).ravel()[0]))
        turn = qmul(world[up][0], q)
        up_by = RISE * rests(-min(float((at + qrot(qmul(turn, spin), c))[1]) for c in BOX))
        return qmul(q, spin), by + qrot(qinv(world[up][0]), up_by), at + up_by, turn

    def arms(self, ch, world, rot, pos):
        spun, moved, at, q = self._hold(ch, world)
        rot['box'], pos['box'] = spun, moved
        grip = held(ch.v('grip', (1.0,)).ravel()[0], 0.0, 1.0)
        for s, g in self.arm.items():
            wrist, share = None, grip if s[1:] else 0.0
            if share > 0.0:
                own = self.carried(world, g['parent'], ch.v('wrist' + s, g['wrist']))
                wrist = own + (at + qrot(q, g['wrist'] - box_.AT) - own) * share
            for _ in range(3):  # (and again from where the ground holds it up)
                turns, end, low = self._arm(s, ch, world, wrist, q, share)
                wrist = end + RISE * rests(-low)
            rot.update(turns)

    def _arm(self, s, ch, world, wrist, held_by, share):
        """An arm laid to its wrist, and its hand's joints; `share` how far the hand keeps to the side of the box it holds, turned `held_by`:
        ({joint: turn}, where its wrist is, the lowest its hand reaches)."""
        g = self.arm[s]
        up = g['parent']
        v = lambda name: float(ch.v(name + s, (0.0,)).ravel()[0])  # noqa: E731
        upper, fore, way, end = self.fore(s, ch, world, wrist)
        turn = held(v('turn'), -TWIST, TWIST)
        if share > 0.0:
            turn += (self.facing(s, fore, way, qrot(held_by, ACROSS * g['hand'])) - turn) * share
        fore = qmul(quat(way, g['hand'] * held(turn, -TWIST, TWIST)), fore)
        flex, side = v('flex'), v('side')
        if share > 0.0:
            to_flex, to_side = self._kept(g, qmul(qinv(fore), held_by))
            flex, side = flex + to_flex * share, side + to_side * share
        hand = qmul(quat(g['aside'], held(side, *SIDE)), quat(g['bend'], held(flex, *FLEX)))
        turns = {'arm' + s: qmul(qinv(world[up][0]), upper), 'fore' + s: qmul(qinv(upper), fore), 'hand' + s: hand,
                 'dig' + s: quat(g['dig'], v('dig')), 'thumb' + s: quat(g['close'], v('thumb'))}
        q = qmul(fore, hand)
        low = min(float(end[1]) - 0.03, *(float((end + qrot(q, p))[1]) - 0.012 for p in g['points']))
        return turns, end, low

    @staticmethod
    def _kept(g, off):
        """How far a hand must bend toward its palm, and toward its thumb, to stand `off` from its forearm (its own twist left out)."""
        way = qrot(off, g['d2'])
        toward, aside = np.cross(g['bend'], g['d2']), np.cross(g['aside'], g['d2'])
        return degrees(atan2(float(way @ toward), float(way @ g['d2']))), degrees(atan2(float(way @ aside), float(way @ g['d2'])))

    def legs(self, ch, world, rot, pos, said):
        for s, g in self.leg.items():
            up = g['parent']
            root = world[up][1] + qrot(world[up][0], g['root'])
            ride = held(ch.v('ride' + s, (0.0,)).ravel()[0], 0.0, 1.0)
            want = np.array(ch.v('foot' + s, g['claw']), float)
            if ride > 0.0:
                want = want + (self.carried(world, up, want) - want) * ride
                want[1] = max(want[1], 0.0)
            carry = CARRY + (1.0 - CARRY) * ride
            pole = g['side'] * (1.0 - carry) + qrot(world[up][0], g['side']) * carry + qrot(world[up][0], ch.v('knee' + s)) * ride + ch.v('knee' + s) * (1.0 - ride)
            off = want - root
            far = float(np.linalg.norm(off))
            give = min(HIP, far - eased(far, g['l1'] + g['l2'], *STRIDE)) * off / max(far, 1e-9)
            root = root + give
            pos['leg' + s] = qrot(qinv(world[up][0]), give)
            mid, end, axis, side = reached(root, g['l1'], g['l2'], want, pole, STRIDE)
            if mid[1] < KNEE:
                side = self._propped(root, axis, mid, side)
                mid, end, axis, side = reached(root, g['l1'], g['l2'], want, side, STRIDE)
            short = float(np.linalg.norm(end - want))
            if short > SHORT and ride < 0.3:
                said.append(f'foot{s} is {short:.4f} m out of reach')
            n = np.cross(axis, side)
            d1, d2 = unit(mid - root), unit(end - mid)
            upper, shin = laid(g['d1'], g['n1'], d1, square(n, d1)), laid(g['d2'], g['n2'], d2, square(n, d2))
            rot['leg' + s] = qmul(qinv(world[up][0]), upper)
            rot['shin' + s] = qmul(qinv(upper), shin)

    @staticmethod
    def _propped(root, axis, mid, side):
        """The way a knee stands off its leg's line turned up about it, just so far that the knee is off the ground."""
        on = root + axis * float((mid - root) @ axis)
        off = float(np.linalg.norm(mid - on))
        up = RISE - axis * axis[1]
        steep = float(np.linalg.norm(up))
        if off < 1e-4 or steep < 1e-3:
            return side
        up = up / steep
        rise = float(np.clip((KNEE - on[1]) / (off * steep), -1.0, 1.0))
        level = side - up * float(side @ up)
        return up * rise + unit(level) * np.sqrt(max(0.0, 1.0 - rise * rise))

    # -- what stands on it ----------------------------------------------------------------------------------------------------------

    def ring(self, ch, world, rot):
        flat = float(ch.v('flat', (0.0,)).ravel()[0])
        for k, g in enumerate(self.spike):
            down, round_ = ch.v(f'spk{k}', (0.0, 0.0))[:2]
            lie = flat * (DOWN - g['lean'])
            rot[f'spk{k}'] = qmul(quat(g['round'], round_), quat(g['down'], lie + down))
            tip = ch.v(f'spt{k}', (0.0, 0.0))[:2]
            rot[f'spt{k}'] = qmul(quat(g['round'], tip[1]), quat(g['down'], tip[0] - 16.0 * max(flat, 0.0)))
        for j, g in enumerate(self.cil):
            fold, sweep = ch.v(f'cil{j}', (0.0, 0.0))[:2]
            fold = fold + min(75.0, degrees(rests(-self._height(world, 'disc', g['tip'])) / TUFT))
            rot[f'cil{j}'] = qmul(quat(g['round'], sweep), quat(g['fold'], fold))
        open_, flap = float(ch.v('fan_open', (0.0,)).ravel()[0]), float(ch.v('fan_flap', (0.0,)).ravel()[0])
        for j, g in enumerate(self.fan):
            lift, spread = ch.v(FANS[j], (0.0, 0.0))[:2]
            way = g['way'] * (0.55 * open_ if open_ > 0.0 else 0.62 * open_)
            own = qmul(quat(RISE, -(way + spread)), quat(g['lift'], flap + lift))
            rot[FANS[j]] = self._laid_up(world, FANS[j], own, g['edge'])

    def _height(self, world, bone, p):
        return float(self.carried(world, self.at[bone], p)[1])

    def _laid_up(self, world, name, own, edge):
        """A rib of the fan turned `own`, and turned up off the ground where its edge would be under it."""
        parent = self.sk.parent[self.at[name]]
        q, at = world[parent]
        root = float((at + qrot(q, self.head[self.at[name]] - self.head[parent]))[1])
        turn = qmul(q, own)
        for _ in range(9):
            low = min((qrot(turn, p) for p in edge), key=lambda p: p[1])
            lift = rests(0.008 - root - float(low[1]))
            if lift < 1e-4:
                break
            turn = qmul(between(unit(low), unit(low + RISE * lift)), turn)
        return qmul(qinv(q), turn)

    def solve(self, ch):
        """(each bone's turn, each moved bone's place, what its claws could not reach)."""
        said = []
        rot, pos, world = self.trunk(ch)
        self.arms(ch, world, rot, pos)
        self.legs(ch, world, rot, pos, said)
        self.ring(ch, world, rot)
        return rot, pos, said

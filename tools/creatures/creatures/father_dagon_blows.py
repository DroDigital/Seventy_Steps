"""
Father Dagon's blows of the arms (their numbers data/bossMovesDream.ts; his table docs/CREATURE_REVIEWS.md §11, decided 2026-12-06): each
on its move's frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py). The game's spheres
are a person's height off the ground and far out from him (a blow's reach is grown with his height), so each is struck low, over the
flood, the great trunk brought down to it. The arms ("it flung its gigantic scaly arms" about the monolith, "Dagon"): gathered at his
right, both flung round him, the right from behind his right to before him, the left on from there out behind his left. The monolith's
blow: both arms raised and brought down together, the trunk after them. The wake: down onto his left hand, and the right arm's webbed
hand swept flat through the flood from his right to his left, far out; what wounds is the water it drives. After each he is left
bowed over his hands (the stoop: `bowed`), and gets up.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, held, point, polar, reachable
from keykit import Clip

import father_dagon_hands as hands
import biped
from father_dagon_clips import FEET, GAME, U, Feet, bowed, forth, legs, level
from father_dagon_fall import LEFT, arms

RIGHT = ('handR', 'wristR', 'curlR', 'thumbR', 'elbowR')  # his right hand's channels: keyed a few frames after his left's where he comes down on both


def ending(c, sk, mod, b, f, after, low=0.0, feet=None):
    """A blow's end: bowed over his hands by `after` (the left set down first, the right after it), held, breathing, and up again into
    his carriage by the clip's last frame, the head last. `feet`: his feet where he stepped (father_dagon_clips.Feet), else as they stand."""
    down = bowed(sk, mod, b, low)
    left = {k: v for k, v in down.items() if k not in RIGHT}
    right = {k: v for k, v in down.items() if k in RIGHT}
    c.key(after, ease='smooth', **dict(left, chest=np.asarray(down['chest'], float) + [0.0, -4.0, 3.0], head=np.asarray(down['head'], float) + [0.0, 6.0, 4.0]))
    c.key(after + 4, ease='smooth', **right)
    c.key(f - 18, ease='smooth', **dict(down, hips=np.asarray(down['hips'], float) + [0.0, 0.012 * U, 0.0], chest=np.asarray(down['chest'], float) + [-3.0, 3.0, -2.0]))
    up = forth(sk, mod, b)
    c.key(f - 8, ease='in', **dict(up, chest=np.asarray(up['chest'], float) + [0.0, 3.0, 0.0], head=np.asarray(up['head'], float) + [6.0, -4.0, 0.0]))  # up: the hands out from between his knees and before them
    rest = held(b)
    if feet is None:
        c.key(f, ease='out', **rest, **legs(b))
        for a in FEET:
            c.plant(a, 0, f)
    else:
        c.key(f, ease='out', **rest, kneeL=b['kneeL'], kneeR=b['kneeR'])
        feet.planted()
    return c.layer(reachable(mod, sk))


def turned(v, yaw):
    """A direction turned `yaw` degrees to his left about the upright."""
    a = np.radians(yaw)
    return (v[0] * np.cos(a) + v[2] * np.sin(a), v[1], -v[0] * np.sin(a) + v[2] * np.cos(a))


CARRIED = [0.0, 0.0, 0.0]  # what his carriage in hand takes from a crouch's bend (the hips', the spine's, the chest's), given back: set as each blow is made (`_carried`)


def _carried(mod):
    """A blow's crouches are his first phase's, whichever phase carries him (father_dagon_clips.level)."""
    zero = dict(hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0))
    CARRIED[:] = [float(level(mod, zero)[name][0]) for name in ('hips_rot', 'spine', 'chest')]


def crouch(rest, turn, pitch=1.0, drop=0.2, ahead=0.04, side=0.0, lean=1.0):
    """The trunk brought down and turned `turn` degrees to his left, leaned over the side it turns to (the face kept to what is before
    him)."""
    return dict(rest, hips=(side * U, -drop * U, ahead * U), hips_rot=(22 * pitch + CARRIED[0], turn * 0.36, -turn * 0.05 * lean), spine=(10 * pitch + CARRIED[1], turn * 0.3, -turn * 0.06 * lean),
                chest=(14 * pitch + CARRIED[2], turn * 0.34, -turn * 0.08 * lean), neck=(0, -turn * 0.22, 0), head=(-8, -turn * 0.22, turn * 0.06), jaw=(10, 0, 0), curlL=(4,), curlR=(4,),
                thumbL=(2,), thumbR=(2,), elbowL=turned((0.8, 0.5, -0.3), turn * 0.6), elbowR=turned((-0.8, 0.5, -0.3), turn * 0.6), wristL=(0, 0, 0), wristR=(0, 0, 0))  # (the elbows carried round with the shoulders)


def dagon_arms(sk, mod):
    m = GAME['moves']['dagon_arms']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    mid = (h0 + h1) // 2
    b = mod.base(sk, hang=False)
    c = Clip('dagon_arms', f, base=b)
    _carried(mod)
    feet = Feet(c, b)
    rest = dict(held(b))
    c.key(0, **rest)
    out, high = hit['reach'] - 2.35, hit['height'] + 0.1  # the webs' path: within the sphere, its near side (his arms are short for his bulk)

    wrists = {}

    def both(keys, right, left, lean=1.2):
        keys = dict(keys, **wrists)  # (each wrist turned on from where the frame before left it)
        keys = hands.faced(mod, sk, keys, 'R', **hands.raking(right[0]), anchor='webR', target=polar(right[0], right[1], right[2]), lean=lean, within=0.2)  # (each palm to where it goes: they rake the flood)
        keys = hands.faced(mod, sk, keys, 'L', **hands.raking(left[0]), anchor='webL', target=polar(left[0], left[1], left[2]))
        wrists.update(wristL=keys['wristL'], wristR=keys['wristR'])
        return keys
    feet.step('R', 6, 19, to=(-0.12 * U, -0.08 * U), lift=0.06 * U, yaw=24)  # his right foot set out wide and back: he turns his whole bulk to gather the blow
    c.key(9, ease='in', **forth(sk, mod, b))  # (the hands before his knees first)
    c.key(17, ease='smooth', **both(crouch(rest, -25, 0.6, 0.1, 0.0, -0.05), (64, out - 1.0, 5.6), (0, out - 2.6, 3.6), 0.0))  # (round wide of his knee)
    c.key(h0 - 14, ease='out', **both(crouch(rest, -56, 0.8, 0.16, -0.03, -0.13), (104, out - 0.9, 5.0), (40, out - 1.3, 3.0), 0.0))  # gathered at his right, both arms, his weight over the right foot
    c.key(h0 - 6, ease='smooth', **both(crouch(rest, -66, 1.0, 0.26, -0.08, -0.22, 2.0), (114, out - 0.4, 3.4), (38, out - 1.0, 2.8), 0.0))  # and wound a little further before it goes
    for fr in range(h0, h1 + 1):
        go = (fr - h0) / (h1 - h0)
        sphere = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * go  # (each hand goes round at the sphere's own pace)
        r = sphere if sphere > 10.0 else 10.0 + 0.35 * (sphere - 10.0)  # the right: from behind his right to before him, and carried on after the left a little way
        le = 30 - 60 * min(1.0, (fr - h0) / (mid - h0)) if fr <= mid else sphere  # the left: on from there
        for deeper in (0.0, 0.03, 0.06, 0.09):  # (as low as brings a hand within the sphere: his second phase is carried reared, and bends further for it)
            pose = crouch(rest, -68 + 134 * go, 1.1 + 4 * deeper, 0.26 + deeper, 0.03, -0.1 + 0.2 * go)  # his weight thrown across from the right foot to the left as they go round
            pose.update(elbowL=turned((0.9, 0.05, -0.3), (-68 + 134 * go) * 0.6), elbowR=turned((-0.9, 0.05, -0.3), (-68 + 134 * go) * 0.6))  # (the elbows low as they rake: an upper arm lifted would lie against the fin at the side of his head)
            keys = both(pose, (r, out, high), (le, out, high + 0.5 * max(0.0, 1.0 - 1.6 * go)), 0.7 * max(0.0, 1.0 - 3 * go))  # (leaned after the right hand as it leaves: the sphere begins behind him)
            if min(np.linalg.norm(point(mod, sk, keys, a) - centre(hit, fr)) for a in mod.STRIKES['dagon_arms']) < hit['radius'] - 0.08:
                break
        c.key(fr, ease='linear', **keys)
    c.key(h1 + 6, ease='out', **both(crouch(rest, 74, 1.0, 0.24, 0.03, 0.1), (-36, out - 0.8, 1.4), (hit['arc'][1] + 12, out - 0.5, 3.9), 0.0))  # carried on round, over his left foot
    c.key(h1 + 13, ease='smooth', **both(crouch(rest, 22, 1.0, 0.2, 0.05, 0.04), (-10, out - 1.6, 1.6), (-44, out - 0.6, 3.4), 0.0))  # and both brought back before him
    feet.step('R', h1 + 14, h1 + 27, lift=0.05 * U)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return ending(c, sk, mod, b, f, h1 + 20, feet=feet)  # (bowed by then: his breath over his hands and his rising want the frames left)


def dagon_monolith(sk, mod):
    m = GAME['moves']['dagon_monolith']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_monolith', f, base=b)
    feet = Feet(c, b)
    rest = dict(held(b))
    c.key(0, **rest)
    c.key(9, ease='in', **forth(sk, mod, b))  # (the clawed hands brought up before his knees first, clear of the shins)
    up = dict(rest, hips=(-0.03 * U, 0.03 * U, -0.05 * U), hips_rot=(-11, -5, -2), spine=(-7, -3, 0), chest=(-12, -4, -2), neck=(-2, 3, 0), head=(-6, 4, 0), jaw=(14, 0, 0),
              curlL=(8,), curlR=(8,), wristL=(-16, 0, 0), wristR=(-22, 0, 0), elbowL=(0.8, -0.4, -0.4), elbowR=(-0.8, -0.3, -0.5))
    c.key(h0 - 14, ease='smooth', **arms(sk, mod, up, (0.66, 1.66, 0.06), (-0.62, 1.8, -0.02)))  # reared back on his right foot, both arms raised, the right the higher, the claws hooked
    top = dict(up, hips=(-0.035 * U, 0.036 * U, -0.06 * U), chest=(-15, -5, -2), head=(-9, 5, 0), jaw=(20, 0, 0))
    top = arms(sk, mod, top, (0.62, 1.84, 0.0), (-0.6, 1.9, -0.08))
    limbs = RIGHT + LEFT
    c.key(h0 - 8, ease='smooth', **{k: v for k, v in top.items() if k not in limbs})  # to their height, and held a breath
    c.key(h0 - 11, ease='smooth', **{k: v for k, v in top.items() if k in limbs})  # (the arms there first and falling a little before the trunk does: fallen with it in eight frames, their last frame alone was a quarter of the way down)
    feet.step('L', h0 - 22, h0 - 2, to=(0.04 * U, 0.26 * U), lift=0.1 * U, stamp=True)  # and he steps into it: the left foot comes down as the arms do
    down = level(mod, dict(rest, hips=(0.02 * U, -0.27 * U, 0.2 * U), hips_rot=(44, 3, 0), spine=(18, 2, 0), chest=(20, 3, 0), neck=(2, -2, 0), head=(-2, -3, 0), jaw=(6, 0, 0),
                           curlL=(0,), curlR=(0,), wristL=(-40, 0, 0), wristR=(-40, 0, 0), elbowL=(0.9, 0.4, -0.2), elbowR=(-0.9, 0.4, -0.2)))
    z = (hit['reach'] - 1.7) / U
    down = hands.faced(mod, sk, down, 'L', **hands.down('L', 0.2), anchor='palmL', target=[0.56 * U, 0.04 * U, (z + 0.04) * U], lean=0.8, within=0.2)  # (wide: the clawed hands are long; flat on the flood, the claws ahead)
    down = hands.faced(mod, sk, down, 'R', **hands.down('R', 0.2), anchor='palmR', target=[-0.5 * U, 0.04 * U, (z - 0.03) * U])
    c.key(h0, ease='in', **down)  # brought down together, his whole weight after them
    sunk = dict(down, hips=np.asarray(down['hips']) + [0.0, -0.03 * U, 0.01 * U], chest=np.asarray(down['chest']) + [4.0, 0.0, 0.0], neck=(10, 0, 0), head=(12, 2, 0), elbowL=(0.9, 0.6, 0.0), elbowR=(-0.9, 0.6, 0.0))
    c.key(h1, ease='out', **sunk)  # the elbows giving under it, the head bowing after them
    c.key(h1 + 8, ease='smooth', **dict(sunk, hips=np.asarray(down['hips']) + [0.0, 0.0, 0.0], chest=np.asarray(down['chest']) + [-1.0, -6.0, 2.0], head=(6, -6, 0)))  # and thrown up a little by the blow's own force
    feet.step('L', f - 24, f - 6, lift=0.05 * U)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 12)
    return ending(c, sk, mod, b, f, h1 + 18, feet=feet)


def dagon_wake(sk, mod):
    m = GAME['moves']['dagon_wake']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('dagon_wake', f, base=b)
    feet = Feet(c, b)
    rest = dict(held(b))
    c.key(0, **rest)
    out = hit['reach'] - hit['radius'] + 0.45  # the web's path: within the sphere's near side, over the flood

    def low(turn, ahead, side=0.0, drop=0.3, pitch=1.0):
        return dict(rest, hips=(side * U, -drop * U, ahead * U), hips_rot=(40 * pitch, turn * 0.3, -turn * 0.06), spine=(16 * pitch, turn * 0.3, -turn * 0.06),
                    chest=(16 * pitch, turn * 0.4, -turn * 0.08), neck=(-14, -turn * 0.1, 0), head=(-30, -turn * 0.1, 0), jaw=(8, 0, 0), curlL=(4,), curlR=(0,), thumbR=(0,),
                    wristL=(-56, 0, 0), wristR=(0, 0, 0), elbowL=turned((1.0, 0.25, -0.1), turn), elbowR=turned((-0.9, 0.2, -0.4), turn))  # (the right elbow kept out from the trunk as it turns)

    wrists = {}

    def swept(keys, bearing, reach, height, left=None, lean=0.0):
        keys = dict(keys, **wrists)  # (the wrist turned on from where the frame before left it)
        keys = hands.faced(mod, sk, keys, 'R', **hands.raking(bearing, 0.45), anchor='webR', target=polar(bearing, reach, height), lean=lean, within=0.05)  # (the web a paddle: its palm to where it goes)
        wrists.update(wristR=keys['wristR'])
        if left is None:
            return keys
        turn, off, face = left  # the left arm is the blow's counterweight: its palm set from its own shoulder (his own lengths, turned with his trunk), and faced
        at = biped.shoulder(mod, sk, keys, 'L') + np.asarray(turned(off, turn), float) * U
        return hands.faced(mod, sk, keys, 'L', **face, anchor='palmL', target=at)
    feet.step('L', 4, 18, to=(0.03 * U, 0.42 * U), lift=0.09 * U, yaw=10)  # a long step out to his left: he goes down over that knee
    feet.step('R', 20, 31, to=(-0.03 * U, 0.26 * U), lift=0.025 * U)  # and the right foot dragged up after it through the flood, as his length goes forward
    back = dict(low(-40, 0.06, -0.12, 0.12, 0.5), elbowR=(-0.8, -0.1, -0.6), wristR=(-20, 0, 0))
    c.key(h0 - 19, ease='smooth', **swept(back, 96, out - 5.0, 4.4, (-40, (0.3, -0.42, 0.3), hands.hung('L'))))  # the right arm drawn far back, wide, as the foot goes out; the left let swing forward against it
    going = dict(low(-46, 0.26, -0.17, 0.25, 0.9), elbowR=(-0.9, 0.3, -0.3))
    c.key(h0 - 8, ease='smooth', **swept(going, 70, out - 2.6, 1.9, (-46, (0.24, -0.32, 0.42), hands.reaching('L'))))  # going down, the left hand thrown out ahead
    lag = 8.0  # degrees the hand ends behind the water it drives (still within the sphere): its arm does not cross under his own head
    ahead, behind = np.array([0.26, -0.3, 0.4]), np.array([0.5, -0.1, -0.32])  # the left palm from its shoulder: before him as the blow is gathered, wide and behind him as it ends
    for fr in range(h0, h1 + 1):
        go = (fr - h0) / (h1 - h0)
        lunge = 0.43 - 0.05 * (2 * go - 1) ** 2  # his whole length thrown after the hand, from his right across to his left
        bearing = hit['arc'][0] + (hit['arc'][1] + lag - hit['arc'][0]) * go
        turn = -34 + 92 * go
        ease = go * go * (3 - 2 * go)
        c.key(fr, ease='linear', **swept(low(turn, lunge, -0.24 + 0.46 * go, 0.34), bearing, out + 0.5 * go, 1.2, (turn, ahead + (behind - ahead) * ease, hands.flung('L', turn)), lean=0.65))  # swept flat over the flood, the trunk turned after it; the left arm thrown back and wide against it as it goes (he bears on no hand: his length is over his left knee)
    c.key(h1 + 7, ease='out', **swept(dict(low(60, 0.26, 0.2), neck=(-14, 0, 0), head=(-32, 0, 0), elbowR=turned((-0.8, -0.6, 0.0), 56)), hit['arc'][1] + lag, out - 1.2, 0.5, (60, (0.46, -0.22, -0.3), hands.flung('L', 60))))  # carried on through the flood (the arm kept low: under his head, clear of the fin at its cheek)
    c.key(h1 + 15, ease='smooth', **swept(dict(low(16, 0.2, 0.08, 0.28), neck=(-12, 0, 0), head=(-30, 0, 0), elbowR=turned((-0.8, -0.6, 0.0), 16)), 12, out - 3.4, 1.0, (16, (0.46, -0.38, 0.1), hands.down('L', 0.3))))  # and drawn back before him through the water, the way it went; the left hand coming down to catch him
    feet.step('R', h1 + 5, h1 + 17, lift=0.04 * U)
    feet.step('L', f - 22, f - 6, lift=0.05 * U)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return ending(c, sk, mod, b, f, h1 + 22, feet=feet)


def blows():
    return (dagon_arms, dagon_monolith, dagon_wake)

"""
Keziah Mason's blows of the hand (their numbers data/bossMovesFirst.ts; her table docs/CREATURE_REVIEWS.md §5): each on its move's
frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py). All four are the tale's ("The
Dreams in the Witch House"). The knife: "a gleaming, grotesque-hafted knife in her right hand", drawn back low at her right and cut
across before her. The rite: she "raised the huge, grotesque knife ... as high as her right hand could reach", held it there, and
brought it down. The throttle: "those murderous claws had locked themselves tightly around his own throat ... Her strength was
altogether superhuman": she lurches in and up, and both claws close at a throat above her. The yank: she "seized Gilman by the
shoulders, yanking him out of bed and into empty space": both hands take the shoulders and fling them round to her left.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, polar, reachable
from keykit import Clip

from keziah_mason_clips import GAME


def carried(b):
    return dict(held(b))


def within(hit, fr, pull):
    """The hit sphere's centre on frame `fr`, drawn `pull` of the way back toward her middle at its height (an arm never locked)."""
    at = centre(hit, fr)
    return at + (np.array([0.0, hit['height'], 0.0]) - at) * pull


def cut(mod, sk, keys, target, toward, lean=0.0, within_=0.0):
    """`keys` with the knife's point on `target`, the blade turned toward `toward`."""
    return place(mod, sk, keys, 'R', 'knife', target, toward=toward, bone='knife', lean=lean, within=within_)


OUT = np.array([-0.14, 0.0, 0.06])  # the knife hand carried out from her hip, which the Tripo body's skirts fill


def keziah_knife(sk, mod):
    m = GAME['moves']['keziah_knife']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_knife', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    drawn = dict(rest, hips=(0.0, -0.03, -0.02), hips_rot=(0, -12, 0), spine=(0, -10, 0), chest=(-2, -20, 4), neck=(0, 8, 0), head=(-6, 16, -2),
                 elbowR=(-0.8, 0.2, -0.4), handL=b['handL'] + [0.04, 0.06, 0.06])
    start = polar(100, 0.52, 0.92)  # (within the arm's reach of the bent Tripo body's lower, forward shoulder: at 110, 0.62, 0.98 the elbow flipped)
    back = cut(mod, sk, drawn, start, polar(95, 1.0, 1.0) - [0.0, 0.9, 0.0])  # (the point out at her right: aimed behind, it lay along her arm)
    back['handR'] = np.asarray(back['handR'], float) + OUT  # (the hand carried out from her hip, which the Tripo body's skirts fill)
    c.key(8, ease='smooth', **dict(rest, hips_rot=(0, -5, 0), chest=(-1, -8, 2), handR=np.asarray(b['handR'], float) + [-0.16, 0.12, 0.0]))  # (swung wide)
    c.key(h0 - 12, ease='smooth', **back)  # drawn back low at her right, the point behind

    def body(go):
        turn = -12 + 70 * go  # round after the knife, to her left
        return dict(rest, hips=(0.0, -0.05, 0.03 * go), hips_rot=(4 * go, turn * 0.35, 0), spine=(3 * go, turn * 0.3, 0), chest=(-2 + 8 * go, turn * 0.4, 4 - 6 * go),
                    neck=(0, 8 - 12 * go, 0), head=(-6, 16 - 24 * go, -2), elbowR=(-0.8 + 0.6 * go, 0.2 - 0.6 * go, -0.4 + 0.6 * go),
                    handL=b['handL'] + [0.04 + 0.04 * go, 0.06, 0.06 - 0.12 * go])
    prev = None
    lead = 7
    for fr in range(h0 - lead, h1 + 1):
        go = ease((fr - h0 + lead) / (h1 - h0 + lead))
        if fr < h0:
            target = start + (within(hit, h0, 0.3) - start) * ease((fr - h0 + lead + 1) / (lead + 1))
        else:
            target = within(hit, fr, 0.3)
        prev = place(mod, sk, body(go), 'R', 'knife', target, lean=0.25, within=0.3)
        if fr < h0:  # (the hand kept out from her skirts, let in as the cut comes round)
            prev['handR'] = np.asarray(prev['handR'], float) + OUT * (1 - ease((fr - h0 + lead + 1) / (lead + 1)))
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, curlR=(72,), handL=b['handL'] + [0.08, 0.06, -0.04]))  # carried on round, held a moment
    c.key(f - 18, ease='smooth', **dict(rest, hips_rot=(0, 8, 0), chest=(2, 10, 0), handR=b['handR'] + [0.06, 0.06, 0.12]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def keziah_rite(sk, mod):
    m = GAME['moves']['keziah_rite']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_rite', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    high = dict(rest, hips=(0.0, 0.02, -0.04), hips_rot=(-4, 0, 0), spine=(-6, 0, 0), chest=(-14, -4, 0), neck=(-2, 0, 0), head=(-12, 4, 0), jaw=(6, 0, 0),
                elbowR=(-0.8, 0.0, -0.6), wristR=(-20.0, 0.0, 0.0), handL=b['handL'] + [0.02, 0.18, 0.14])
    top = place(mod, sk, high, 'R', 'palmR', [-0.36, 1.5, 0.18])  # as high as her right hand can reach, the point up (out at her right: the Tripo
    # body's head stands forward over her shoulders, its hair hung to them, and an arm raised straight up passed through it)
    c.key(16, ease='smooth', **place(mod, sk, dict(high, chest=(-6, -2, 0), head=(-6, 2, 0), wristR=(30.0, -70.0, 0.0)), 'R', 'palmR', [-0.34, 1.2, 0.34]))  # (up out before her side, the point up)
    c.key(26, ease='out', **top)
    c.key(h0 - 7, ease='smooth', **dict(top, head=(-14, 4, 0), jaw=(10, 0, 0)))  # held there, her face lifted to it
    from biped_blow import point
    tip = point(mod, sk, top, 'knife')
    prev = top
    for fr in range(h0 - 6, h1 + 1):  # and down: the trunk bowing after it, the point turned down as it comes
        go = ease((fr - h0 + 6) / (h1 - h0 + 6))
        keys = dict(rest, hips=(0.0, 0.02 - 0.08 * go, -0.04 + 0.12 * go), hips_rot=(-4 + 14 * go, 0, 0), spine=(-6 + 14 * go, 0, 0), chest=(-14 + 24 * go, -4 + 4 * go, 0),
                    neck=(-2, 0, 0), head=(-12 + 10 * go, 4 - 4 * go, 0), jaw=(10, 0, 0), elbowR=(-0.8, -0.3 * go, -0.6 + 0.4 * go), handL=b['handL'] + [0.02, 0.18 - 0.1 * go, 0.14],
                    handR=prev['handR'], wristR=np.asarray(top['wristR'], float) * (1 - go) + np.array([50.0, 0.0, 0.0]) * go)
        k = ease((fr - h0 + 7) / 7)
        if fr <= h0:
            prev = place(mod, sk, keys, 'R', 'knife', tip + (within(hit, h0, 0.25) - tip) * k, lean=0.2, within=0.25)
            struck = np.asarray(prev['handR'], float)
        else:  # driven on down through the sphere: the hand carried down, not the point chased (the arm flipped chasing it)
            prev = dict(keys, hips=prev['hips'], handR=struck + [0.0, -0.035 * (fr - h0), 0.01 * (fr - h0)])
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 10, ease='out', **dict(prev, chest=(12, 0, 0)))  # driven down, held
    c.key(f - 20, ease='smooth', **dict(rest, hips=(0.0, -0.02, 0.02), chest=(4, 0, 0), handR=b['handR'] + [0.02, 0.1, 0.12]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


THROTTLE_GRIP = (60.0, -90.0, 40.0)  # the right wrist as her claws close: the knife's point turned down and out, away from her left arm


def clawed(keys, k):
    """`keys` with both hands' claws closed by `k` (0 open and hooked, 1 locked) on what they take; each keeps its hold of the knife's
    haft or the bowl's handle."""
    return dict(keys, curlL=(40.0 + 30.0 * k,), curlR=(60.0 + 14.0 * k,), thumbL=(28.0 + 16.0 * k,), thumbR=(40.0,))


HOLD = np.array([0.0, 0.02, -0.06])  # the hips' rise once the claws are locked


def keziah_throttle(sk, mod):
    m = GAME['moves']['keziah_throttle']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_throttle', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    wide = clawed(dict(rest, hips=(0.0, -0.06, -0.04), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(6, 0, 0), head=(-4, 0, 0), jaw=(4, 0, 0),
                       wristL=(10, 0, -10), wristR=THROTTLE_GRIP, elbowL=(0.9, -0.2, -0.3), elbowR=(-0.9, -0.2, -0.3)), 0.0)
    prev = place(mod, sk, wide, 'R', 'palmR', [-0.32, 1.08, 0.3])
    prev = place(mod, sk, prev, 'L', 'palmL', [0.32, 1.08, 0.3])  # both claws up and open before her, crouched to spring
    c.key(h0 - 10, ease='smooth', **prev)
    throat = within(hit, h1, 0.0) * [0.0, 1.0, 1.0] + [0.0, 0.0, -0.12]  # (the throat above her, before her)
    for fr in range(h0 - 6, h1 + 2):  # she lurches in and up, out of her stoop, and both claws close at the throat as the sphere crosses
        go = ease((fr - h0 + 6) / (h1 - h0 + 7))
        keys = clawed(dict(rest, hips=(0.0, -0.06 + 0.08 * go, -0.04 + 0.18 * go), hips_rot=(4 - 4 * go, 0, 0), spine=(2 - 18 * go, 0, 0),
                           chest=(6 - 22 * go, 0, 0), neck=(10 * go, 0, 0), head=(-4 - 4 * go, 0, 0), jaw=(4 + 6 * go, 0, 0),
                           wristL=(10, 0, -10), wristR=THROTTLE_GRIP, elbowL=(0.9, -0.2, -0.3), elbowR=(-0.9, -0.5, 0.0)), max(0.0, (fr - h0) / max(1, h1 - h0)))
        near = ease((fr - h0 + 6) / 6)
        at = throat * near + np.array([0.0, 1.08, 0.3]) * (1 - near)
        spread = 0.32 - 0.13 * near  # (in from wide apart, closed about a neck's breadth apart: her arms pass outside her hanging hair)
        prev = place(mod, sk, keys, 'R', 'palmR', at + [-spread - 0.08 * near, 0.0, 0.0], lean=0.2, within=0.3)  # (her hair hangs wider at her right)
        prev = place(mod, sk, prev, 'L', 'palmL', at + [spread, 0.0, 0.0])
        c.key(fr, ease='linear', **prev)
    held_ = np.asarray(prev['hips'], float) + HOLD  # (risen over her feet as she holds on: crouched, her knees came through the gown's front)
    c.key(h1 + 12, ease='smooth', **dict(prev, hips=held_, jaw=(12, 0, 0), head=(0, 0, 0)))  # locked there: her strength is not an old woman's
    c.key(h1 + 22, ease='smooth', **dict(prev, hips=held_, jaw=(8, 0, 0), head=(0, 4, 0)))  # (the head lifted less than the clay body's: the
    # Tripo body's face looks out as made, and its hair, thrown back, lay on her upper arms)
    c.key(f - 16, ease='smooth', **dict(rest, hips=(0.0, -0.03, 0.04), handL=b['handL'] + [0.04, 0.1, 0.1], handR=b['handR'] + [-0.04, 0.1, 0.1]))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.06, after=14, roll=14)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


YANK_GRIP = (0.0, 90.0, 40.0)  # the right wrist as she flings them: the knife's point kept off her left arm and her face
YANK_GONE = ((-14, 0.66, 0.82), (-62, 0.66, 0.72))  # where the right and the left let go, low at her left (polar: angle, out, height)


def keziah_yank(sk, mod):
    m = GAME['moves']['keziah_yank']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('keziah_yank', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    reach = clawed(dict(rest, hips=(0.0, -0.04, 0.02), hips_rot=(2, -8, 0), spine=(0, -6, 0), chest=(-4, -10, 0), head=(-14, 8, 0), jaw=(4, 0, 0),
                        elbowL=(0.8, -0.2, -0.4), elbowR=(-0.8, -0.2, -0.4)), 0.0)
    start = within(hit, h0, 0.35)
    prev = place(mod, sk, reach, 'R', 'palmR', start + [-0.22, -0.3, 0.0], lean=0.2, within=0.3)
    prev = place(mod, sk, prev, 'L', 'palmL', start + [0.3, -0.3, 0.08])  # (lower than the clay body's: the Tripo body's chin hangs at
    # the height her forearms crossed it, reaching to her right)
    c.key(h0 - 12, ease='smooth', **prev)  # the claws out at the shoulders, a little to her right
    for fr in range(h0 - 5, h1 + 1):  # they take the shoulders, and fling them round to her left
        go = ease((fr - h0 + 5) / (h1 - h0 + 5))
        turn = -8 + 36 * go
        keys = clawed(dict(rest, hips=(0.0, -0.04 - 0.03 * go, 0.02), hips_rot=(2 + 2 * go, turn * 0.35, 0), spine=(2 * go, turn * 0.3, 0), chest=(-6 + 4 * go, turn * 0.4, -4 * go),
                           neck=(-20 * go, 0, 0), head=(-18 + 2 * go, 8 + 16 * go, 0), jaw=(4 + 4 * go, 0, 0), elbowL=(1.0, -0.6, 0.0), elbowR=(-0.8, -0.2, -0.4),
                           wristR=tuple(np.asarray(YANK_GRIP) * go)), min(1.0, go * 2))
        at = within(hit, fr, 0.35) if fr >= h0 else start
        prev = place(mod, sk, keys, 'R', 'palmR', at + [-0.22, -0.3 - 0.06 * go, 0.0], lean=0.2, within=0.3)
        prev = place(mod, sk, prev, 'L', 'palmL', at + [0.3, -0.3 - 0.06 * go, 0.08])
        c.key(fr, ease='linear', **prev)
    gone = clawed(dict(prev, hips_rot=(4, 18, 0), spine=(2, 12, 0), chest=(2, 16, -4), neck=(-12, 0, 0), head=(-16, 10, 0), wristR=YANK_GRIP), 0.0)
    gone = place(mod, sk, gone, 'R', 'palmR', polar(*YANK_GONE[0]))
    gone = place(mod, sk, gone, 'L', 'palmL', polar(*YANK_GONE[1]))
    c.key(h1 + 9, ease='out', **gone)  # let go, low at her left, into empty space
    c.key(f - 18, ease='smooth', **dict(rest, hips_rot=(0, 10, 0), chest=(2, 10, 0), handL=b['handL'] + [0.04, 0.06, 0.08], handR=b['handR'] + [0.04, 0.06, 0.12]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 8)
    return c.layer(reachable(mod, sk))


def blows():
    return (keziah_knife, keziah_rite, keziah_throttle, keziah_yank)

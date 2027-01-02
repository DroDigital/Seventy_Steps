"""
The Elder Thing's six blows (docs/CREATURE_MODELS.md §10; docs/creature_models/elder_thing.md; data/foeMovesGreater.ts). Its front arm (`arm0`) holds its
device, so the arms beside it do the lashing (2026-12-27); its wings lift clear of them:
- `elder_whip` (sweep): draws its two right arms back, then turns its whole barrel round and snaps them across, the nearer first.
- `elder_radiate` (tentacle_burst): spreads all five folding serrated wings out of their furrows and whips all five crinoid systems wide.
- `elder_stride` -> `elder_stride_2` (combo -> combo_3): glides swiftly forward on its five pseudofeet with a low slash of its two left arms, then drives
  a heavy muscular lower-arm/paddle (`foot0`) thrust straight ahead, its device lifted out of the way.
- `elder_disturb` (projectile `'pentastar'`): raises its device high, its ring turning, the arms at either side closing about it, brings it to bear, and
  looses a cold five-pointed pulse (`loose` on frame 44) that knocks the arm back.
- `elder_pipe` (roar): tilts its ochre starfish crown skyward, flares all five serrated wings, and pipes wide-ranged musical notes.
"""

from __future__ import annotations

from keykit import Clip

from elder_thing_clips import GAME, arm_pose, arms_all, carried, foot_pose, rad_rot, wing_pose, wings_all
import elder_thing_ways as ways


def _lash(k, side, turn, trail, down, reach=0.0):
    """Arm `k` in a lash toward `side` (+1: its left): turned `turn` degrees at its root, its farther joints `trail` more, as a whip's end hangs back and
    then overtakes."""
    return arm_pose(k, down=down, yaw=side * turn, branch_down=reach, tip_down=0.0, branch_yaw=side * trail, tip_yaw=side * trail * 1.3)


def _twist(whole, lean):
    """The barrel turned `whole` degrees to its left, the most of it at the feet."""
    return dict(hips_rot=(lean, whole * 0.46, 0), belly=(5, whole * 0.24, 0), chest=(6, whole * 0.30, 0))


def elder_whip(sk, mod):
    mv = GAME['moves']['elder_whip']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_whip', f, base=b)
    c.key(0, **rest)
    # Tell: draws its two right arms (`arm4`, `arm3`) back and up, its wings lifted off them, its device turned aside
    c.key(w0 - 5, ease='smooth', **dict(
        rest, hips=(0.03, -0.03, -0.06), **_twist(-34, 3), head=(-4, 24, 0),
        **wings_all(open_share=0.30, up=34.0),
        **_lash(4, -1, 26, 16, -10.0), **_lash(3, -1, 14, 12, -2.0),
        **arm_pose(0, down=8.0, yaw=16.0, branch_down=18.0, tip_down=12.0),
    ))
    wm = (w0 + w1) // 2
    # Hit sphere: reach 1.69, r 0.60, h 1.30, arc [70, -50] (right -> ahead -> left)
    c.key(w0, ease='snap', **dict(
        rest, hips=(-0.18, -0.03, 0.24), **_twist(-6, 8), head=(-6, 12, 0),
        **wings_all(open_share=0.36, up=40.0),
        **_lash(4, 1, 8, -7, 3.0), **_lash(3, 1, -4, -14, 4.0),
        **arm_pose(0, down=6.0, yaw=22.0, branch_down=20.0, tip_down=14.0),
    ))
    c.key(wm, ease='linear', **dict(
        rest, hips=(0.0, -0.03, 0.36), **_twist(42, 10), head=(-6, -16, 0),
        **wings_all(open_share=0.40, up=40.0),
        **_lash(4, 1, 30, 0, 3.0), **_lash(3, 1, 22, -8, 4.0),
        **arm_pose(0, down=6.0, yaw=26.0, branch_down=20.0, tip_down=14.0),
    ))
    c.key(w1, ease='linear', **dict(
        rest, hips=(0.18, -0.03, 0.32), **_twist(76, 8), head=(-6, -34, 0),
        **wings_all(open_share=0.38, up=38.0),
        **_lash(4, 1, 38, 7, 3.0), **_lash(3, 1, 36, 4, 4.0),
        **arm_pose(0, down=8.0, yaw=24.0, branch_down=20.0, tip_down=14.0),
    ))
    # The ends go on past the barrel, then all of it unwinds
    c.key(w1 + 5, ease='out', **dict(
        rest, hips=(0.14, -0.03, 0.22), **_twist(80, 6), head=(-5, -30, 0),
        **wings_all(open_share=0.34, up=30.0),
        **_lash(4, 1, 40, 14, 10.0, 6.0), **_lash(3, 1, 38, 13, 10.0, 6.0),
        **arm_pose(0, down=12.0, yaw=16.0, branch_down=20.0, tip_down=14.0),
    ))
    c.key(w1 + 15, ease='smooth', **dict(
        rest, hips=(0.03, -0.02, 0.07), **_twist(26, 3), **wings_all(open_share=0.20, up=16.0),
        **arm_pose(4, down=20.0, yaw=14.0, branch_down=16.0, tip_down=12.0), **arm_pose(3, down=22.0, yaw=16.0, branch_down=16.0, tip_down=12.0)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def elder_radiate(sk, mod):
    mv = GAME['moves']['elder_radiate']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_radiate', f, base=b)
    c.key(0, **rest)
    # Tell: all five folding serrated wings flare wide from their furrows as all five crinoid arms coil tight
    gather = dict(
        rest,
        hips=(0.0, -0.06, -0.04), hips_rot=(6, -18, 0), belly=(4, -10, 0), chest=(6, -12, 0), head=(-8, 16, 0),
        **wings_all(open_share=0.86, up=8.0),
        **{**arms_all(down=38.0, branch_down=30.0, tip_down=22.0), **arm_pose(0, down=10.0, branch_down=16.0, tip_down=14.0)},
    )
    c.key(w0 - 8, ease='smooth', **gather)
    # Hit sphere: reach 1.82, r 0.88, h 1.30, arc [110, -110] — all five crinoid systems whip wide outward as barrel spins!
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(
        rest, hips=(-0.22, -0.02, 0.24), hips_rot=(8, -36, 0), belly=(4, -12, 0), chest=(6, -14, 0),
        **wings_all(open_share=0.95, up=16.0),
        **arms_all(down=0.0, yaw=-14.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(wm, ease='linear', **dict(
        rest, hips=(0.0, 0.0, 0.36), hips_rot=(10, 4, 0), belly=(6, 4, 0), chest=(6, 8, 0),
        **wings_all(open_share=1.0, up=16.0),
        **arms_all(down=-2.0, yaw=4.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(w1, ease='linear', **dict(
        rest, hips=(0.22, -0.02, 0.24), hips_rot=(8, 42, 0), belly=(4, 16, 0), chest=(6, 18, 0),
        **wings_all(open_share=0.92, up=16.0),
        **arms_all(down=0.0, yaw=20.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(w1 + 14, ease='out', **dict(rest, hips=(0.0, -0.03, 0.08), **wings_all(open_share=0.45)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def _stride_end(b):
    rest = carried(b)
    return dict(
        rest,
        hips=(0.0, -0.04, 0.18), **_twist(-34, 9), head=(-10, 14, 0),
        **wings_all(open_share=0.36, up=32.0),
        **arm_pose(0, down=2.0, yaw=-8.0, branch_down=14.0, tip_down=12.0),
        **_lash(1, -1, 34, 12, 8.0, 4.0), **_lash(2, -1, 34, 12, 10.0, 6.0),
        **foot_pose(0, lift=0.55, stretch=-0.10),
    )


def elder_stride(sk, mod):
    mv = GAME['moves']['elder_stride']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_stride', f, base=b)
    c.key(0, **rest)
    # Tell: leans forward gliding on its five paddles, its two left arms (`arm1`, `arm2`) drawn back, its device turned aside
    c.key(w0 - 6, ease='smooth', **dict(
        rest, hips=(0.0, -0.05, 0.04), **_twist(36, 11), head=(-12, -20, 0),
        **wings_all(open_share=0.28, up=32.0),
        **_lash(1, 1, 26, 15, 2.0), **_lash(2, 1, 14, 12, 4.0),
        **arm_pose(0, down=8.0, yaw=-14.0, branch_down=18.0, tip_down=12.0),
    ))
    wm = (w0 + w1) // 2
    # Hit sphere: reach 1.63, r 0.60, h 1.24, arc [-55, 45] (left -> ahead -> right)
    c.key(w0, ease='snap', **dict(
        rest, hips=(0.14, -0.05, 0.26), **_twist(-10, 10), head=(-10, 2, 0),
        **wings_all(open_share=0.36, up=40.0),
        **_lash(1, -1, 5, -7, 7.0), **_lash(2, -1, -4, -13, 9.0),
        **arm_pose(0, down=6.0, yaw=-20.0, branch_down=20.0, tip_down=14.0),
    ))
    c.key(wm, ease='linear', **dict(
        rest, hips=(0.0, -0.05, 0.34), **_twist(-42, 10), head=(-10, 18, 0),
        **wings_all(open_share=0.38, up=40.0),
        **_lash(1, -1, 26, 0, 7.0), **_lash(2, -1, 20, -7, 9.0),
        **arm_pose(0, down=6.0, yaw=-24.0, branch_down=20.0, tip_down=14.0),
    ))
    c.key(w1, ease='linear', **dict(
        rest, hips=(-0.14, -0.05, 0.28), **_twist(-74, 10), head=(-10, 32, 0),
        **wings_all(open_share=0.38, up=38.0),
        **_lash(1, -1, 38, 6, 7.0), **_lash(2, -1, 34, 4, 9.0),
        **arm_pose(0, down=8.0, yaw=-22.0, branch_down=20.0, tip_down=14.0),
    ))
    c.key(f, ease='smooth', **_stride_end(b))
    c.mark(hit0=w0, hit1=w1)
    return c


def elder_stride_2(sk, mod):
    mv = GAME['moves']['elder_stride_2']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    start = _stride_end(b)
    c = Clip('elder_stride_2', f, base=b)
    c.key(0, **start)
    # Coils front muscular lower limb (`foot0`) high while bracing on rear paddles & fanning wings for balance, its device swung up over it
    coil = dict(
        rest,
        hips=(0.0, 0.02, -0.04), hips_rot=(-10, 0, 0), belly=(-6, 0, 0), chest=(-8, 0, 0), head=(10, 0, 0),
        **wings_all(open_share=0.58, up=10.0),
        **{**arms_all(down=12.0, branch_down=10.0, tip_down=12.0), **arm_pose(0, down=-20.0, branch_down=-12.0, tip_down=6.0)},
        **foot_pose(0, lift=0.95, stretch=-0.30),
    )
    c.key(w0 - 7, ease='smooth', **coil)
    # Heavy muscular lower-arm/paddle thrust straight forward into hit sphere (reach 1.57, r 0.70, h 0.81, arc [0, 0])
    thrust = dict(
        rest,
        hips=(0.0, 0.04, 0.30), hips_rot=(-12, 0, 0), belly=(6, 0, 0), chest=(8, 0, 0), head=(-6, 0, 0),
        **wings_all(open_share=0.68, up=6.0),
        **{**arms_all(down=6.0, branch_down=8.0, tip_down=8.0), **arm_pose(0, down=-26.0, branch_down=-16.0, tip_down=0.0)},
        footHip0=rad_rot(0.0, down=-48.0),
        footKnee0=rad_rot(0.0, down=-10.0),
        footAnkle0=rad_rot(0.0, down=-10.0),
        footPaddle0=rad_rot(0.0, down=6.0),
    )
    c.key(w0, ease='snap', **thrust)
    c.key(w1, ease='linear', **dict(thrust, hips=(0.0, 0.03, 0.36), footHip0=rad_rot(0.0, down=-52.0)))
    c.key(w1 + 14, ease='out', **dict(rest, hips=(0.0, -0.02, 0.14), **wings_all(open_share=0.28),
                                      **arm_pose(0, down=-4.0, branch_down=4.0, tip_down=10.0),
                                      **foot_pose(0, lift=0.35, stretch=0.10)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def _about(turn, down, close, tip=0.0):
    """The arms at either side of the front one (`arm1`, `arm4`) brought round in a curve to what it holds: `turn` degrees at the root, `close` more at each
    joint after it."""
    left = arm_pose(1, down=down, yaw=-turn, branch_down=2.0, tip_down=tip, branch_yaw=-close, tip_yaw=-close)
    right = arm_pose(4, down=down, yaw=turn, branch_down=2.0, tip_down=tip, branch_yaw=close, tip_yaw=close)
    return {**left, **right}


def elder_disturb(sk, mod):
    mv = GAME['moves']['elder_disturb']
    f, vf = mv['frames'], mv['volley']['frame']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_disturb', f, base=b)
    c.key(0, **rest)
    # Tell: the front arm lifts its device high, the ring on it turning; the arms beside it rise with it, the wings behind them
    c.key(vf - 20, ease='smooth', **dict(
        rest, hips=(0.0, 0.03, -0.05), hips_rot=(-7, 0, 0), belly=(-4, 0, 0), chest=(-5, 0, 0), head=(8, 0, 0),
        **wings_all(open_share=0.44, up=42.0),
        **arm_pose(0, down=-34.0, yaw=5.0, branch_down=-16.0, tip_down=18.0),
        **_about(38.0, -14.0, 14.0), emitterRing=(0.0, 0.0, 72.0),
    ))
    # brings it down to bear, and they close about it
    aim = dict(
        rest, hips=(0.0, 0.0, 0.0), hips_rot=(2, 0, 0), belly=(1, 0, 0), chest=(1, 0, 0), head=(-6, 0, 0),
        **wings_all(open_share=0.40, up=44.0),
        **arm_pose(0, down=-7.5, yaw=6.4, branch_down=0.0, tip_down=-2.0),
        **_about(50.0, 3.0, 24.0, 6.0), emitterRing=(0.0, 0.0, 180.0),
    )
    c.key(vf - 6, ease='smooth', **aim)
    # Release on frame 44: the game's bolt leaves [0, 1.43, 0.97]
    c.key(vf, ease='smooth', **dict(aim, emitterRing=(0.0, 0.0, 216.0)))
    # the arm is knocked back and up, the barrel gives behind it, the others let go
    c.key(vf + 4, ease='out', **dict(
        aim, hips=(0.0, 0.0, -0.09), hips_rot=(-6, 0, 0), belly=(-4, 0, 0), chest=(-5, 0, 0), head=(9, 0, 0),
        **{**arm_pose(0, down=-22.0, yaw=4.0, branch_down=16.0, tip_down=-16.0), **_about(34.0, -2.0, 12.0)}, emitterRing=(0.0, 0.0, 252.0)))
    c.key(vf + 16, ease='smooth', **dict(
        rest, hips=(0.0, 0.01, 0.02), **wings_all(open_share=0.26, up=24.0),
        **arm_pose(0, down=0.0, yaw=2.0, branch_down=12.0, tip_down=12.0), **_about(14.0, 16.0, 6.0, 8.0), emitterRing=(0.0, 0.0, 288.0)))
    c.key(f, ease='smooth', **dict(rest, emitterRing=(0.0, 0.0, 360.0)))
    c.mark(loose=vf)
    return c


def elder_pipe(sk, mod):
    mv = GAME['moves']['elder_pipe']
    f, (s0, s1) = mv['frames'], mv['sanity']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_pipe', f, base=b)
    c.key(0, **rest)
    # Tell: draws barrel down slightly before lifting crown skyward and flaring all five serrated wings
    gather = dict(
        rest,
        hips=(0.0, -0.06, -0.02), hips_rot=(6, 0, 0), belly=(4, 0, 0), chest=(4, 0, 0), head=(6, 0, 0),
        **wings_all(open_share=0.18),
        **{**arms_all(down=36.0, branch_down=26.0, tip_down=20.0), **arm_pose(0, down=10.0, branch_down=16.0, tip_down=14.0)},
    )
    c.key(s0 - 16, ease='smooth', **gather)
    # Piping cry: starfish crown tilted up, breathing aperture & mouth-tubes open, all 5 serrated wings flared wide!
    eyes_up = {f'eyeStalk{k}': rad_rot(ang, down=-22.0) for k, ang in enumerate(ways.RIDGES)}
    pipe = dict(
        rest,
        hips=(0.0, 0.05, 0.0), hips_rot=(-8, 0, 0), belly=(-6, 0, 0), chest=(-8, 0, 0), neck=(-10, 0, 0), head=(-16, 0, 0),
        mouthRing=(-12.0, 0.0, 0.0), ciliaL=(-10.0, 0.0, 12.0), ciliaR=(-10.0, 0.0, -12.0),
        **eyes_up,
        **wings_all(open_share=0.96),
        **arms_all(down=4.0, branch_down=-8.0, tip_down=-6.0),
    )
    # "musical piping notes covering a wide range": the crown goes up with a high note and sinks with a low one and swings round to the next, neck and trunk come after it, the wings beat once to each; the last dies away as it lets go
    for at, pitch, turn, lean, spread, beat in ((s0, -28, 3, -2, 0.96, 0.0), ((s0 + s1) // 2, -9, 13, 3, 1.0, 1.2), (s1, -33, -7, -4, 0.94, -1.0), (s1 + (f - s1) * 2 // 5, -5, -12, 3, 0.66, 0.6)):
        c.key(at, ease='out' if at == s0 else 'smooth', **dict(
            pipe, head=(pitch, turn, -0.35 * turn), neck=(-10 + 0.35 * (pitch + 16), 0.4 * turn, 0), chest=(-8 + lean, 0.25 * turn, 0), belly=(-6 + 0.5 * lean, 0, 0),
            mouthRing=(-12.0 + 0.3 * (pitch + 16), 0.0, 0.0), **wings_all(open_share=spread, flutter=beat)))
    c.key(f, ease='smooth', **rest)
    return c


def blows():
    return (elder_whip, elder_radiate, elder_stride, elder_stride_2, elder_disturb, elder_pipe)

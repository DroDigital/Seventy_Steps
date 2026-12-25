"""
The Elder Thing's six blows (docs/CREATURE_MODELS.md §10; docs/creature_models/elder_thing.md; data/foeMovesGreater.ts):
- `elder_whip` (sweep): uncoils its two foremost crinoid arms (`arm0`, `arm4`) and snaps their branching tendrils sideways across.
- `elder_radiate` (tentacle_burst): spreads all five folding serrated wings out of their furrows and whips all five crinoid systems wide.
- `elder_stride` -> `elder_stride_2` (combo -> combo_3): glides swiftly forward on its five pseudofeet with a low crinoid slash, then drives
  a heavy muscular lower-arm/paddle (`foot0`) thrust straight ahead.
- `elder_disturb` (projectile `'pentastar'`): raises its geometric five-sided metallic molecular-disturbance emitter flanked by two crinoid
  arms (`arm0`, `arm1`) and looses a cold five-pointed pulse (`loose` on frame 44).
- `elder_pipe` (roar): tilts its ochre starfish crown skyward, flares all five serrated wings, and pipes wide-ranged musical notes.
"""

from __future__ import annotations

from keykit import Clip

from elder_thing_clips import GAME, arm_pose, arms_all, carried, foot_pose, rad_rot, wing_pose, wings_all
import elder_thing_body as made_by


def elder_whip(sk, mod):
    mv = GAME['moves']['elder_whip']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_whip', f, base=b)
    c.key(0, **rest)
    # Tell: uncoils the two front crinoid arms (`arm0` and `arm4`) wide to the right (-yaw)
    wind = dict(
        rest,
        hips=(0.0, -0.02, -0.06), hips_rot=(4, -22, 0), belly=(4, -12, 0), chest=(6, -16, 0),
        head=(-4, 24, 0),
        **wings_all(open_share=0.22),
        **arm_pose(0, down=-2.0, yaw=-42.0, branch_down=0.0, tip_down=4.0, branch_yaw=-16.0),
        **arm_pose(4, down=4.0, yaw=-18.0, branch_down=4.0, tip_down=6.0),
    )
    c.key(w0 - 5, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    # Hit sphere: reach 1.69, r 0.60, h 1.30, arc [70, -50] (right -> ahead -> left)
    c.key(w0, ease='snap', **dict(
        rest, hips=(-0.20, -0.02, 0.28), hips_rot=(8, -42, 0), belly=(6, -14, 0), chest=(6, -14, 0), head=(-6, 30, 0),
        **wings_all(open_share=0.30),
        **arm_pose(0, down=2.0, yaw=-14.0, branch_down=0.0, tip_down=0.0),
        **arm_pose(4, down=4.0, yaw=18.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(wm, ease='linear', **dict(
        rest, hips=(0.0, -0.02, 0.36), hips_rot=(10, -8, 0), belly=(6, -4, 0), chest=(6, 0, 0), head=(-6, 8, 0),
        **wings_all(open_share=0.32),
        **arm_pose(0, down=2.0, yaw=0.0, branch_down=0.0, tip_down=0.0),
        **arm_pose(4, down=4.0, yaw=36.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(w1, ease='linear', **dict(
        rest, hips=(0.18, -0.02, 0.32), hips_rot=(8, 30, 0), belly=(6, 12, 0), chest=(6, 14, 0), head=(-6, -22, 0),
        **wings_all(open_share=0.28),
        **arm_pose(0, down=2.0, yaw=16.0, branch_down=0.0, tip_down=0.0),
        **arm_pose(1, down=4.0, yaw=-16.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(w1 + 10, ease='out', **dict(rest, hips=(0.0, -0.02, 0.08), hips_rot=(4, 14, 0)))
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
        **wings_all(open_share=0.86),
        **{**arms_all(down=38.0, branch_down=30.0, tip_down=22.0), **arm_pose(0, down=10.0, branch_down=16.0, tip_down=14.0)},
    )
    c.key(w0 - 8, ease='smooth', **gather)
    # Hit sphere: reach 1.82, r 0.88, h 1.30, arc [110, -110] — all five crinoid systems whip wide outward as barrel spins!
    wm = (w0 + w1) // 2
    c.key(w0, ease='snap', **dict(
        rest, hips=(-0.22, -0.02, 0.24), hips_rot=(8, -36, 0), belly=(4, -12, 0), chest=(6, -14, 0),
        **wings_all(open_share=0.95),
        **arms_all(down=0.0, yaw=-14.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(wm, ease='linear', **dict(
        rest, hips=(0.0, 0.0, 0.36), hips_rot=(10, 4, 0), belly=(6, 4, 0), chest=(6, 8, 0),
        **wings_all(open_share=1.0),
        **arms_all(down=-2.0, yaw=4.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(w1, ease='linear', **dict(
        rest, hips=(0.22, -0.02, 0.24), hips_rot=(8, 42, 0), belly=(4, 16, 0), chest=(6, 18, 0),
        **wings_all(open_share=0.92),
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
        hips=(0.0, -0.04, 0.18), hips_rot=(10, -18, 0), belly=(6, -8, 0), chest=(8, -10, 0), head=(-10, 14, 0),
        **wings_all(open_share=0.35),
        **arm_pose(0, down=8.0, yaw=-24.0, branch_down=4.0, tip_down=6.0),
        **arm_pose(1, down=6.0, yaw=-26.0, branch_down=4.0, tip_down=4.0),
        **foot_pose(0, lift=0.55, stretch=-0.10),
    )


def elder_stride(sk, mod):
    mv = GAME['moves']['elder_stride']
    f, (w0, w1) = mv['frames'], mv['hit']['window']
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_stride', f, base=b)
    c.key(0, **rest)
    # Tell: leans forward gliding on its five paddles, winding left-front crinoid arms (`arm1`, `arm0`) back left (+yaw)
    wind = dict(
        rest,
        hips=(0.0, -0.05, 0.04), hips_rot=(12, 22, 0), belly=(6, 10, 0), chest=(6, 14, 0), head=(-12, -20, 0),
        **wings_all(open_share=0.28),
        **arm_pose(0, down=6.0, yaw=36.0, branch_down=4.0, tip_down=6.0),
        **arm_pose(1, down=4.0, yaw=18.0, branch_down=4.0, tip_down=4.0),
    )
    c.key(w0 - 6, ease='smooth', **wind)
    wm = (w0 + w1) // 2
    # Hit sphere: reach 1.63, r 0.60, h 1.24, arc [-55, 45] (left -> ahead -> right)
    c.key(w0, ease='snap', **dict(
        rest, hips=(0.14, -0.04, 0.26), hips_rot=(10, 28, 0), belly=(6, 12, 0), chest=(8, 12, 0), head=(-10, -22, 0),
        **wings_all(open_share=0.36),
        **arm_pose(0, down=4.0, yaw=14.0, branch_down=0.0, tip_down=0.0),
        **arm_pose(1, down=4.0, yaw=-16.0, branch_down=0.0, tip_down=0.0),
    ))
    c.key(wm, ease='linear', **dict(
        rest, hips=(0.0, -0.04, 0.34), hips_rot=(10, 0, 0), belly=(6, 0, 0), chest=(8, 0, 0), head=(-10, 0, 0),
        **wings_all(open_share=0.38),
        **arm_pose(0, down=4.0, yaw=-2.0, branch_down=0.0, tip_down=0.0),
        **arm_pose(1, down=6.0, yaw=-36.0, branch_down=2.0, tip_down=2.0),
    ))
    c.key(w1, ease='linear', **dict(
        rest, hips=(-0.14, -0.04, 0.28), hips_rot=(10, -26, 0), belly=(6, -12, 0), chest=(8, -12, 0), head=(-10, 22, 0),
        **wings_all(open_share=0.36),
        **arm_pose(0, down=4.0, yaw=-22.0, branch_down=0.0, tip_down=0.0),
        **arm_pose(4, down=4.0, yaw=18.0, branch_down=0.0, tip_down=0.0),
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
    # Coils front muscular lower limb (`foot0`) high while bracing on rear paddles & fanning wings for balance
    coil = dict(
        rest,
        hips=(0.0, 0.02, -0.04), hips_rot=(-10, 0, 0), belly=(-6, 0, 0), chest=(-8, 0, 0), head=(10, 0, 0),
        **wings_all(open_share=0.58),
        **arms_all(down=12.0, branch_down=10.0, tip_down=12.0),
        **foot_pose(0, lift=0.95, stretch=-0.30),
    )
    c.key(w0 - 7, ease='smooth', **coil)
    # Heavy muscular lower-arm/paddle thrust straight forward into hit sphere (reach 1.57, r 0.70, h 0.81, arc [0, 0])
    thrust = dict(
        rest,
        hips=(0.0, 0.04, 0.30), hips_rot=(-12, 0, 0), belly=(6, 0, 0), chest=(8, 0, 0), head=(-6, 0, 0),
        **wings_all(open_share=0.68),
        **arms_all(down=12.0, branch_down=12.0, tip_down=14.0),
        footHip0=rad_rot(0.0, down=-48.0),
        footKnee0=rad_rot(0.0, down=-10.0),
        footAnkle0=rad_rot(0.0, down=-10.0),
        footPaddle0=rad_rot(0.0, down=6.0),
    )
    c.key(w0, ease='snap', **thrust)
    c.key(w1, ease='linear', **dict(thrust, hips=(0.0, 0.03, 0.36), footHip0=rad_rot(0.0, down=-52.0)))
    c.key(w1 + 14, ease='out', **dict(rest, hips=(0.0, -0.02, 0.14), **wings_all(open_share=0.28),
                                      **foot_pose(0, lift=0.35, stretch=0.10)))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=w0, hit1=w1)
    return c


def elder_disturb(sk, mod):
    mv = GAME['moves']['elder_disturb']
    f, vf = mv['frames'], mv['volley']['frame']
    # Game bolt release point: [0, aim=1.428, radius+0.3 = 0.972]
    b = mod.base(sk)
    rest = carried(b)
    c = Clip('elder_disturb', f, base=b)
    c.key(0, **rest)
    # Tell: two front crinoid arms (`arm1`, `arm4`) + `arm0` rise smoothly to cradle and elevate the five-sided metallic emitter
    lift = dict(
        rest,
        hips=(0.0, 0.06, 0.08), hips_rot=(-4, 0, 0), belly=(2, 0, 0), chest=(4, 0, 0), head=(-6, 0, 0),
        **wings_all(open_share=0.26),
        emitterBase=(-24.0, 0.0, 0.0), emitter=(18.0, 0.0, 0.0), emitterRing=(0.0, 0.0, 36.0),
        **arm_pose(0, down=-16.0, yaw=0.0, branch_down=10.0, tip_down=8.0),
        **arm_pose(1, down=8.0, yaw=-44.0, branch_down=4.0, tip_down=8.0),
        **arm_pose(4, down=8.0, yaw=44.0, branch_down=4.0, tip_down=8.0),
    )
    c.key(vf - 12, ease='smooth', **lift)
    # Release on frame 44: emitterTip raised cleanly to [0, 1.43, 0.97] (from rest [0, 1.10, 0.72])
    fire = dict(
        rest,
        hips=(0.0, 0.30, 0.16), hips_rot=(0, 0, 0), belly=(0, 0, 0), chest=(2, 0, 0), head=(-8, 0, 0),
        **wings_all(open_share=0.38),
        emitterBase=(-56.0, 0.0, 0.0), emitter=(48.0, 0.0, 0.0), emitterRing=(0.0, 0.0, 72.0),
        **arm_pose(0, down=-26.0, yaw=0.0, branch_down=12.0, tip_down=10.0),
        **arm_pose(1, down=4.0, yaw=-44.0, branch_down=2.0, tip_down=6.0),
        **arm_pose(4, down=4.0, yaw=44.0, branch_down=2.0, tip_down=6.0),
    )
    c.key(vf, ease='snap', **fire)
    c.key(vf + 10, ease='out', **dict(fire, hips=(0.0, 0.12, 0.16), emitterBase=(-24.0, 0.0, 0.0), emitterRing=(0.0, 0.0, 108.0)))
    c.key(f, ease='smooth', **rest)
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
    eyes_up = {f'eyeStalk{k}': rad_rot(ang, down=-22.0) for k, ang in enumerate(made_by.RIDGE_ANG)}
    pipe = dict(
        rest,
        hips=(0.0, 0.05, 0.0), hips_rot=(-8, 0, 0), belly=(-6, 0, 0), chest=(-8, 0, 0), neck=(-10, 0, 0), head=(-16, 0, 0),
        mouthRing=(-12.0, 0.0, 0.0), ciliaL=(-10.0, 0.0, 12.0), ciliaR=(-10.0, 0.0, -12.0),
        **eyes_up,
        **wings_all(open_share=0.96),
        **arms_all(down=4.0, branch_down=-8.0, tip_down=-6.0),
    )
    c.key(s0, ease='out', **pipe)
    c.key((s0 + s1) // 2, ease='smooth', **dict(pipe, head=(-20, 8, 0), **wings_all(open_share=1.0, flutter=1.2)))
    c.key(s1, ease='smooth', **dict(pipe, head=(-16, -8, 0), **wings_all(open_share=0.92, flutter=-1.0)))
    c.key(f, ease='smooth', **rest)
    return c


def blows():
    return (elder_whip, elder_radiate, elder_stride, elder_stride_2, elder_disturb, elder_pipe)

"""
Clips for the standard Shoggoth (2.94 m, footless soft protoplasmic mound with unbroken resting front,
16 blinking/unforming 3D eye-pustules, concealed `mawThroat`, and 6 gradually extruding pseudopods).
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
from rig import qinv, qrot
import shoggoth_body as bd
import shoggoth_kit as sk_kit

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['shoggoth']['moves']

PODS = [sp['part'] for sp in bd.POD_SPECS]
REST_TIPS = {sp['part']: sp['joints'][-1].copy() for sp in bd.POD_SPECS}


def base_carried():
    """Rest pose with compacted pod buds (`0.05`) and unbroken front skin (`morph_maw = 0`)."""
    b = {
        'core': np.zeros(3), 'core_at': np.zeros(3),
        'belly': np.zeros(3), 'crown': np.zeros(3),
        'flankL': np.zeros(3), 'flankR': np.zeros(3),
        'skirtF': np.zeros(3), 'skirtB': np.zeros(3), 'skirtL': np.zeros(3), 'skirtR': np.zeros(3),
        'mawBase': np.zeros(3), 'mawBase_at': np.zeros(3),
        'mawLipU': np.zeros(3), 'mawLipD': np.zeros(3), 'mawLipL': np.zeros(3), 'mawLipR': np.zeros(3),
        'morph_quiver': np.zeros(1), 'morph_quiver2': np.zeros(1),
        'morph_pustules': np.zeros(1), 'morph_maw': np.zeros(1),
        'morph_rear': np.zeros(1), 'morph_spread': np.zeros(1),
    }
    for sp in bd.POD_SPECS:
        b[f"{sp['part']}_aim"] = sp['joints'][-1].copy()
        b[f"{sp['part']}_bow"] = np.array([0.18, 0.08 if 'L' in sp['part'] else -0.08])
        b[f"{sp['part']}_ext"] = np.array([0.05])
    return b


def churn(period: int, amp: float = 1.0, ends: int = 0):
    """Peristaltic jelly boil + orthogonal travelling quiver waves."""
    k = lambda cyc: tau * cyc / period

    def layer(f, ch):
        fade = (sin(pi * f / ends) ** 2 if ends else 1.0) * amp
        ch.add('morph_quiver', (0.65 * sin(k(2) * f) + 0.25 * cos(k(3) * f + 0.7)) * fade)
        ch.add('morph_quiver2', (0.65 * cos(k(2) * f) + 0.25 * sin(k(3) * f + 1.1)) * fade)
        ch.add('crown', (2.8 * sin(k(1) * f) * fade, 0.0, 2.2 * cos(k(1) * f + 0.5) * fade))
        ch.add('flankL', (0.0, 2.5 * sin(k(2) * f) * fade, 1.8 * cos(k(1) * f) * fade))
        ch.add('flankR', (0.0, -2.5 * sin(k(2) * f + 1.2) * fade, -1.8 * cos(k(1) * f) * fade))
        ch.add('belly', (1.8 * sin(k(1) * f + 0.4) * fade, 0.0, 1.5 * cos(k(2) * f) * fade))

    return layer


def _loop_eyes(period: int, amp: float = 1.0):
    """Eyes form, blink, and sink below the skin on staggered integer harmonics across loops."""
    def eye_fn(k, esp, f, ch):
        w = sin(tau * f / period + esp['phase'] * tau)
        return 0.60 + 0.55 * w * amp
    return eye_fn


def _oneshot_eyes(total_frames: int, boost: float = 0.0):
    """Return carried eye size at ends (`0.72`), gently pulsing or flaring (`boost`) mid-clip."""
    def eye_fn(k, esp, f, ch):
        fade = sin(pi * f / max(total_frames, 1)) ** 2
        pus = float(np.clip(np.asarray(ch.get('morph_pustules', 0.0)).ravel()[0], 0.0, 1.5))
        blink = 0.20 * sin(tau * f / max(total_frames, 1) + esp['phase'] * tau)
        return 0.72 + (boost + 0.58 * pus + blink) * fade
    return eye_fn


def _death_eyes(total_frames: int):
    """Flare green eye-pustules early, then snuff them sequentially beneath the black puddle."""
    def eye_fn(k, esp, f, ch):
        if f < 16:
            return 0.72 + 0.42 * sin(pi * f / 32.0)
        t0 = 16.0 + esp['phase'] * 24.0
        t1 = t0 + 22.0
        if f <= t0:
            return 1.08
        if f >= t1:
            return 0.045
        u = float(sk_kit.smooth01((f - t0) / (t1 - t0)))
        return 1.08 * (1.0 - u) + 0.045 * u
    return eye_fn


def _probing_buds(period: int, peak: float = 0.14):
    """Extend short staggered protoplasmic buds softly during idle/walks without tripping self-hit or standing bounds."""
    def layer(f, ch):
        for i, sp in enumerate(bd.POD_SPECS):
            if peak <= 0.15 and i % 3 != 0:
                continue  # keep most idle pods tiny (`0.05`) while 2 feeler buds probe softly
            u = 0.5 + 0.5 * sin(tau * f / period + i * tau / len(bd.POD_SPECS))
            ch[f"{sp['part']}_ext"] = np.array([0.05 + (peak - 0.05) * (u ** 2)])
    return layer


def sphere_centre(m, f):
    h = m['hit']
    a, z = h['window']
    t = 0.0 if z == a else (f - a) / (z - a)
    arc = np.radians(h['arc'][0] + (h['arc'][1] - h['arc'][0]) * t)
    return np.array([-sin(arc) * h['reach'], h['height'], cos(arc) * h['reach']])


def _lash_targets(centre):
    """Non-intersecting pod targets by azimuthal side: right pods cover right->front, left pods cover front->left."""
    cx, cy, cz = float(centre[0]), float(centre[1]), float(centre[2])
    out = {
        'podL2': REST_TIPS['podL2'] + np.array([0.28, 0.22, -0.25]),
        'podR2': REST_TIPS['podR2'] + np.array([-0.28, 0.22, -0.25]),
    }
    if cx <= 0.45:
        rx = min(cx - 0.18, -0.24)
        rz = max(cz, 0.85) if rx < -0.8 else max(cz, 1.65)
        out['podR0'] = np.array([rx, cy + 0.32, rz])
        out['podR1'] = np.array([min(rx - 0.25, -0.75), cy - 0.28, max(cz * 0.78, 0.55)])
    else:
        out['podR0'] = np.array([-1.65, 1.82, 1.15])
        out['podR1'] = np.array([-1.85, 0.92, 0.45])
    if cx >= -0.45:
        lx = max(cx + 0.18, 0.24)
        lz = max(cz, 0.85) if lx > 0.8 else max(cz, 1.65)
        out['podL0'] = np.array([lx, cy + 0.32, lz])
        out['podL1'] = np.array([max(lx + 0.25, 0.75), cy - 0.28, max(cz * 0.78, 0.55)])
    else:
        out['podL0'] = np.array([1.65, 1.82, 1.15])
        out['podL1'] = np.array([1.85, 0.92, 0.45])
    return out


def _key_exts(clip, f: int, value: float, rear_scale: float = 0.65):
    for sp in bd.POD_SPECS:
        v = value * (rear_scale if sp['part'].endswith('2') else 1.0)
        clip.key(f, **{f"{sp['part']}_ext": np.array([max(v, 0.05)])})


def _lash_sequence():
    """Key `shog_lash` -> `shog_lash_2` with smooth gradual pseudopod extrusion (`0.05 -> 1.0 -> 0.05`)."""
    b = base_carried()
    m1, m2 = GAME['shog_lash'], GAME['shog_lash_2']
    f1, (a1, z1) = m1['frames'], m1['hit']['window']
    f2, (a2, z2) = m2['frames'], m2['hit']['window']

    c1 = Clip('shog_lash', f1, base=b).mark(hit0=a1, hit1=z1)
    c1.key(0, **b)
    c1.key(7, core=(-7.0, -10.0, -2.0), core_at=(0.0, 0.04, -0.06), morph_rear=[0.25], morph_pustules=[0.25])
    _key_exts(c1, 7, 0.22)
    c1.key(14, core=(-4.0, -14.0, -1.0), morph_rear=[0.35], morph_pustules=[0.35],
           **{f'{p}_aim': v for p, v in _lash_targets(sphere_centre(m1, a1)).items()})
    _key_exts(c1, 14, 0.58)
    c1.key(20, core=(4.0, -12.0, 1.0), **{f'{p}_aim': v for p, v in _lash_targets(sphere_centre(m1, a1)).items()})
    _key_exts(c1, 20, 0.94)

    for f in (a1, (a1 + z1) // 2, z1, f1):
        u = np.clip((f - a1) / max(z1 - a1, 1), 0.0, 1.0)
        if f <= z1:
            c1.key(f, core=(8.0, -10.0 + 24.0 * u, -2.0 + 4.0 * u), core_at=(0.0, -0.05, 0.12),
                   morph_spread=[0.22], morph_pustules=[0.4])
            c_ref = sphere_centre(m1, f)
        else:
            c1.key(f, core=(6.0, 16.0, 3.0), core_at=(0.0, -0.04, 0.10), morph_spread=[0.18])
            c_ref = sphere_centre(m1, z1)
        _key_exts(c1, f, 1.0)
        for p, v in _lash_targets(c_ref).items():
            c1.key(f, **{f'{p}_aim': v})

    end1 = c1.at(f1)
    c2 = Clip('shog_lash_2', f2, base=b).mark(hit0=a2, hit1=z2)
    c2.key(0, **{k: end1[k] for k in b})

    for f in (8, 14, a2, (a2 + z2) // 2, z2):
        u = np.clip((f - a2) / max(z2 - a2, 1), 0.0, 1.0)
        if f < a2:
            c2.key(f, core=(7.0, 18.0 - 6.0 * (f / a2), 3.0))
            c_ref = sphere_centre(m2, a2)
        else:
            c2.key(f, core=(10.0, 12.0 - 24.0 * u, -2.0), core_at=(0.0, -0.06, 0.14), morph_spread=[0.30])
            c_ref = sphere_centre(m2, f)
        _key_exts(c2, f, 1.0)
        for p, v in _lash_targets(c_ref).items():
            c2.key(f, **{f'{p}_aim': v})

    last_tgs = _lash_targets(sphere_centre(m2, z2))
    c2.key(z2 + 8, core=(5.0, -6.0, 0.0), **{f'{p}_aim': v for p, v in last_tgs.items()})
    _key_exts(c2, z2 + 8, 0.72)
    c2.key(z2 + 16, core=(2.0, -2.0, 0.0), **{f'{p}_aim': v for p, v in last_tgs.items()})
    _key_exts(c2, z2 + 16, 0.30)
    c2.key(z2 + 24, **{f'{p}_aim': v for p, v in last_tgs.items()})
    _key_exts(c2, z2 + 24, 0.10)
    c2.key(f2, **b)
    return (
        c1.layer(churn(f1, 0.45, f1)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(f1))),
        c2.layer(churn(f2, 0.45, f2)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(f2))),
    )


def clips(sk):
    b = base_carried()
    out = []

    # 1. Idle (180f)
    idle = Clip('idle', 180, loop=True, base=b).layer(churn(180, 0.85)).layer(_probing_buds(180, 0.14))
    idle.layer(lambda f, ch: ch.add('core_at', (0.0, 0.03 * sin(tau * f / 180), 0.0)))
    idle.layer(lambda f, ch: ch.add('core', (1.8 * sin(tau * f / 180), 2.5 * sin(tau * f / 180 + 0.6), 1.4 * cos(tau * f / 180))))
    out.append(idle.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_loop_eyes(180))))

    # 2. Walk (60f, footless peristaltic ooze stride = 1.6 m)
    walk = Clip('walk', 60, loop=True, stride=1.6, base=b).layer(churn(60, 0.95)).layer(_probing_buds(60, 0.19))
    walk.layer(lambda f, ch: ch.add('core', (6.5 + 3.0 * sin(tau * f / 60), 4.0 * sin(tau * f / 60 + 0.4), 3.5 * cos(tau * f / 60))))
    walk.layer(lambda f, ch: ch.add('core_at', (0.05 * sin(tau * f / 60), -0.05 + 0.05 * abs(sin(tau * f / 60)), 0.08 * sin(tau * f / 60))))
    walk.layer(lambda f, ch: ch.add('morph_spread', 0.16 + 0.08 * sin(tau * f / 60)))
    walk.layer(lambda f, ch: ch.add('skirtF', (-6.0 * sin(tau * f / 60), 0.0, 0.0)))
    out.append(walk.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_loop_eyes(60))))

    # 3. Run (40f, faster surging stride = 2.4 m)
    run = Clip('run', 40, loop=True, stride=2.4, base=b).layer(churn(40, 1.15)).layer(_probing_buds(40, 0.22))
    run.layer(lambda f, ch: ch.add('core', (12.0 + 4.5 * sin(tau * f / 40), 6.0 * sin(tau * f / 40), 5.0 * cos(tau * f / 40))))
    run.layer(lambda f, ch: ch.add('core_at', (0.07 * sin(tau * f / 40), -0.09 + 0.07 * abs(sin(tau * f / 40)), 0.14 * cos(tau * f / 40))))
    run.layer(lambda f, ch: ch.add('morph_spread', 0.24 + 0.10 * cos(tau * f / 40)))
    run.layer(lambda f, ch: ch.add('morph_pustules', 0.22 + 0.12 * sin(tau * f / 40)))
    out.append(run.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_loop_eyes(40))))

    # 4. Turn (60f, churning twist = 1.2 rad)
    turn = Clip('turn', 60, loop=True, stride=1.2, base=b).layer(churn(60, 0.9)).layer(_probing_buds(60, 0.18))
    turn.layer(lambda f, ch: ch.add('core', (3.0, 9.0 * sin(tau * f / 60), -3.5 * cos(tau * f / 60))))
    turn.layer(lambda f, ch: ch.add('skirtF', (0.0, 8.0 * sin(tau * f / 60 + 0.5), 0.0)))
    out.append(turn.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_loop_eyes(60))))

    # 5. Four directional hurts (18f)
    for side, tilt, disp in (
        ('front', (11.0, 0.0, 0.0), (0.0, -0.06, -0.18)),
        ('back', (-10.0, 0.0, 0.0), (0.0, -0.06, 0.18)),
        ('left', (0.0, 4.0, 10.0), (-0.18, -0.06, 0.0)),
        ('right', (0.0, -4.0, -10.0), (0.18, -0.06, 0.0)),
    ):
        hc = Clip(f'hurt_{side}', 18, base=b)
        hc.key(0, **b)
        hc.key(5, core=tilt, core_at=disp, morph_spread=[0.32], morph_quiver=[0.9])
        hc.key(11, core=np.asarray(tilt) * -0.25, core_at=np.asarray(disp) * -0.2, morph_quiver=[-0.7], morph_spread=[0.14])
        hc.key(18, **b)
        out.append(hc.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(18))))

    # 6. Stagger (34f)
    sf = GAME['stagger']['frames']
    stag = Clip('stagger', sf, base=b)
    stag.key(0, **b)
    stag.key(7, core=(-16.0, 7.0, 6.0), core_at=(0.0, -0.14, -0.22), morph_spread=[0.52], morph_quiver=[1.0], morph_pustules=[0.6])
    stag.key(16, core=(6.0, -8.0, -5.0), core_at=(0.0, -0.10, 0.06), morph_quiver=[-0.9], morph_maw=[0.7])
    stag.key(25, core=(-4.0, 3.0, 2.0), morph_quiver=[0.5], morph_spread=[0.20])
    stag.key(sf, **b)
    out.append(stag.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(sf))))

    # 7. Death (80f — eyes flare & snuff sequentially below collapsing puddle)
    df = GAME['death']['frames']
    dead = Clip('death', df, base=b)
    dead.key(0, **b)
    dead.key(12, core=(-12.0, 8.0, -5.0), core_at=(0.0, 0.08, -0.05), morph_pustules=[0.85], morph_maw=[0.9], morph_quiver=[1.0])
    dead.key(34, core=(14.0, -10.0, 7.0), core_at=(0.0, -0.24, 0.12), morph_spread=[0.55], morph_quiver=[-1.0])
    dead.key(58, core=(20.0, -4.0, 9.0), core_at=(0.0, -0.38, 0.16), morph_spread=[0.92], morph_pustules=[0.1], morph_maw=[0.0])
    dead.key(df, core=(22.0, -4.0, 9.0), core_at=(0.0, -0.40, 0.16), morph_spread=[1.0], morph_maw=[0.0], morph_quiver=[0.0])
    out.append(dead.layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_death_eyes(df))))

    # 8-9. shog_lash -> shog_lash_2 (chained smooth-extruding pseudopod sweep)
    c_l1, c_l2 = _lash_sequence()
    out.extend([c_l1, c_l2])

    # 10. shog_engulf (76f — twin front tendrils smoothly extrude & scoop into opening suction-throat)
    me = GAME['shog_engulf']
    fe, (ae, ze) = me['frames'], me['hit']['window']
    ce = Clip('shog_engulf', fe, base=b).mark(hit0=ae, hit1=ze)
    ce.key(0, **b)
    ce.key(10, core=(-8.0, 0.0, 0.0), morph_maw=[0.45], morph_rear=[0.30],
           **{f'{p}_aim': v for p, v in _lash_targets(sphere_centre(me, ae)).items()})
    _key_exts(ce, 10, 0.25, rear_scale=0.35)
    ce.key(20, morph_maw=[0.85], **{f'{p}_aim': v for p, v in _lash_targets(sphere_centre(me, ae)).items()})
    _key_exts(ce, 20, 0.72, rear_scale=0.40)

    for f in (ae, (ae + ze) // 2, ze, ze + 10):
        c_ref = sphere_centre(me, np.clip(f, ae, ze))
        ce.key(f, core=(8.0, 0.0, 0.0), core_at=(0.0, -0.05, 0.14), morph_maw=[1.0],
               mawLipU=(-28.0, 0.0, 0.0), mawLipD=(28.0, 0.0, 0.0), mawLipL=(0.0, -26.0, 0.0), mawLipR=(0.0, 26.0, 0.0))
        _key_exts(ce, f, 1.0, rear_scale=0.45)
        for p, v in _lash_targets(c_ref).items():
            ce.key(f, **{f'{p}_aim': v})

    ce.key(ze + 20, core=(4.0, 0.0, 0.0), morph_maw=[0.4],
           **{f'{p}_aim': v for p, v in _lash_targets(sphere_centre(me, ze)).items()})
    _key_exts(ce, ze + 20, 0.50, rear_scale=0.30)
    ce.key(ze + 32, **{f'{p}_aim': v for p, v in _lash_targets(sphere_centre(me, ze)).items()})
    _key_exts(ce, ze + 32, 0.15, rear_scale=0.35)
    ce.key(fe, **b)
    out.append(ce.layer(churn(fe, 0.45, fe)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(fe))))

    # 11. shog_slam (73f — whole mound rears vertically, then lunges forward onto prey)
    ms = GAME['shog_slam']
    fs, (as_, zs) = ms['frames'], ms['hit']['window']
    cs = Clip('shog_slam', fs, base=b).mark(hit0=as_, hit1=zs)
    cs.key(0, **b)
    cs.key(20, core=(-18.0, 0.0, 0.0), core_at=(0.0, 0.34, -0.18), morph_rear=[1.0], morph_pustules=[0.45], morph_maw=[0.4])
    cs.key(27, core=(-20.0, 0.0, 0.0), core_at=(0.0, 0.38, -0.16), morph_rear=[1.0])
    cs.key(as_, core=(28.0, 0.0, 0.0), core_at=(0.0, -0.22, 0.44), morph_rear=[0.0], morph_spread=[0.65], skirtF=(-12.0, 0.0, 0.0))
    cs.key(zs, core=(30.0, 0.0, 0.0), core_at=(0.0, -0.25, 0.48), morph_spread=[0.75])
    cs.key(zs + 14, core=(12.0, 0.0, 0.0), core_at=(0.0, -0.08, 0.16), morph_spread=[0.30])
    cs.key(fs, **b)
    out.append(cs.layer(churn(fs, 0.45, fs)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(fs))))

    # 12. shog_pustules (78f — smooth Gaussian blisters + 3D eye domes swell outward then burst all round)
    mp = GAME['shog_pustules']
    fp, (ap, zp) = mp['frames'], mp['hit']['window']
    cp = Clip('shog_pustules', fp, base=b).mark(hit0=ap, hit1=zp)
    cp.key(0, **b)
    cp.key(22, core=(-6.0, 0.0, 0.0), core_at=(0.0, -0.14, 0.0), belly=(6.0, 0.0, 0.0), morph_pustules=[0.95], morph_quiver=[-0.8])
    cp.key(ap - 2, morph_pustules=[1.0], core_at=(0.0, -0.10, 0.0))
    cp.key(ap, core=(8.0, 0.0, 0.0), core_at=(0.0, 0.10, 0.0), morph_pustules=[1.0], morph_spread=[0.42], morph_quiver=[1.0], morph_quiver2=[1.0])
    cp.key(zp, core=(4.0, 0.0, 0.0), core_at=(0.0, 0.06, 0.0), morph_pustules=[0.85], morph_spread=[0.50])
    cp.key(zp + 14, morph_pustules=[0.25], morph_spread=[0.18])
    cp.key(fp, **b)
    out.append(cp.layer(churn(fp, 0.55, fp)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(fp, boost=0.25))))

    # 13. shog_slime (81f — front folds open into deep dark crimson `mawThroat` and lobs `blister` from `gullet`)
    mv = GAME['shog_slime']
    fv = mv['frames']
    fl = mv['volley']['frame']
    mc = bd.maw_center()
    goal = np.array([0.0, 1.764, 1.812])
    maw_off = goal - mc + np.array([0.0, -0.14, 0.12])
    cv = Clip('shog_slime', fv, base=b).mark(loose=fl)
    cv.key(0, **b)
    cv.key(24, core=(-10.0, 0.0, 0.0), core_at=(0.0, 0.06, -0.12), morph_maw=[0.45], mawBase_at=maw_off * 0.4)
    cv.key(fl - 6, core=(-12.0, 0.0, 0.0), core_at=(0.0, 0.08, -0.14), morph_maw=[0.90], mawBase_at=maw_off * 0.7,
           mawLipU=(-24.0, 0.0, 0.0), mawLipD=(24.0, 0.0, 0.0), mawLipL=(0.0, -22.0, 0.0), mawLipR=(0.0, 22.0, 0.0))

    ch_loose = Clip('_tmp', 1, base=b)
    ch_loose.key(0, core=(8.0, 0.0, 0.0), core_at=(0.0, -0.02, 0.08), morph_maw=[1.0], morph_quiver=[0.8])
    from shoggoth import solve as _solve
    rot_t, pos_t, _ = _solve(sk, ch_loose.at(0))
    wq, wp = sk.world(rot_t, pos_t)
    mb_i = sk.index('mawBase')
    cur_g = wp[mb_i] + qrot(wq[mb_i], np.asarray(mc) - sk.head[mb_i])
    exact_maw_at = pos_t.get('mawBase', np.zeros(3)) + qrot(qinv(wq[sk.index('core')]), goal - cur_g)

    cv.key(fl, core=(8.0, 0.0, 0.0), core_at=(0.0, -0.02, 0.08), morph_maw=[1.0], morph_quiver=[0.8],
           mawBase_at=exact_maw_at,
           mawLipU=(-34.0, 0.0, 0.0), mawLipD=(34.0, 0.0, 0.0), mawLipL=(0.0, -28.0, 0.0), mawLipR=(0.0, 28.0, 0.0))
    cv.key(fl + 12, core=(4.0, 0.0, 0.0), core_at=(0.0, 0.0, 0.04), morph_maw=[0.45], mawBase_at=exact_maw_at * 0.4)
    cv.key(fv, **b)
    out.append(cv.layer(churn(fv, 0.45, fv)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(fv))))

    # 14. shog_pipe (102f — vocal blisters swell & gapes dark throat to pipe "Tekeli-li!")
    mr = GAME['shog_pipe']
    fr = mr['frames']
    s0, s1 = mr['sanity']['window']
    cr = Clip('shog_pipe', fr, base=b)
    cr.key(0, **b)
    cr.key(24, core=(-12.0, 0.0, 0.0), core_at=(0.0, 0.14, -0.06), morph_rear=[0.45], morph_maw=[0.5], morph_pustules=[0.4])
    for f in range(s0, s1 + 1, 6):
        osc = sin((f - s0) * 0.65)
        cr.key(f, core=(-14.0 + 3.0 * osc, 5.0 * sin((f - s0) * 0.35), 0.0), core_at=(0.0, 0.16, 0.02),
               morph_rear=[0.50], morph_maw=[0.95], morph_pustules=[0.65 + 0.25 * osc],
               mawLipU=(-26.0 - 8.0 * osc, 0.0, 0.0), mawLipD=(26.0 + 8.0 * osc, 0.0, 0.0),
               mawLipL=(0.0, -22.0, 0.0), mawLipR=(0.0, 22.0, 0.0))
    cr.key(s1 + 14, core=(-4.0, 0.0, 0.0), morph_maw=[0.25], morph_pustules=[0.2])
    cr.key(fr, **b)
    out.append(cr.layer(churn(fr, 0.55, fr)).layer(sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, eye_fn=_oneshot_eyes(fr))))

    return out

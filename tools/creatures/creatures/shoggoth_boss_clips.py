"""
Elder Shoggoth (`shoggoth_boss`, 6.30 m colossus) clips matching `tools/creatures/build/game.json['shoggoth_boss']`.
Unbroken resting front, 24 blinking/unforming 3D eye-pustules, concealed `mawThroat`, dramatic horizontal `train`,
and 12 gradually extruding pseudopods via `SCALES`. Since 2026-12-19 every clip is laid over with the jelly's own motion
(shoggoth_boss_jelly.py: the top's lag and wobble over a planted foot, the rim's ooze, each pod's writhe), pods are out at rest, the
pods reach one after another, the foot's rim surges along the floor where it was lifted, and five mouths open in the blows that call.
Since 2026-12-21 its two phases have their own clips (src/data/modelStages.ts): through its first, fourteen eyes over its crest lie sunk
under the skin and three mouths are shut; at its change (shoggoth_boss_fall.py) they erupt and tear open, and its second phase's clips
(`<name>@1`, and those only its second phase plays) keep them open.
"""

from __future__ import annotations

import json
import os
from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip
import shoggoth_boss_arrive as come
import shoggoth_boss_body as bd
import shoggoth_boss_fall as fall
import shoggoth_boss_jelly as jl
import shoggoth_boss_pods as pods
import shoggoth_kit as sk_kit

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['shoggoth_boss']['moves']
REST_TIPS = {sp['part']: sp['joints'][-1].copy() for sp in bd.POD_SPECS}


STAGE = [0]  # the phase whose clips are being made (`clips`)
FIRST_ONLY = ('phase', 'arrive', 'shoggoth_engulf', 'shoggoth_crush', 'shoggoth_maw', 'shoggoth_maw_burst')  # its first phase's alone
SECOND_ONLY = ('death', 'shoggoth_train', 'shoggoth_tekeli', 'shoggoth_ripple')  # its second's alone (built in it, under their own names)
OPEN = 0.6  # how far its torn mouths stand open through its second phase


def base_carried(stage=None):
    k = STAGE[0] if stage is None else stage
    b = {
        'core': np.zeros(3), 'core_at': np.zeros(3),
        'belly': np.zeros(3), 'chest': np.zeros(3), 'crown': np.zeros(3),
        'crestL': np.zeros(3), 'crestR': np.zeros(3),
        'flankFL': np.zeros(3), 'flankFR': np.zeros(3), 'flankL': np.zeros(3), 'flankR': np.zeros(3),
        'skirtF': np.zeros(3), 'skirtB': np.zeros(3), 'skirtL': np.zeros(3), 'skirtR': np.zeros(3),
        'mawBase': np.zeros(3), 'mawBase_at': np.zeros(3),
        'mawLipU': np.zeros(3), 'mawLipD': np.zeros(3), 'mawLipL': np.zeros(3), 'mawLipR': np.zeros(3),
        'skirtF_at': np.zeros(3), 'skirtB_at': np.zeros(3), 'skirtL_at': np.zeros(3), 'skirtR_at': np.zeros(3),
        'morph_ooze': np.zeros(1), 'morph_ooze2': np.zeros(1), 'morph_sag_x': np.zeros(1), 'morph_sag_z': np.zeros(1),
        'morph_mouths': np.zeros(1),
        **{f'morph_tear{i}': np.full(1, OPEN if k else 0.0) for i in range(len(bd.TEARS))},
        'morph_quiver': np.zeros(1), 'morph_quiver2': np.zeros(1),
        'morph_pustules': np.full(1, 0.2 if k else 0.0), 'morph_maw': np.zeros(1),
        'morph_rear': np.zeros(1), 'morph_train': np.zeros(1), 'morph_spread': np.zeros(1),
    }
    for sp in bd.POD_SPECS:
        b[f"{sp['part']}_aim"] = sp['joints'][-1].copy()
        b[f"{sp['part']}_bow"] = np.array(jl.BOWS[sp['part']])
        b[f"{sp['part']}_ext"] = np.array([0.05])
    return b


def churn(period: int, amp: float = 1.0, ends: int = 0):
    k = lambda cyc: tau * cyc / period

    def layer(f, ch):
        fade = (sin(pi * f / ends) ** 2 if ends else 1.0) * amp
        ch.add('morph_quiver', (0.65 * sin(k(2) * f) + 0.25 * cos(k(3) * f + 0.7)) * fade)
        ch.add('morph_quiver2', (0.65 * cos(k(2) * f) + 0.25 * sin(k(3) * f + 1.1)) * fade)
        ch.add('chest', (2.0 * sin(k(1) * f) * fade, 0.0, 2.0 * cos(k(1) * f) * fade))
        ch.add('crown', (2.5 * cos(k(1) * f) * fade, 0.0, 2.0 * sin(k(1) * f) * fade))
        ch.add('crestL', (0.0, 2.5 * sin(k(2) * f) * fade, 2.0 * cos(k(1) * f) * fade))
        ch.add('crestR', (0.0, -2.5 * sin(k(2) * f + 1.0) * fade, -2.0 * cos(k(1) * f) * fade))
        ch.add('flankFL', (0.0, 2.5 * sin(k(2) * f) * fade, 0.0))
        ch.add('flankFR', (0.0, -2.5 * sin(k(2) * f + 0.9) * fade, 0.0))

    return layer


def _loop_eyes(period: int, amp: float = 1.0):
    def eye_fn(k, esp, f, ch):
        w = sin(tau * f / period + esp['phase'] * tau)
        return 0.62 + 0.56 * w * amp
    return eye_fn


def _oneshot_eyes(total_frames: int, boost: float = 0.0):
    def eye_fn(k, esp, f, ch):
        fade = sin(pi * f / max(total_frames, 1)) ** 2
        pus = float(np.clip(np.asarray(ch.get('morph_pustules', 0.0)).ravel()[0], 0.0, 1.5))
        blink = 0.22 * sin(tau * f / max(total_frames, 1) + esp['phase'] * tau)
        return 0.72 + (boost + 0.62 * pus + blink) * fade
    return eye_fn


def _death_eyes(total_frames: int):
    def eye_fn(k, esp, f, ch):
        if f < 16:
            return 0.72 + 0.44 * sin(pi * f / 32.0)
        t0 = 16.0 + esp['phase'] * 26.0
        t1 = t0 + 22.0
        if f <= t0:
            return 1.10
        if f >= t1:
            return 0.045
        u = float(sk_kit.smooth01((f - t0) / (t1 - t0)))
        return 1.10 * (1.0 - u) + 0.045 * u
    return eye_fn


def _swells(eye_fn, raw=False, loop=None):
    """The pods' and eyes' swells over a clip of the phase being made: through its first, the eyes that erupt at its change lie sunk;
    through its second, its torn mouths gape with the old ones, and in a loop (`loop` frames) breathe once round it.
    `raw`: the eyes as `eye_fn` has them (its change)."""
    k = STAGE[0]
    swell = sk_kit.apply_swells(bd.POD_SPECS, bd.EYE_SPECS, girth=pods.thickness,
                                eye_fn=eye_fn if raw or k else (lambda i, esp, f, ch: 0.045 if i in bd.NEW_EYES else eye_fn(i, esp, f, ch)))
    if raw or not k:
        return swell

    def layer(f, ch):
        swell(f, ch)
        gape = float(np.asarray(ch.get('morph_mouths', 0.0)).ravel()[0])
        for i in range(len(bd.TEARS)):
            breath = 0.07 * sin(tau * f / loop + 2.1 * i) if loop else 0.0
            ch.add(f'morph_tear{i}', breath + 0.4 * gape)
    return layer


def sphere_centre(m, f):
    h = m['hit']
    a, z = h['window']
    t = 0.0 if z == a else (f - a) / (z - a)
    arc = np.radians(h['arc'][0] + (h['arc'][1] - h['arc'][0]) * t)
    return np.array([-sin(arc) * h['reach'], h['height'], cos(arc) * h['reach']])


def _pod_target(sp, centre):
    pname = sp['part']
    idx = int(pname[-1])
    sgn = 1.0 if 'L' in pname else -1.0
    cx, cy, cz = float(centre[0]), float(centre[1]), float(centre[2])
    if idx >= 4:
        return REST_TIPS[pname] + np.array([sgn * 0.6, 0.4 * (5 - idx), -0.6])
    if idx == 3:
        return REST_TIPS[pname] + np.array([sgn * 0.8, 0.5, 0.4])
    active_side = (cx >= -1.0) if sgn > 0 else (cx <= 1.0)
    if active_side:
        x = max(cx + 0.35, 0.45) if sgn > 0 else min(cx - 0.35, -0.45)
        y_bands = {0: cy + 1.15, 1: cy + 0.20, 2: cy - 0.72}
        z_off = max(cz, 2.85) if abs(x) < 1.8 else max(cz, 1.45)
        return np.array([x + sgn * 0.22 * idx, y_bands[idx], z_off - 0.25 * idx])
    y_rest = {0: 4.4, 1: 3.1, 2: 1.8}[idx]
    return np.array([sgn * (3.6 + 0.2 * idx), y_rest, 2.2 - 0.35 * idx])


def _pseudo_pod_target(sp, centre):
    """Wide horizontal sweep targets for `shoggoth_pseudopods`, keeping `pod*0` high-forward and `pod*3` back-lateral."""
    pname = sp['part']
    idx = int(pname[-1])
    if idx == 3:
        sgn = 1.0 if 'L' in pname else -1.0
        return np.array([sgn * 4.7, 3.85, -0.45])
    tg = _pod_target(sp, centre)
    if idx == 0:
        sgn = 1.0 if 'L' in pname else -1.0
        cx = float(centre[0])
        active_side = (cx >= -1.0) if sgn > 0 else (cx <= 1.0)
        if not active_side:
            return np.array([sgn * 3.1, 5.25, 2.15])
        return np.array([tg[0], max(tg[1], 2.75), max(tg[2], 2.65)])
    return tg


LATE = (0, 2, -1, 3, 1, -2, 1, -1, 3, 0, 2, -2)  # frames each pod comes after the rest, as it reaches or draws back (not while it strikes)


def _key_exts(clip, f: int, value: float, rear_scale: float = 1.0, loose: bool = False):
    """Every pod's reach keyed on frame `f`; `loose`, outside the strike, each a little late or early and a little more or less out
    (they came out as one)."""
    for i, sp in enumerate(bd.POD_SPECS):
        idx = int(sp['part'][-1])
        v = value * (rear_scale if idx >= 3 else 1.0)
        g = f
        if loose:
            g = min(max(f + LATE[i], 1), clip.frames - 1)
            v *= 0.85 + 0.075 * ((7 * i) % 5)
        clip.key(g, **{f"{sp['part']}_ext": np.array([max(v, 0.05)])})


SPLASH = {  # a pod flung out as the mass comes down on it (its reach, where in the body's frame it is flung): not pinched in the fold
    'podL0': (0.50, (3.6, 1.6, 4.0)), 'podR0': (0.50, (-3.6, 1.6, 4.0)),
    'podL1': (0.30, (3.8, 1.2, 3.4)), 'podR1': (0.30, (-3.8, 1.2, 3.4)),
    'podL2': (0.50, (3.4, 1.9, 3.6)), 'podR2': (0.50, (-3.4, 1.9, 3.6)),  # (rearing up: flat on the floor the foot flooded over it)
}
TRAIL = {  # the crest's pods streamed out and back along the train's column, as it barrels on: left as buds the nose folded over them
    'podL0': (0.40, (3.6, 2.4, 0.5)), 'podR0': (0.40, (-3.6, 2.4, 0.5)),
}


def _splash(clip, rise: int, peak: int, hold: int, fall: int, which=tuple(SPLASH), table=SPLASH):
    """The front pods flung out from bud as a slam lands (`rise` to `peak`), held out, drawn back in by `fall`; each a frame or two
    apart (LATE), as jelly splashes."""
    for i, sp in enumerate(bd.POD_SPECS):
        name = sp['part']
        if name not in which:
            continue
        reach, to = table[name]
        late = LATE[i] // 2
        clip.key(rise + late, **{f'{name}_ext': np.array([0.05]), f'{name}_aim': np.array(to)})
        clip.key(peak + late, **{f'{name}_ext': np.array([reach])})
        clip.key(hold + late, **{f'{name}_ext': np.array([0.8 * reach]), f'{name}_aim': np.array(to) + np.array([0.0, 0.4, 0.3])})
        clip.key(fall + late, **{f'{name}_ext': np.array([0.05])})


def _soft(clip, rounds: int = 1, ooze: float = 0.6, writhe: float = 1.0):
    """The jelly's own motion over the clip's keys and layers (shoggoth_boss_jelly.py); before the swells."""
    return clip.layer(jl.ooze(clip, rounds, ooze)).layer(jl.writhe(clip, writhe)).layer(jl.jelly(clip))


def clips(sk):
    """Every clip of both its phases: its first phase's under their own names; its second's as `<name>@1`, but for those only it plays."""
    out = []
    for k in (0, 1):
        STAGE[0] = k
        try:
            for c in _made(sk):
                if c.name in (SECOND_ONLY if k == 0 else FIRST_ONLY):
                    continue
                if k and c.name not in SECOND_ONLY:
                    c.name += '@1'
                out.append(c)
        finally:
            STAGE[0] = 0
    return out


def _made(sk):
    b = base_carried()
    out = []

    # 1. Idle (240f)
    idle = Clip('idle', 240, loop=True, base=b).layer(churn(240, 0.90))
    idle.layer(jl.living_pods(idle))
    idle.layer(lambda f, ch: ch.add('core_at', (0.06 * sin(2 * tau * f / 240 + 0.4), 0.07 * sin(tau * f / 240), 0.05 * cos(2 * tau * f / 240))))
    idle.layer(lambda f, ch: ch.add('core', (1.6 * sin(tau * f / 240), 2.2 * sin(tau * f / 240 + 0.6), 1.4 * cos(tau * f / 240))))
    idle.layer(lambda f, ch: ch.add('morph_mouths', 0.08 + 0.08 * sin(3 * tau * f / 240)))
    out.append(_soft(idle, 1, 0.55).layer(_swells(_loop_eyes(240), loop=240)))

    # 2. Walk (72f)
    walk = Clip('walk', 72, loop=True, stride=3.2, base=b).layer(churn(72, 1.0))
    walk.layer(jl.living_pods(walk, 0.8))
    walk.layer(lambda f, ch: ch.add('morph_sag_z', 0.30 + 0.25 * sin(tau * f / 72)))  # (the foot surging on as the top leans over it)
    walk.layer(lambda f, ch: ch.add('core', (7.5 + 3.0 * sin(tau * f / 72), 4.0 * sin(tau * f / 72 + 0.4), 3.0 * cos(tau * f / 72))))
    walk.layer(lambda f, ch: ch.add('core_at', (0.10 * sin(tau * f / 72), -0.10 + 0.10 * abs(sin(tau * f / 72)), 0.18 * sin(tau * f / 72))))
    walk.layer(lambda f, ch: ch.add('morph_spread', 0.16 + 0.08 * sin(tau * f / 72)))
    out.append(_soft(walk, 1, 0.7).layer(_swells(_loop_eyes(72), loop=72)))

    # 3. Run (48f)
    run = Clip('run', 48, loop=True, stride=4.6, base=b).layer(churn(48, 1.15))
    run.layer(jl.living_pods(run, 0.6))
    run.layer(lambda f, ch: ch.add('morph_sag_z', 0.45 + 0.30 * sin(tau * f / 48)))
    run.layer(lambda f, ch: ch.add('core', (13.0 + 4.0 * sin(tau * f / 48), 5.5 * sin(tau * f / 48), 4.5 * cos(tau * f / 48))))
    run.layer(lambda f, ch: ch.add('core_at', (0.14 * sin(tau * f / 48), -0.18 + 0.14 * abs(sin(tau * f / 48)), 0.28 * cos(tau * f / 48))))
    run.layer(lambda f, ch: ch.add('morph_spread', 0.24 + 0.10 * cos(tau * f / 48)))
    run.layer(lambda f, ch: ch.add('morph_train', 0.22 + 0.10 * sin(tau * f / 48)))
    out.append(_soft(run, 2, 0.8).layer(_swells(_loop_eyes(48), loop=48)))

    # 4. Turn (72f)
    turn = Clip('turn', 72, loop=True, stride=1.0, base=b).layer(churn(72, 0.95))
    turn.layer(jl.living_pods(turn, 0.8))
    turn.layer(lambda f, ch: ch.add('core', (3.0, 8.0 * sin(tau * f / 72), -3.0 * cos(tau * f / 72))))
    turn.layer(lambda f, ch: ch.add('skirtF', (0.0, 7.0 * sin(tau * f / 72 + 0.5), 0.0)))
    out.append(_soft(turn, 1, 0.7).layer(_swells(_loop_eyes(72), loop=72)))

    # 5. Four directional hurts (20f)
    for side, tilt, disp in (
        ('front', (9.0, 0.0, 0.0), (0.0, -0.10, -0.32)),
        ('back', (-9.0, 0.0, 0.0), (0.0, -0.10, 0.32)),
        ('left', (0.0, 4.0, 8.0), (-0.32, -0.10, 0.0)),
        ('right', (0.0, -4.0, -8.0), (0.32, -0.10, 0.0)),
    ):
        hc = Clip(f'hurt_{side}', 20, base=b)
        hc.key(0, **b)
        hc.key(6, core=tilt, core_at=disp, morph_spread=[0.30], morph_quiver=[0.95])
        hc.key(13, core=np.asarray(tilt) * -0.25, core_at=np.asarray(disp) * -0.2, morph_quiver=[-0.75], morph_spread=[0.12])
        hc.key(20, **b)
        out.append(_soft(hc, 0, 0.0).layer(_swells(_oneshot_eyes(20))))

    # 6. Stagger (34f)
    sf = GAME['stagger']['frames']
    stag = Clip('stagger', sf, base=b)
    stag.key(0, **b)
    stag.key(7, core=(-15.0, 6.0, 5.0), core_at=(0.0, -0.25, -0.40), morph_spread=[0.50], morph_quiver=[1.0], morph_pustules=[0.6])
    stag.key(17, core=(5.0, -7.0, -4.0), core_at=(0.0, -0.18, 0.12), morph_quiver=[-0.9], morph_maw=[0.75], morph_mouths=[0.6])
    stag.key(26, core=(-3.0, 3.0, 2.0), morph_quiver=[0.5], morph_spread=[0.18])
    stag.key(sf, **b)
    out.append(_soft(stag, 1, 0.5).layer(_swells(_oneshot_eyes(sf))))

    # 7. Death (80f — eyes flare & snuff sequentially below spreading obsidian puddle)
    df = GAME['death']['frames']
    dead = Clip('death', df, base=b)
    dead.key(0, **b)
    dead.key(12, core=(-10.0, 6.0, -4.0), core_at=(0.0, 0.18, -0.10), morph_pustules=[0.85], morph_maw=[0.9], morph_quiver=[1.0])
    dead.key(34, core=(14.0, -8.0, 6.0), core_at=(0.0, -0.52, 0.25), morph_spread=[0.55], morph_quiver=[-1.0])
    dead.key(58, core=(20.0, -3.0, 8.0), core_at=(0.0, -0.82, 0.35), morph_spread=[0.92], morph_pustules=[0.1], morph_maw=[0.0])
    dead.key(df, core=(22.0, -3.0, 8.0), core_at=(0.0, -0.88, 0.35), morph_spread=[1.0], morph_maw=[0.0], morph_quiver=[0.0])
    out.append(_soft(dead, 1, 0.9, 0.0).layer(_swells(_death_eyes(df))))

    # 8. Its change of phase (shoggoth_boss_fall.py), made in its first phase, ending in its second's carriage; and its coming
    if not STAGE[0]:
        out.append(fall.phase(b, base_carried(1), _key_exts, _soft, lambda c, fn: c.layer(_swells(fn, raw=True)), churn))
        out.append(come.arrive(b, _key_exts, _soft, lambda c, fn: c.layer(_swells(fn)), churn))

    # 9. shoggoth_pseudopods (92f — gradual extrusion of all 12 pseudopods sweeping [100, -100])
    mpd = GAME['shoggoth_pseudopods']
    fpd, (apd, zpd) = mpd['frames'], mpd['hit']['window']
    cpd = Clip('shoggoth_pseudopods', fpd, base=b).mark(hit0=apd, hit1=zpd)
    cpd.key(0, **b)
    cpd.key(10, core=(-5.0, -10.0, 0.0), morph_rear=[0.22], morph_pustules=[0.25],
            **{f"{sp['part']}_aim": _pseudo_pod_target(sp, sphere_centre(mpd, apd)) for sp in bd.POD_SPECS})
    _key_exts(cpd, 10, 0.24, loose=True)
    cpd.key(18, core=(-8.0, -14.0, 0.0), morph_rear=[0.35], morph_pustules=[0.40],
            **{f"{sp['part']}_aim": _pseudo_pod_target(sp, sphere_centre(mpd, apd)) for sp in bd.POD_SPECS})
    _key_exts(cpd, 18, 0.58, loose=True)
    cpd.key(28, core=(-6.0, -15.0, 0.0), morph_rear=[0.25],
            **{f"{sp['part']}_aim": _pseudo_pod_target(sp, sphere_centre(mpd, apd)) for sp in bd.POD_SPECS})
    _key_exts(cpd, 28, 0.90, loose=True)

    for f in (32, apd, (apd + zpd) // 2, zpd, zpd + 10):
        u = np.clip((f - apd) / max(zpd - apd, 1), 0.0, 1.0)
        c_ref = sphere_centre(mpd, np.clip(f, apd, zpd))
        if f > zpd:
            c_ref = sphere_centre(mpd, zpd) * 0.90 + np.array([0.4, 0.3, 0.2])
        cpd.key(f, core=(10.0 if f >= apd else -4.0, -16.0 + 34.0 * u, 0.0),
                core_at=(0.0, -0.15 if f >= apd else 0.08, 0.28 if f >= apd else -0.10),
                morph_spread=[0.25 if f >= apd else 0.0], morph_pustules=[0.5])
        _key_exts(cpd, f, 1.0)
        for sp in bd.POD_SPECS:
            cpd.key(f, **{f"{sp['part']}_aim": _pseudo_pod_target(sp, c_ref)})

    end_tgs = {sp['part']: _pseudo_pod_target(sp, sphere_centre(mpd, zpd) * 0.90 + np.array([0.4, 0.3, 0.2])) for sp in bd.POD_SPECS}
    cpd.key(zpd + 18, core=(6.0, 8.0, 0.0), **{f'{p}_aim': v for p, v in end_tgs.items()})
    _key_exts(cpd, zpd + 18, 0.65, loose=True)
    cpd.key(zpd + 28, **{f'{p}_aim': v for p, v in end_tgs.items()})
    _key_exts(cpd, zpd + 28, 0.24, loose=True)
    cpd.key(fpd, **b)
    out.append(_soft(cpd.layer(churn(fpd, 0.45, fpd)), 1, 0.5).layer(_swells(_oneshot_eyes(fpd))))

    # 10. shoggoth_engulf (92f — gradual front pseudopod extrusion & deep maw gape)
    me = GAME['shoggoth_engulf']
    fe, (ae, ze) = me['frames'], me['hit']['window']
    ce = Clip('shoggoth_engulf', fe, base=b).mark(hit0=ae, hit1=ze)
    ce.key(0, **b)
    ce.key(12, core=(-7.0, 0.0, 0.0), morph_maw=[0.45], morph_mouths=[0.3],
           **{f"{sp['part']}_aim": _pod_target(sp, sphere_centre(me, ae)) for sp in bd.POD_SPECS})
    _key_exts(ce, 12, 0.24, rear_scale=0.35, loose=True)
    ce.key(24, core=(-10.0, 0.0, 0.0), morph_maw=[0.85],
           **{f"{sp['part']}_aim": _pod_target(sp, sphere_centre(me, ae)) for sp in bd.POD_SPECS})
    _key_exts(ce, 24, 0.68, rear_scale=0.40, loose=True)

    for f in (34, ae, (ae + ze) // 2, ze, ze + 10):
        c_ref = sphere_centre(me, np.clip(f, ae, ze))
        ce.key(f, core=(12.0 if f >= ae else -4.0, 0.0, 0.0),
               core_at=(0.0, -0.14 if f >= ae else 0.08, 0.32 if f >= ae else -0.10),
               morph_maw=[1.0 if f <= ze + 8 else 0.4], morph_mouths=[0.75 if f <= ze + 8 else 0.4],
               mawLipU=(-28.0, 0.0, 0.0), mawLipD=(28.0, 0.0, 0.0), mawLipL=(0.0, -26.0, 0.0), mawLipR=(0.0, 26.0, 0.0))
        _key_exts(ce, f, 1.0, rear_scale=0.45)
        for sp in bd.POD_SPECS:
            ce.key(f, **{f"{sp['part']}_aim": _pod_target(sp, c_ref)})

    end_e = {sp['part']: _pod_target(sp, sphere_centre(me, ze)) for sp in bd.POD_SPECS}
    ce.key(ze + 20, core=(6.0, 0.0, 0.0), morph_maw=[0.35], **{f'{p}_aim': v for p, v in end_e.items()})
    _key_exts(ce, ze + 20, 0.52, rear_scale=0.35, loose=True)
    ce.key(ze + 34, **{f'{p}_aim': v for p, v in end_e.items()})
    _key_exts(ce, ze + 34, 0.16, rear_scale=0.35, loose=True)
    ce.key(fe, **b)
    out.append(_soft(ce.layer(churn(fe, 0.45, fe)), 1, 0.5).layer(_swells(_oneshot_eyes(fe))))

    # 11. shoggoth_crush (93f)
    mc = GAME['shoggoth_crush']
    fc, (ac, zc) = mc['frames'], mc['hit']['window']
    cc = Clip('shoggoth_crush', fc, base=b).mark(hit0=ac, hit1=zc)
    cc.key(0, **b)
    cc.key(24, core=(-20.0, 0.0, 0.0), chest=(-10.0, 0.0, 0.0), core_at=(0.0, 0.72, -0.35), morph_rear=[1.0], morph_pustules=[0.5])
    cc.key(32, core=(-22.0, 0.0, 0.0), chest=(-12.0, 0.0, 0.0), core_at=(0.0, 0.80, -0.32), morph_rear=[1.0])
    cc.key(ac, core=(32.0, 0.0, 0.0), chest=(14.0, 0.0, 0.0), core_at=(0.0, -0.45, 0.92), morph_rear=[0.0], morph_spread=[0.72],
           skirtF_at=(0.0, 0.0, 0.55), skirtL_at=(0.25, 0.0, 0.15), skirtR_at=(-0.25, 0.0, 0.15))
    cc.key(zc, core=(34.0, 0.0, 0.0), chest=(16.0, 0.0, 0.0), core_at=(0.0, -0.50, 0.96), morph_spread=[0.80],
           skirtF_at=(0.0, 0.0, 0.62), skirtL_at=(0.30, 0.0, 0.15), skirtR_at=(-0.30, 0.0, 0.15))
    cc.key(zc + 16, core=(14.0, 0.0, 0.0), core_at=(0.0, -0.18, 0.32), morph_spread=[0.30])
    cc.key(fc, **b)
    _splash(cc, ac - 6, ac + 3, zc + 8, zc + 26)  # (the front pods flung out from under the slam)
    out.append(_soft(cc.layer(churn(fc, 0.45, fc)), 1, 0.6).layer(_swells(_oneshot_eyes(fc))))

    # 12. shoggoth_eyes (89f — smooth blister domes & 24 3D eyes flare outward)
    mey = GAME['shoggoth_eyes']
    fey, (aey, zey) = mey['frames'], mey['hit']['window']
    cey = Clip('shoggoth_eyes', fey, base=b).mark(hit0=aey, hit1=zey)
    cey.key(0, **b)
    cey.key(24, core=(-6.0, 0.0, 0.0), core_at=(0.0, -0.28, 0.0), morph_pustules=[0.95], morph_maw=[0.7], morph_quiver=[-0.8])
    cey.key(aey, core=(8.0, 0.0, 0.0), core_at=(0.0, 0.22, 0.0), morph_pustules=[1.0], morph_maw=[0.9], morph_spread=[0.42], morph_quiver=[1.0], morph_quiver2=[1.0],
            morph_mouths=[0.5])
    cey.key(zey, core=(4.0, 0.0, 0.0), core_at=(0.0, 0.14, 0.0), morph_pustules=[0.85], morph_spread=[0.50])
    cey.key(zey + 14, morph_pustules=[0.25], morph_spread=[0.18])
    cey.key(fey, **b)
    out.append(_soft(cey.layer(churn(fey, 0.55, fey)), 1, 0.5).layer(_swells(_oneshot_eyes(fey, boost=0.28))))

    # 13-14. shoggoth_maw (77f) -> shoggoth_maw_burst (69f)
    mmw, mmb = GAME['shoggoth_maw'], GAME['shoggoth_maw_burst']
    fmw, fmb = mmw['frames'], mmb['frames']
    amb, zmb = mmb['hit']['window']
    cmw = Clip('shoggoth_maw', fmw, base=b)
    cmw.key(0, **b)
    cmw.key(24, core=(-10.0, 0.0, 0.0), morph_maw=[0.6], mawLipU=(-24.0, 0.0, 0.0), mawLipD=(24.0, 0.0, 0.0), mawLipL=(0.0, -22.0, 0.0), mawLipR=(0.0, 22.0, 0.0))
    cmw.key(54, core=(10.0, 0.0, 0.0), core_at=(0.0, -0.10, 0.22), morph_maw=[1.0], morph_pustules=[0.5], morph_mouths=[0.55],
            mawBase_at=(0.0, -0.08, 0.35), mawLipU=(-36.0, 0.0, 0.0), mawLipD=(36.0, 0.0, 0.0), mawLipL=(0.0, -32.0, 0.0), mawLipR=(0.0, 32.0, 0.0))
    cmw.key(fmw, core=(16.0, 0.0, 0.0), core_at=(0.0, -0.14, 0.32), morph_maw=[1.0], morph_pustules=[0.7], morph_mouths=[0.7],
            mawBase_at=(0.0, -0.10, 0.42), mawLipU=(-38.0, 0.0, 0.0), mawLipD=(38.0, 0.0, 0.0), mawLipL=(0.0, -34.0, 0.0), mawLipR=(0.0, 34.0, 0.0))

    end_mw = cmw.at(fmw)
    cmb = Clip('shoggoth_maw_burst', fmb, base=b).mark(hit0=amb, hit1=zmb)
    cmb.key(0, **{k: end_mw[k] for k in b})
    cmb.key(8, core=(22.0, 0.0, 0.0), core_at=(0.0, -0.24, 0.40), morph_maw=[0.2], morph_pustules=[1.0], morph_mouths=[0.9],
            mawLipU=(10.0, 0.0, 0.0), mawLipD=(-10.0, 0.0, 0.0))
    cmb.key(amb, core=(-8.0, 0.0, 0.0), core_at=(0.0, 0.10, 0.10), morph_spread=[0.75], morph_pustules=[1.0], morph_quiver=[1.0])
    cmb.key(zmb, core=(-4.0, 0.0, 0.0), core_at=(0.0, -0.15, 0.15), morph_spread=[0.80], morph_pustules=[0.8])
    cmb.key(zmb + 18, core=(4.0, 0.0, 0.0), morph_spread=[0.30], morph_pustules=[0.3])
    cmb.key(fmb, **b)
    _splash(cmb, 2, amb, zmb + 2, zmb + 20, ('podL0', 'podR0', 'podL1', 'podR1'))  # (the crest's pods flung out by the burst)
    out.extend([
        _soft(cmw.layer(churn(fmw, 0.45, fmw)), 1, 0.5).layer(_swells(_oneshot_eyes(fmw))),
        _soft(cmb.layer(churn(fmb, 0.55, fmb)), 1, 0.6).layer(_swells(_oneshot_eyes(fmb))),
    ])

    # 15. shoggoth_train (119f — dramatic horizontal barreling plastic "subway train" column)
    mtr = GAME['shoggoth_train']
    ftr, (atr, ztr) = mtr['frames'], mtr['hit']['window']
    ctr = Clip('shoggoth_train', ftr, base=b).mark(hit0=atr, hit1=ztr)
    ctr.key(0, **b)
    ctr.key(24, core=(-10.0, 0.0, 0.0), core_at=(0.0, -0.20, -0.25), morph_train=[0.65], morph_spread=[0.18])
    ctr.key(42, core=(14.0, 0.0, 0.0), core_at=(0.0, -0.28, 0.25), morph_train=[0.95], morph_pustules=[0.75])
    ctr.key(atr, core=(22.0, 0.0, 0.0), core_at=(0.0, -0.32, 0.62), morph_train=[1.0], morph_pustules=[0.85], morph_maw=[0.85])
    ctr.key((atr + ztr) // 2, core=(24.0, 0.0, 0.0), core_at=(0.0, -0.35, 0.68), morph_train=[1.0], morph_quiver=[1.0])
    ctr.key(ztr, core=(20.0, 0.0, 0.0), core_at=(0.0, -0.30, 0.58), morph_train=[0.90], morph_spread=[0.25])
    ctr.key(ztr + 20, core=(8.0, 0.0, 0.0), morph_train=[0.35], morph_spread=[0.12])
    ctr.key(ftr, **b)
    _splash(ctr, atr - 8, atr + 2, ztr, ztr + 18, tuple(TRAIL), TRAIL)  # (streaming back along the column)
    out.append(_soft(ctr.layer(churn(ftr, 0.55, ftr)), 2, 0.6).layer(_swells(_oneshot_eyes(ftr))))

    # 16. shoggoth_tekeli (80f)
    mtk = GAME['shoggoth_tekeli']
    ftk = mtk['frames']
    s0, s1 = mtk['sanity']['window']
    ctk = Clip('shoggoth_tekeli', ftk, base=b)
    ctk.key(0, **b)
    ctk.key(14, core=(-12.0, 0.0, 0.0), chest=(-10.0, 0.0, 0.0), morph_maw=[0.7], morph_pustules=[0.5], morph_rear=[0.4])
    for f in range(s0, s1 + 1, 5):
        osc = sin((f - s0) * 0.7)
        ctk.key(f, core=(-14.0 + 3.0 * osc, 5.0 * sin((f - s0) * 0.4), 0.0), chest=(-12.0, 0.0, 0.0),
                morph_maw=[0.95], morph_pustules=[0.7 + 0.25 * osc], morph_mouths=[0.65 + 0.3 * osc],
                mawLipU=(-30.0 - 8.0 * osc, 0.0, 0.0), mawLipD=(30.0 + 8.0 * osc, 0.0, 0.0),
                mawLipL=(0.0, -24.0, 0.0), mawLipR=(0.0, 24.0, 0.0))
    ctk.key(s1 + 16, core=(-4.0, 0.0, 0.0), morph_maw=[0.3], morph_pustules=[0.2])
    ctk.key(ftk, **b)
    out.append(_soft(ctk.layer(churn(ftk, 0.55, ftk)), 1, 0.5).layer(_swells(_oneshot_eyes(ftk))))

    # 17. shoggoth_ripple (83f)
    mrp = GAME['shoggoth_ripple']
    frp = mrp['frames']
    wf = mrp['wave']['frame']
    crp = Clip('shoggoth_ripple', frp, base=b)
    crp.key(0, **b)
    crp.key(18, core=(-8.0, 0.0, 0.0), core_at=(0.0, 0.45, 0.0), morph_rear=[0.7],
            skirtF_at=(0.0, 0.0, -0.30), skirtB_at=(0.0, 0.0, 0.30), skirtL_at=(-0.30, 0.0, 0.0), skirtR_at=(0.30, 0.0, 0.0))
    crp.key(wf, core=(8.0, 0.0, 0.0), core_at=(0.0, -0.45, 0.0), morph_rear=[0.0], morph_spread=[0.85],
            skirtF_at=(0.0, 0.0, 0.65), skirtB_at=(0.0, 0.0, -0.65), skirtL_at=(0.65, 0.0, 0.0), skirtR_at=(-0.65, 0.0, 0.0))
    crp.key(wf + 16, core=(2.0, 0.0, 0.0), core_at=(0.0, -0.15, 0.0), morph_spread=[0.35])
    crp.key(frp, **b)
    out.append(_soft(crp.layer(churn(frp, 0.55, frp)), 2, 0.9).layer(_swells(_oneshot_eyes(frp))))

    return out

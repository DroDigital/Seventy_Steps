"""
The Shoggoths' morphs (`shoggoth.py`, `shoggoth_boss.py`; docs/creature_models/shoggoth.md): the mass's quivers, its pustules' domes,
its maw, its rearing, its spreading, the Elder's barrelling train, and for a body kept on the floor its oozing foot, its slump and
its mouths; each a function of the rest pose's points and normals, nothing on its pods, eyes or throat. Moved out of shoggoth_kit.py
(2026-12-19), which takes it from here.
"""

from __future__ import annotations

from math import pi

import numpy as np


def smooth01(x):
    """Smoothstep on 0..1 (shoggoth_kit's own; written here, as the kit takes its morphs from this file)."""
    t = np.clip(x, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def make_morphs(height: float, maw_center: np.ndarray, maw_r: float, pods, eye_specs,
                extra_bones=(), extra_train: bool = False, grounded: bool = False, mouths=(), tears=()):
    """Return `(MORPHS, eval_mass_point)` starting with `'quiver'` (`SKIN_QUIVER` auto-enabled); excludes
    pods, eyes, and `mawThroat` so those rig parts stay cleanly articulated while riding mass displacement. `grounded`: no morph
    lifts the mass off the floor (the quivers heave nothing at it), and four more move its foot along the floor: `ooze` and
    `ooze2` (three lobes of its rim pushed out and drawn in, a wave round it when the two are weighted as a sine and a cosine), and
    `sag_x` and `sag_z` (its lower mass slumped that way, over its foot); with `mouths` (each a dict of `surface`, `normal`, `rad`), a
    `mouths` morph that opens them, each a puckered hole into the mass with its lips pushed out; with `tears` (the same), a morph
    for each (`tear0`, `tear1`, ...), opening that one mouth alone (the Elder Shoggoth's change of phase, 2026-12-21)."""
    excluded = {b for sp in pods for b in sp['bones']} | {sp['name'] for sp in eye_specs} | {'mawThroat'} | set(extra_bones)
    eye_centers = np.array([sp['surface'] for sp in eye_specs], float) if eye_specs else np.zeros((0, 3), float)
    eye_sigma2 = (0.135 * height) ** 2

    def _mass_only(bones, w):
        on_ex = np.isin(bones, list(excluded))
        ex_w = (w * on_ex).sum(1)
        return np.clip(w.sum(1) - ex_w, 0.0, 1.0)

    def _floored(p, out):
        if grounded:
            out[:, 1] *= smooth01(p[:, 1] / (0.12 * height))
        return out

    def _disp_quiver(p, n):
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.sin(7.0 * ang + (7.5 / height) * p[:, 1]) * (0.65 + 0.35 * np.cos(11.0 * p[:, 1] / height - 3.0 * ang))
        return _floored(p, n * (0.026 * height * wave)[:, None])

    def _disp_quiver2(p, n):
        ang = np.arctan2(p[:, 0], p[:, 2])
        wave = np.cos(7.0 * ang + (7.5 / height) * p[:, 1]) * (0.65 + 0.35 * np.sin(11.0 * p[:, 1] / height - 3.0 * ang))
        return _floored(p, n * (0.026 * height * wave)[:, None])

    def _ooze(lobes):
        def disp(p, n):
            r = np.hypot(p[:, 0], p[:, 2])
            out = np.zeros_like(p)
            reach = 0.5 * height  # (its foot's reach; the same for the tracker's single points as for the whole surface)
            rim = np.clip((r - 0.35 * reach) / (0.35 * reach), 0.0, 1.0)
            push = 0.05 * height * np.exp(-p[:, 1] / (0.11 * height)) * rim * lobes(np.arctan2(p[:, 0], p[:, 2]))
            out[:, 0] = push * p[:, 0] / np.maximum(r, 1e-6)
            out[:, 2] = push * p[:, 2] / np.maximum(r, 1e-6)
            return out
        return disp

    def _sag(axis):
        def disp(p, n):
            out = np.zeros_like(p)
            out[:, axis] = 0.08 * height * np.exp(-(((p[:, 1] - 0.1 * height) / (0.18 * height)) ** 2))
            return out
        return disp

    mouth_c = np.array([m['surface'] for m in mouths], float).reshape(-1, 3)
    mouth_n = np.array([m['normal'] for m in mouths], float).reshape(-1, 3)
    mouth_r = np.array([m['rad'] for m in mouths], float)

    def _mouth(p, c, nm, r):
        v = p - c
        depth = v @ nm
        flat = np.linalg.norm(v - depth[:, None] * nm, axis=1)
        near = np.clip(1.0 + depth / (0.7 * r), 0.0, 1.0) * np.clip(1.0 - depth / (0.7 * r), 0.0, 1.0)
        hole = np.clip(1.0 - flat / (0.8 * r), 0.0, 1.0) ** 1.3 * near
        lip = np.exp(-(((flat - 0.95 * r) / (0.3 * r)) ** 2)) * near
        spread = (v - depth[:, None] * nm) / np.maximum(flat[:, None], 1e-6)
        return -nm[None, :] * (0.9 * r * hole)[:, None] + nm[None, :] * (0.16 * r * lip)[:, None] + spread * (0.22 * r * lip)[:, None]

    def _disp_mouths(p, n):
        out = np.zeros_like(p)
        for c, nm, r in zip(mouth_c, mouth_n, mouth_r):
            out += _mouth(p, c, nm, r)
        return out

    def _tear(t):
        c, nm, r = np.asarray(t['surface'], float), np.asarray(t['normal'], float), float(t['rad'])
        return lambda p, n: _mouth(p, c, nm, r)

    def _disp_pustules(p, n):
        # Smooth radial Gaussian domes right under each snapped eye-pustule (no coarse faceted sine spikes)
        if not len(eye_centers):
            return np.zeros_like(p)
        d2 = ((p[:, None, :] - eye_centers[None, :, :]) ** 2).sum(2)
        blister = np.exp(-0.5 * d2 / eye_sigma2).max(1)
        above = np.clip((p[:, 1] - 0.10 * height) / (0.18 * height), 0.0, 1.0)
        return n * (0.038 * height * blister * above)[:, None]

    def _disp_maw(p, n):
        d_xy = np.stack([p[:, 0] - maw_center[0], p[:, 1] - maw_center[1]], 1)
        r = np.linalg.norm(d_xy, axis=1)
        u_xy = d_xy / np.maximum(r[:, None], 1e-6)
        in_z = np.clip((p[:, 2] - maw_center[2] * 0.25) / max(0.35 * maw_r, 0.05), 0.0, 1.0)
        core_hole = np.clip(1.0 - r / (maw_r * 0.78), 0.0, 1.0) * in_z
        lip_ring = np.exp(-((r - maw_r * 0.88) / (0.42 * maw_r)) ** 2) * in_z
        out = np.zeros_like(p)
        out[:, :2] = u_xy * (0.36 * maw_r * lip_ring[:, None])
        out[:, 2] = -0.34 * height * (core_hole ** 1.35) + 0.065 * height * lip_ring
        return out

    def _disp_rear(p, n):
        t = np.clip((p[:, 1] - 0.18 * height) / (0.82 * height), 0.0, 1.0)
        out = np.zeros_like(p)
        out[:, 0] = -0.14 * p[:, 0] * t
        out[:, 2] = -0.10 * p[:, 2] * t + 0.06 * height * (t ** 2)
        out[:, 1] = 0.24 * height * (t ** 1.6)
        return out

    def _disp_spread(p, n):
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        out = np.zeros_like(p)
        out[:, 0] = 0.42 * p[:, 0] * (0.35 + 0.65 * t)
        out[:, 2] = 0.42 * p[:, 2] * (0.35 + 0.65 * t)
        out[:, 1] = -0.62 * p[:, 1] * (0.3 + 0.7 * t)
        return out

    def _disp_train(p, n):
        # Dramatic horizontal barreling plastic "subway train" column (~9.5 m nose-to-tail, compressed flanks & roof)
        t = np.clip(p[:, 1] / height, 0.0, 1.0)
        arc = np.sin(pi * np.clip(t * 1.08, 0.0, 1.0))
        out = np.zeros_like(p)
        out[:, 0] = -0.26 * p[:, 0] * (0.25 + 0.75 * t)
        out[:, 1] = -0.28 * p[:, 1] * (t ** 1.1) + 0.05 * height * np.sin(pi * t)
        out[:, 2] = 0.62 * p[:, 2] * (0.30 + 0.70 * arc) + 0.24 * height * np.sin(pi * t)
        return out

    def _wrap(fn):
        return lambda p, n, bones, w: fn(p, n) * _mass_only(bones, w)[:, None]

    morphs = {
        'quiver': _wrap(_disp_quiver),
        'quiver2': _wrap(_disp_quiver2),
        'pustules': _wrap(_disp_pustules),
        'maw': _wrap(_disp_maw),
        'rear': _wrap(_disp_rear),
    }
    disp_fns = [
        ('quiver', _disp_quiver),
        ('quiver2', _disp_quiver2),
        ('pustules', _disp_pustules),
        ('maw', _disp_maw),
        ('rear', _disp_rear),
    ]
    if extra_train:
        morphs['train'] = _wrap(_disp_train)
        disp_fns.append(('train', _disp_train))
    morphs['spread'] = _wrap(_disp_spread)
    disp_fns.append(('spread', _disp_spread))
    if grounded:
        more = [('ooze', _ooze(lambda a: np.sin(3.0 * a))), ('ooze2', _ooze(lambda a: np.cos(3.0 * a))),
                ('sag_x', _sag(0)), ('sag_z', _sag(2))]
        if len(mouth_c):
            more.append(('mouths', _disp_mouths))
        for i, t in enumerate(tears):
            more.append((f'tear{i}', _tear(t)))
        for name, fn in more:
            morphs[name] = _wrap(fn)
            disp_fns.append((name, fn))

    def eval_mass_point(pt: np.ndarray, nrm: np.ndarray, ch) -> np.ndarray:
        """Evaluate exact summed rest-pose displacement from active morph weights on one anchor point `(3,)`."""
        P1 = pt.reshape(1, 3)
        N1 = nrm.reshape(1, 3)
        acc = np.zeros(3, float)
        for mname, dfn in disp_fns:
            w = float(np.asarray(ch.get(f'morph_{mname}', 0.0)).ravel()[0])
            if abs(w) > 1e-5:
                acc += w * dfn(P1, N1)[0]
        return acc

    return morphs, eval_mass_point

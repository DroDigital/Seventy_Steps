"""
The Elder Thing's pentaradial body (docs/creature_models/elder_thing.md; "At the Mountains of Madness", ch. II, VII):
- Strict 5-fold (72 degree) radial symmetry enforced in code, using the Tripo HD download (`build/elder_thing/body.npz`,
  task 01a2801b-5ecd-709a-b3bc-2e880263b3a9) as the organic leather/barrel texture and radial relief donor.
- Built in bind pose with clean separation between parts so bone weights transfer cleanly across all 3 LODs:
  1. Five-ridged dark slate-grey barrel torso (y = 0.62..1.84 m, 5 prominent ridges at 0/72/144/216/288 deg, deep wing furrows at +36 deg,
     subtle horizontal banding and organic surface relief).
  2. Bulbous pale-grey gilled neck (y = 1.82..2.08 m).
  3. Horizontal ochre-yellow 5-pointed starfish crown (y = 2.08..2.28 m) with central breathing slit, short prismatic cilia tufts along
     the 5 lobe edges, 5 yellowish eye-stalks tipped with glassy dark-red globes, and 5 reddish inner bell-mouthed tubes.
  4. Five light-grey branching crinoid arm-systems radiating from the mid-barrel ridges (each stalk branching into a 5-tendril frond).
  5. Five folding serrated dark-grey membranous wings tucked in the 5 furrows (each built with 3 lighter-grey tubular struts, tip orifice,
     serrated trailing edge, and exact 5-bone fan weights: wingRoot/wingMid/wingTip/wingRibA/wingRibB).
  6. Five muscular dark sea-green lower starfish limbs ending in five-veined triangular webbed paddles grounded at y = 0.
- The crisp geometric 5-sided metallic molecular-disturbance emitter is added via `elder_thing_parts.py` (`extras()`).
"""

from __future__ import annotations

from math import cos, pi, radians, sin, tau

import numpy as np

import tripo

ID = 'elder_thing'
HEIGHT = 2.38
RIDGE_ANG = tuple(radians(72.0 * k) for k in range(5))
FURROW_ANG = tuple(radians(72.0 * k + 36.0) for k in range(5))

_TRIPO = []
_BUILT = []


def tripo_donor():
    """The Tripo HD download grown to 2.38 m, read once as the organic surface colour donor (elder_thing_paint.py)."""
    if not _TRIPO:
        _TRIPO.append(tripo.Body(ID, HEIGHT))
    return _TRIPO[0]


def rdir(ang):
    """Horizontal unit radial vector at angle `ang` (0 = +z ahead, 72 deg = front-left)."""
    return np.array([sin(ang), 0.0, cos(ang)], float)


def tdir(ang):
    """Horizontal unit tangent vector (90 deg left/counter-clockwise from `rdir(ang)` looking down +y)."""
    return np.array([cos(ang), 0.0, -sin(ang)], float)


def pt_cyl(ang, r, y, tang=0.0):
    """Point at angle `ang`, radius `r`, height `y`, and tangential offset `tang`."""
    return rdir(ang) * r + tdir(ang) * tang + np.array([0.0, y, 0.0])


def _frame(d):
    d = d / max(float(np.linalg.norm(d)), 1e-9)
    ref = np.array([0.0, 1.0, 0.0]) if abs(d[1]) < 0.88 else np.array([1.0, 0.0, 0.0])
    u = np.cross(ref, d)
    u /= max(float(np.linalg.norm(u)), 1e-9)
    v = np.cross(d, u)
    return u, v


def _tube(pts, radii, weights_per_ring, sides=8, cap_base=True, cap_tip=True, squash=1.0, rib=0.0, flat_axis=None):
    """Watertight oriented tube along `pts` with per-ring bone weights `{bone: w}` and outward winding."""
    pts = [np.asarray(p, float) for p in pts]
    n = len(pts)
    verts, wlist, tris = [], [], []
    # Maintain parallel-transported frame so tube never twists
    d0 = pts[1] - pts[0]
    u, v = _frame(d0)
    if flat_axis is not None:
        fa = np.asarray(flat_axis, float)
        fa = fa - d0 / max(np.linalg.norm(d0), 1e-9) * float(np.dot(fa, d0 / max(np.linalg.norm(d0), 1e-9)))
        if np.linalg.norm(fa) > 1e-6:
            u = fa / np.linalg.norm(fa)
            v = np.cross(d0 / max(np.linalg.norm(d0), 1e-9), u)
    for i in range(n):
        if i == 0:
            d = pts[1] - pts[0]
        elif i == n - 1:
            d = pts[-1] - pts[-2]
        else:
            d = pts[i + 1] - pts[i - 1]
        d = d / max(float(np.linalg.norm(d)), 1e-9)
        u = u - d * float(np.dot(u, d))
        if np.linalg.norm(u) < 1e-6:
            u, v = _frame(d)
        else:
            u /= np.linalg.norm(u)
            v = np.cross(d, u)
        r = float(radii[i])
        for k in range(sides):
            a = tau * k / sides
            rr = r * (1.0 + rib * cos(5.0 * a))
            verts.append(pts[i] + u * (rr * cos(a)) + v * (rr * squash * sin(a)))
            wlist.append(weights_per_ring[i])
    for i in range(n - 1):
        r0, r1 = i * sides, (i + 1) * sides
        for k in range(sides):
            kn = (k + 1) % sides
            tris.append((r0 + k, r0 + kn, r1 + kn))
            tris.append((r0 + k, r1 + kn, r1 + k))
    if cap_base:
        ci = len(verts)
        verts.append(pts[0].copy())
        wlist.append(weights_per_ring[0])
        for k in range(sides):
            tris.append((ci, (k + 1) % sides, k))
    if cap_tip:
        ci = len(verts)
        d = pts[-1] - pts[-2]
        verts.append(pts[-1] + d * 0.18)
        wlist.append(weights_per_ring[-1])
        last = (n - 1) * sides
        for k in range(sides):
            tris.append((last + k, last + (k + 1) % sides, ci))
    return np.array(verts, float), np.array(tris, np.int32), wlist


def _sphere(centre, rx, ry, rz, wdict, nu=10, nv=6):
    """Closed ellipsoid centred at `centre` with outward normals."""
    c = np.asarray(centre, float)
    verts, wlist, tris = [c + [0.0, ry, 0.0]], [wdict], []
    for j in range(1, nv):
        ph = pi * j / nv
        sy, sr = cos(ph), sin(ph)
        for i in range(nu):
            th = tau * i / nu
            verts.append(c + [rx * sr * sin(th), ry * sy, rz * sr * cos(th)])
            wlist.append(wdict)
    bot = len(verts)
    verts.append(c + [0.0, -ry, 0.0])
    wlist.append(wdict)
    for i in range(nu):
        in_ = (i + 1) % nu
        tris.append((0, 1 + i, 1 + in_))
    for j in range(nv - 2):
        r0, r1 = 1 + j * nu, 1 + (j + 1) * nu
        for i in range(nu):
            in_ = (i + 1) % nu
            tris.append((r0 + i, r1 + i, r1 + in_))
            tris.append((r0 + i, r1 + in_, r0 + in_))
    last = 1 + (nv - 2) * nu
    for i in range(nu):
        in_ = (i + 1) % nu
        tris.append((last + i, bot, last + in_))
    return np.array(verts, float), np.array(tris, np.int32), wlist


def _barrel_and_neck():
    """Five-ridged dark slate-grey barrel torso + bulbous pale-grey gilled neck + lower greenish starfish hub."""
    # Height samples from bottom of hub (y=0.52) to top of neck (y=2.12)
    ys = np.concatenate([
        np.linspace(0.52, 0.64, 4, endpoint=False),
        np.linspace(0.64, 1.84, 26, endpoint=False),
        np.linspace(1.84, 2.12, 9),
    ])
    na = 50  # 10 angular divisions per 72-degree sector -> crisp ridges and deep wing furrows
    verts, wlist, tris = [], [], []
    # Bottom centre cap
    verts.append(np.array([0.0, 0.50, 0.0]))
    wlist.append({'base': 1.0})
    for iy, y in enumerate(ys):
        # Smooth axial profile: lower starfish hub -> barrel swell (max at y=1.26) -> narrow neck waist -> bulbous neck
        if y < 0.68:
            t = (y - 0.52) / 0.16
            r_base = 0.14 + 0.14 * sin(0.5 * pi * t)
            ridge_amp = 0.045 * t
            band = 0.0
        elif y < 1.84:
            t = (y - 0.68) / 1.16  # 0..1 along six-foot barrel
            swell = sin(pi * np.clip(t, 0.0, 1.0)) ** 0.72
            r_base = 0.20 + 0.19 * swell
            ridge_amp = 0.035 + 0.070 * swell  # 5 bold ridges at 0/72/144/216/288, deep furrows at +36
            band = 0.008 * sin(t * 14.0 * pi)  # faint horizontal leathery banding
        else:
            t = (y - 1.84) / 0.28  # 0..1 along bulbous gilled neck
            bulb = sin(pi * np.clip(t, 0.0, 1.0))
            r_base = 0.185 + 0.055 * bulb - 0.02 * t
            ridge_amp = 0.022 * (1.0 - 0.5 * t)
            band = 0.007 * sin(t * 7.0 * pi)  # gill-like horizontal suggestions
        # Axial weights along base -> belly -> chest -> neck -> head
        w = _core_weights(y)
        for ia in range(na):
            ang = tau * ia / na
            # Sharpened 5-fold ridge/furrow profile: broad ridges at cos(5a)=+1, recessed furrows at cos(5a)=-1
            c5 = cos(5.0 * ang)
            lobe = 0.65 * c5 + 0.22 * cos(10.0 * ang) + 0.08 * cos(15.0 * ang)
            r = max(0.08, r_base + ridge_amp * lobe + band)
            verts.append(np.array([r * sin(ang), y, r * cos(ang)]))
            wlist.append(w)
    top_i = len(verts)
    verts.append(np.array([0.0, 2.13, 0.0]))
    wlist.append({'neck': 0.5, 'head': 0.5})
    # Stitch bottom fan
    for ia in range(na):
        in_ = (ia + 1) % na
        tris.append((0, 1 + in_, 1 + ia))
    # Stitch rings
    for iy in range(len(ys) - 1):
        r0, r1 = 1 + iy * na, 1 + (iy + 1) * na
        for ia in range(na):
            in_ = (ia + 1) % na
            tris.append((r0 + ia, r0 + in_, r1 + in_))
            tris.append((r0 + ia, r1 + in_, r1 + ia))
    # Stitch top fan
    last = 1 + (len(ys) - 1) * na
    for ia in range(na):
        in_ = (ia + 1) % na
        tris.append((last + ia, last + in_, top_i))
    return np.array(verts, float), np.array(tris, np.int32), wlist


def _core_weights(y):
    """Smooth weights along the vertical spine: base -> belly -> chest -> neck -> head."""
    stops = [('base', 0.64), ('belly', 1.12), ('chest', 1.56), ('neck', 1.94), ('head', 2.16)]
    if y <= stops[0][1]:
        return {stops[0][0]: 1.0}
    if y >= stops[-1][1]:
        return {stops[-1][0]: 1.0}
    for i in range(len(stops) - 1):
        b0, y0 = stops[i]
        b1, y1 = stops[i + 1]
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0)
            s = t * t * (3.0 - 2.0 * t)
            return {b0: 1.0 - s, b1: s}
    return {'chest': 1.0}


def _starfish_head():
    """Horizontal ochre 5-pointed starfish crown, central breathing slit, prismatic cilia tufts, 5 eye-stalks + globes, 5 mouth-tubes."""
    pieces = []
    # 1. Central five-pointed starfish crown disc (y = 2.08..2.26), with central breathing aperture depression
    na = 40
    rs = [0.03, 0.10, 0.18, 0.24]
    verts, wlist, tris = [], [], []
    # Bottom centre & top breathing slit centre
    bot_c = 0
    verts.append(np.array([0.0, 2.07, 0.0]))
    wlist.append({'head': 1.0})
    # Bottom surface rings -> outer scalloped star rim -> top surface rings -> depressed breathing slit
    ring_specs = [
        (0.11, 2.085, 0.025),
        (0.20, 2.115, 0.075),
        (0.23, 2.175, 0.115),  # widest 5-pointed rim: tips reach r = 0.345, valleys r = 0.115
        (0.19, 2.245, 0.085),
        (0.10, 2.265, 0.030),
        (0.035, 2.235, 0.008),  # recessed central breathing aperture lip
    ]
    for rb, yb, amp in ring_specs:
        for ia in range(na):
            ang = tau * ia / na
            c5 = cos(5.0 * ang)
            star = 0.72 * c5 + 0.28 * cos(10.0 * ang)
            r = max(0.02, rb + amp * star)
            y = yb + 0.015 * max(0.0, c5)
            verts.append(np.array([r * sin(ang), y, r * cos(ang)]))
            wlist.append({'head': 1.0})
    top_c = len(verts)
    verts.append(np.array([0.0, 2.215, 0.0]))  # sunken centre of breathing slit
    wlist.append({'head': 1.0})
    for ia in range(na):
        in_ = (ia + 1) % na
        tris.append((bot_c, 1 + in_, 1 + ia))
    for ir in range(len(ring_specs) - 1):
        r0, r1 = 1 + ir * na, 1 + (ir + 1) * na
        for ia in range(na):
            in_ = (ia + 1) % na
            tris.append((r0 + ia, r0 + in_, r1 + in_))
            tris.append((r0 + ia, r1 + in_, r1 + ia))
    last = 1 + (len(ring_specs) - 1) * na
    for ia in range(na):
        in_ = (ia + 1) % na
        tris.append((last + ia, last + in_, top_c))
    pieces.append((np.array(verts, float), np.array(tris, np.int32), wlist))

    # 2. Five yellowish eye-stalks projecting out & up from the 5 starfish tips + glossy dark-red eye globes
    for k, ang in enumerate(RIDGE_ANG):
        bn = f'eyeStalk{k}'
        p0 = pt_cyl(ang, 0.25, 2.18)
        p1 = pt_cyl(ang, 0.33, 2.26)
        p2 = pt_cyl(ang, 0.39, 2.33)
        pieces.append(_tube(
            [p0, p1, p2], [0.026, 0.021, 0.019],
            [{'head': 0.7, bn: 0.3}, {bn: 1.0}, {bn: 1.0}],
            sides=7, cap_base=True, cap_tip=False,
        ))
        # Glassy dark-red eye globe at tip
        pieces.append(_sphere(p2 + rdir(ang) * 0.014 + [0.0, 0.012, 0.0], 0.030, 0.030, 0.030, {bn: 1.0}, nu=8, nv=5))

    # 3. Five reddish inner mouth-tubes from the 5 inner starfish angles, ending in flared bell-shaped orifices
    for k, ang in enumerate(FURROW_ANG):
        p0 = pt_cyl(ang, 0.13, 2.19)
        p1 = pt_cyl(ang, 0.20, 2.25)
        p2 = pt_cyl(ang, 0.26, 2.30)
        p3 = pt_cyl(ang, 0.29, 2.32)
        pieces.append(_tube(
            [p0, p1, p2, p3], [0.024, 0.020, 0.025, 0.034],
            [{'head': 0.5, 'mouthRing': 0.5}, {'mouthRing': 1.0}, {'mouthRing': 1.0}, {'mouthRing': 1.0}],
            sides=7, cap_base=True, cap_tip=True,
        ))

    # 4. Short prismatic cilia fringe ridges along the 5 starfish crown shoulders (assigned to head / ciliaL / ciliaR)
    for k, ang in enumerate(RIDGE_ANG):
        for side_s in (-1.0, 1.0):
            a_c = ang + side_s * radians(16.0)
            c_bn = 'ciliaL' if sin(a_c) >= 0.0 else 'ciliaR'
            p0 = pt_cyl(a_c, 0.19, 2.20)
            p1 = pt_cyl(a_c, 0.27, 2.225)
            p2 = pt_cyl(a_c, 0.33, 2.21)
            pieces.append(_tube(
                [p0, p1, p2], [0.018, 0.014, 0.005],
                [{'head': 0.5, c_bn: 0.5}, {c_bn: 1.0}, {c_bn: 1.0}],
                sides=5, cap_base=False, cap_tip=True,
            ))
    return pieces


def _crinoid_arms():
    """Five light-grey branching crinoid arm-systems from the 5 mid-barrel ridges (each stalk -> 5-branch frond)."""
    pieces = []
    for k, ang in enumerate(RIDGE_ANG):
        b0, b1, b2 = f'armStalk{k}', f'armBranch{k}', f'armTips{k}'
        # Main flexible crinoid stalk projecting radially outward from the mid-barrel ridge (y = 1.44)
        s0 = pt_cyl(ang, 0.32, 1.44)
        s1 = pt_cyl(ang, 0.45, 1.45)
        s2 = pt_cyl(ang, 0.58, 1.45)
        s3 = pt_cyl(ang, 0.72, 1.43)
        pieces.append(_tube(
            [s0, s1, s2, s3], [0.056, 0.048, 0.042, 0.036],
            [{'chest': 0.5, b0: 0.5}, {b0: 1.0}, {b0: 0.45, b1: 0.55}, {b1: 1.0}],
            sides=7, cap_base=True, cap_tip=True,
        ))
        # Five sub-stalks / tapering crinoid tendrils fanning cleanly out of `s3` (pentaradial fan!)
        fan = (
            (0.0, 0.12),       # top tendril
            (0.11, 0.04),      # upper-left
            (-0.11, 0.04),     # upper-right
            (0.075, -0.10),    # lower-left
            (-0.075, -0.10),   # lower-right
        )
        for ft, fy in fan:
            q0 = s3 + tdir(ang) * (ft * 0.20) + [0.0, fy * 0.20, 0.0]
            q1 = pt_cyl(ang, 0.86, 1.41 + fy * 0.65, ft * 0.65)
            q2 = pt_cyl(ang, 1.00, 1.37 + fy * 1.10, ft * 1.15)
            q3 = pt_cyl(ang, 1.13, 1.31 + fy * 1.25, ft * 1.35)
            pieces.append(_tube(
                [q0, q1, q2, q3], [0.022, 0.017, 0.011, 0.004],
                [{b1: 0.75, b2: 0.25}, {b1: 0.25, b2: 0.75}, {b2: 1.0}, {b2: 1.0}],
                sides=5, cap_base=False, cap_tip=True,
            ))
    return pieces


def _wing_sheet(ang, k):
    """One folding serrated dark-grey membranous wing in furrow `k` with 3 raised lighter tubular struts (5 bones per wing!)."""
    wr, wm, wt, wa, wb = f'wingRoot{k}', f'wingMid{k}', f'wingTip{k}', f'wingRibA{k}', f'wingRibB{k}'
    pieces = []
    # Strut skeletons in the furrow radial plane (r, y):
    # Leading upper strut: root -> mid -> wingtip (with wingtip orifice)
    p_root = pt_cyl(ang, 0.27, 1.66)
    p_mid = pt_cyl(ang, 0.50, 1.84)
    p_tip = pt_cyl(ang, 0.88, 1.94)
    # Middle fan rib (wingRibA): fans horizontally-downward
    p_ribA0 = pt_cyl(ang, 0.29, 1.54)
    p_ribA1 = pt_cyl(ang, 0.58, 1.54)
    p_ribA2 = pt_cyl(ang, 0.84, 1.50)
    # Lower fan rib (wingRibB): fans steeply downward along the lower furrow
    p_ribB0 = pt_cyl(ang, 0.28, 1.40)
    p_ribB1 = pt_cyl(ang, 0.50, 1.24)
    p_ribB2 = pt_cyl(ang, 0.68, 1.06)
    # Inner furrow anchor below wingRibB
    p_bot = pt_cyl(ang, 0.28, 1.04)

    # 1. Three lighter-grey tubular wing struts
    pieces.append(_tube(
        [p_root, p_mid, p_tip], [0.024, 0.019, 0.014],
        [{wr: 0.8, wm: 0.2}, {wm: 0.7, wt: 0.3}, {wt: 1.0}],
        sides=6, cap_base=True, cap_tip=True,
    ))
    pieces.append(_tube(
        [p_ribA0, p_ribA1, p_ribA2], [0.020, 0.016, 0.011],
        [{wr: 0.65, wa: 0.35}, {wa: 1.0}, {wa: 1.0}],
        sides=6, cap_base=True, cap_tip=True,
    ))
    pieces.append(_tube(
        [p_ribB0, p_ribB1, p_ribB2], [0.019, 0.015, 0.010],
        [{wr: 0.65, wb: 0.35}, {wb: 1.0}, {wb: 1.0}],
        sides=6, cap_base=True, cap_tip=True,
    ))

    # 2. Double-sided thin membranous fan web with serrated trailing scallops between the struts
    # Build a clean 5-row x 4-col grid in the (r, y) wing plane, extruded +/- 0.010 m tangentially for closed watertight volume
    # Rows from top leading edge down to bottom trailing edge:
    # row 0: leading strut (root -> mid -> tip)
    # row 1: upper-mid web (scallop notch between tip and ribA2)
    # row 2: mid strut (ribA0 -> ribA1 -> ribA2)
    # row 3: lower-mid web (scallop notch between ribA2 and ribB2)
    # row 4: lower strut (ribB0 -> ribB1 -> ribB2)
    # row 5: bottom trailing scallop (bot -> mid_bot -> notch)
    grid_pts = [
        [p_root, 0.5 * (p_root + p_mid), p_mid, p_tip],
        [0.5 * (p_root + p_ribA0), pt_cyl(ang, 0.44, 1.66), pt_cyl(ang, 0.62, 1.70), pt_cyl(ang, 0.76, 1.72)],  # serrated inward notch!
        [p_ribA0, pt_cyl(ang, 0.44, 1.54), p_ribA1, p_ribA2],
        [0.5 * (p_ribA0 + p_ribB0), pt_cyl(ang, 0.42, 1.38), pt_cyl(ang, 0.56, 1.33), pt_cyl(ang, 0.64, 1.28)],  # serrated inward notch!
        [p_ribB0, pt_cyl(ang, 0.40, 1.30), p_ribB1, p_ribB2],
        [p_bot, pt_cyl(ang, 0.38, 1.06), pt_cyl(ang, 0.48, 1.02), pt_cyl(ang, 0.54, 0.96)],  # bottom serrated tooth!
    ]
    grid_w = [
        [{wr: 1.0}, {wr: 0.5, wm: 0.5}, {wm: 1.0}, {wt: 1.0}],
        [{wr: 1.0}, {wr: 0.4, wm: 0.3, wa: 0.3}, {wm: 0.4, wa: 0.6}, {wt: 0.5, wa: 0.5}],
        [{wr: 0.7, wa: 0.3}, {wr: 0.25, wa: 0.75}, {wa: 1.0}, {wa: 1.0}],
        [{wr: 0.6, wa: 0.2, wb: 0.2}, {wa: 0.5, wb: 0.5}, {wa: 0.5, wb: 0.5}, {wa: 0.45, wb: 0.55}],
        [{wr: 0.7, wb: 0.3}, {wr: 0.25, wb: 0.75}, {wb: 1.0}, {wb: 1.0}],
        [{wr: 0.6, wb: 0.4}, {wb: 1.0}, {wb: 1.0}, {wb: 1.0}],
    ]
    nr, nc = len(grid_pts), len(grid_pts[0])
    td = tdir(ang)
    verts, wlist, tris = [], [], []
    # Front (+td) and back (-td) faces with slight taper at trailing edge
    for side_sign in (1.0, -1.0):
        for r in range(nr):
            for c in range(nc):
                thick = 0.011 * (1.0 - 0.55 * (c / (nc - 1)))
                verts.append(grid_pts[r][c] + td * (side_sign * thick))
                wlist.append(grid_w[r][c])
    off = nr * nc
    # +td face triangles (normal along +td: check cross(p[r+1,c]-p[r,c], p[r,c+1]-p[r,c]): down x out = +td!)
    for r in range(nr - 1):
        for c in range(nc - 1):
            a, b = r * nc + c, r * nc + c + 1
            d, e = (r + 1) * nc + c, (r + 1) * nc + c + 1
            tris.append((a, d, e))
            tris.append((a, e, b))
            # -td face (reversed winding)
            tris.append((off + a, off + e, off + d))
            tris.append((off + a, off + b, off + e))
    # Close perimeter edges of the thin membrane so it's watertight
    perim = (
        [(0, c) for c in range(nc)]
        + [(r, nc - 1) for r in range(1, nr)]
        + [(nr - 1, c) for c in range(nc - 2, -1, -1)]
        + [(r, 0) for r in range(nr - 2, 0, -1)]
    )
    for idx in range(len(perim)):
        r0, c0 = perim[idx]
        r1, c1 = perim[(idx + 1) % len(perim)]
        u0, u1 = r0 * nc + c0, r1 * nc + c1
        v0, v1 = off + u0, off + u1
        tris.append((u0, u1, v1))
        tris.append((u0, v1, v0))
    pieces.append((np.array(verts, float), np.array(tris, np.int32), wlist))
    return pieces


def _lower_feet():
    """Five muscular dark sea-green lower starfish limbs ending in 5-veined triangular webbed paddles, plus short lower inner reddish tubes."""
    pieces = []
    for k, ang in enumerate(RIDGE_ANG):
        bh, bk, ba, bp = f'footHip{k}', f'footKnee{k}', f'footAnkle{k}', f'footPaddle{k}'
        # Tough muscular arm tapering from lower hub (y=0.64) through knee & ankle down to paddle base
        p0 = pt_cyl(ang, 0.16, 0.64)
        p1 = pt_cyl(ang, 0.30, 0.52)
        p2 = pt_cyl(ang, 0.42, 0.34)
        p3 = pt_cyl(ang, 0.48, 0.14)
        p4 = pt_cyl(ang, 0.53, 0.045)
        pieces.append(_tube(
            [p0, p1, p2, p3, p4], [0.090, 0.072, 0.058, 0.044, 0.036],
            [{'base': 0.5, bh: 0.5}, {bh: 1.0}, {bh: 0.35, bk: 0.65}, {bk: 0.35, ba: 0.65}, {ba: 0.5, bp: 0.5}],
            sides=8, cap_base=True, cap_tip=True,
        ))
        # Triangular 5-veined webbed paddle sitting flat on y = 0.0..0.045 (8 in long, 6 in wide at far edge)
        # Build as closed flattened triangular wedge with 5 raised veins along the top
        td = tdir(ang)
        rd = rdir(ang)
        w_far = 0.115  # half-width at far edge -> 23 cm wide paddle!
        root_b = pt_cyl(ang, 0.49, 0.005)
        root_t = pt_cyl(ang, 0.49, 0.052)
        nv = 5
        verts = [root_b, root_t]
        wlist = [{ba: 0.4, bp: 0.6}, {ba: 0.4, bp: 0.6}]
        # Mid row & far serrated edge row (top and bottom)
        for row_r, row_w, yt, yb in ((0.59, 0.068, 0.038, 0.002), (0.71, w_far, 0.022, 0.0)):
            for i in range(nv):
                u = (i / (nv - 1)) * 2.0 - 1.0  # -1..+1
                scallop = 0.015 * cos(pi * u * 2.0) if row_r > 0.65 else 0.0
                vein_h = 0.008 if (i % 1 == 0) else 0.0
                pos_b = pt_cyl(ang, row_r + scallop, yb, u * row_w)
                pos_t = pt_cyl(ang, row_r + scallop, yt + vein_h, u * row_w)
                verts.extend([pos_b, pos_t])
                wlist.extend([{bp: 1.0}, {bp: 1.0}])
        # Indices: 0=root_b, 1=root_t; mid row: 2+2*i (b), 3+2*i (t); far row: 12+2*i (b), 13+2*i (t)
        tris = []
        for i in range(nv - 1):
            mb0, mt0, mb1, mt1 = 2 + 2 * i, 3 + 2 * i, 2 + 2 * (i + 1), 3 + 2 * (i + 1)
            fb0, ft0, fb1, ft1 = 12 + 2 * i, 13 + 2 * i, 12 + 2 * (i + 1), 13 + 2 * (i + 1)
            # Top fan & strip (outward +y)
            tris.append((1, mt0, mt1))
            tris.append((mt0, ft0, ft1))
            tris.append((mt0, ft1, mt1))
            # Bottom fan & strip (outward -y)
            tris.append((0, mb1, mb0))
            tris.append((mb0, fb1, fb0))
            tris.append((mb0, mb1, fb1))
            # Far front rim
            tris.append((fb0, ft1, ft0))
            tris.append((fb0, fb1, ft1))
        # Left & right side rims
        tris.extend([(0, 2, 3), (0, 3, 1), (2, 12, 13), (2, 13, 3)])
        r_m, r_f = 2 + 2 * (nv - 1), 12 + 2 * (nv - 1)
        tris.extend([(0, 1, r_m + 1), (0, r_m + 1, r_m), (r_m, r_m + 1, r_f + 1), (r_m, r_f + 1, r_f)])
        pieces.append((np.array(verts, float), np.array(tris, np.int32), wlist))

    # Five short reddish tubes from the lower starfish inner angles (Lake's "two-foot reddish tubes", tucked neatly under the hub)
    for k, ang in enumerate(FURROW_ANG):
        p0 = pt_cyl(ang, 0.19, 0.62)
        p1 = pt_cyl(ang, 0.28, 0.53)
        p2 = pt_cyl(ang, 0.33, 0.42)
        pieces.append(_tube(
            [p0, p1, p2], [0.022, 0.018, 0.012],
            [{'base': 1.0}, {'base': 1.0}, {'base': 1.0}],
            sides=5, cap_base=False, cap_tip=True,
        ))
    return pieces


def _ensure_outward(P, T):
    """Ensure closed mesh piece has positive signed volume (outward normals)."""
    v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]
    vol = float(np.sum(np.einsum('ij,ij->i', v0, np.cross(v1, v2))) / 6.0)
    return T[:, [0, 2, 1]] if vol < 0.0 else T


def built():
    """Assembled strictly 5-fold Elder Thing bind mesh: `(P, T, wlist)` cached once."""
    if not _BUILT:
        pieces = [_barrel_and_neck(), *_starfish_head(), *_crinoid_arms(), *_lower_feet()]
        for k, ang in enumerate(FURROW_ANG):
            pieces.extend(_wing_sheet(ang, k))
        all_p, all_t, all_w = [], [], []
        off = 0
        for P, T, W in pieces:
            T = _ensure_outward(P, T)
            all_p.append(P)
            all_t.append(T + off)
            all_w.extend(W)
            off += len(P)
        P = np.concatenate(all_p, 0)
        # Seat exact lowest point on y = 0.0
        P[:, 1] -= P[:, 1].min()
        _BUILT.append((P, np.concatenate(all_t, 0), all_w))
    return _BUILT[0]


def body():
    P, T, _ = built()
    return P, T


def weights(names):
    """Exact analytic dense skin weights `(N, B)` over `names` for every vertex of `built()`."""
    _, _, all_w = built()
    idx = {n: i for i, n in enumerate(names)}
    W = np.zeros((len(all_w), len(names)), float)
    for r, wd in enumerate(all_w):
        for bn, v in wd.items():
            W[r, idx[bn]] += v
    s = W.sum(1, keepdims=True)
    return W / np.maximum(s, 1e-9)

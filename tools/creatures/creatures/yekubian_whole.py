"""
The Yekubian's pieces joined (docs/creature_models/yekubian.md, Phase 18a): the trunk with its disc and fan, the comb sunk in its back, the
four arms and twelve legs, the ring of spikes, the fringe and the box, every piece a shell of its own and already brought down to its share
of the triangles, handed to build.py whole. Beside them the same pieces at a working density: with the bones each point rides, for the
skin's weights; and with the colour each was generated with, for the page. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import yekubian_body as trunk_
import yekubian_box as box_
import yekubian_crest as crest_
import yekubian_limbs as limbs_
import yekubian_rig as rig_
import yekubian_ring as ring_

KEPT = {'trunk': 26000, 'comb': 5000, 'arm': 1500, 'fore': 5000, 'leg': 2600, 'box': 3000}  # the points of each kept to weigh the skin by
_BODY, _DENSE, _CLOUD = [], [], []


def meshes():
    """Every shell where it stands: [(name, points, triangles)]."""
    return [('trunk', *trunk_.trunk())] + crest_.meshes() + limbs_.meshes() + ring_.meshes() + box_.meshes()


def body():
    """The mesh build.py takes: the shells joined, their points set so that its smoothing gives them back as they are."""
    if not _BODY:
        import hypnos_body
        pts, tris, n = [], [], 0
        for _, p, t in meshes():
            pts.append(p)
            tris.append(np.asarray(t, int) + n)
            n += len(p)
        T = np.concatenate(tris)
        _BODY.append((hypnos_body.sharpened(np.concatenate(pts), T), T))
    return _BODY[0]


def _pick(n, most, seed=5):
    return np.arange(n) if n <= most else np.sort(np.random.default_rng(seed).choice(n, most, replace=False))


def _shares(names, table, n):
    out = np.zeros((n, len(names)), np.float32)
    for bone, share in table.items():
        out[:, names.index(bone)] += share
    return out


def dense(names):
    """Points of every shell with what carries them: (points, weights, which shell each is of, the shells' names)."""
    if not _DENSE:
        pts, w, which, called = [], [], [], []

        def put(name, p, share):
            if name not in called:
                called.append(name)
            pts.append(p)
            w.append(np.asarray(share, np.float32))
            which.append(np.full(len(p), called.index(name)))
        P = trunk_.shell()[0]
        P = P[_pick(len(P), KEPT['trunk'])]
        s, a, _ = trunk_.rest().near(P)
        put('trunk', P, rig_.trunk_shares(names, s, a))
        for k, (q, _, _) in enumerate(crest_.dense()):
            q = q[_pick(len(q), KEPT['comb'])]
            put(f'comb{k}', crest_.set_down(q), rig_.trunk_shares(names, q[:, 0], np.zeros(len(q))))
        for name, (p, _, _, raw) in limbs_.clouds().items():
            stem = name.rstrip('0123456789').rstrip('LR')
            s = name[len(stem):]
            i = _pick(len(p), KEPT[stem])
            if stem == 'leg':
                table = limbs_.leg_shares(s, raw[i])
                table = {rig_.carrier(rig_.LEG_S[int(s[1:])]) if k == 'trunk' else k + s: v for k, v in table.items()}
            else:
                table = {k + s: v for k, v in limbs_.arm_shares(raw[i], stem == 'arm').items()}
            put(name, p[i], _shares(names, table, len(i)))
        for name, p, _, t, _ in ring_.dense():
            put(name.split('.')[0], p, _shares(names, ring_.shares(name, t), len(p)))
        p = box_.dense()[0]
        p = p[_pick(len(p), KEPT['box'])]
        put('box', p, _shares(names, {'box': np.ones(len(p))}, len(p)))
        _DENSE.append((np.concatenate(pts), np.concatenate(w), np.concatenate(which), called))
    return _DENSE[0]


def cloud():
    """The generated points of every shell where they stand, for the page: {shell: (points, normals, colours, places as generated)}. A
    spike's or a strand's place is how far along it it is."""
    if not _CLOUD:
        import mesh_ops
        import tripo
        p, n, rgb = trunk_.cloud()
        out = {'trunk': (p, n, rgb, p)}
        for k, (q, t, raw) in enumerate(crest_.dense()):
            c = tripo.Body('yekubian_comb', 1.0).colour(raw)
            at = crest_.set_down(q)
            out[f'comb{k}'] = (at, mesh_ops.normals(at, t), c, raw)
        out.update(limbs_.clouds())
        for name, p, t, u, _ in ring_.dense():
            out[name] = (p, mesh_ops.normals(p, np.asarray(t, int)), np.zeros((len(p), 3)), u)
        p, t, raw = box_.dense()
        out['box'] = (p, mesh_ops.normals(p, t), tripo.Body('yekubian_box', 1.0).colour(raw), raw)
        _CLOUD.append(out)
    return _CLOUD[0]

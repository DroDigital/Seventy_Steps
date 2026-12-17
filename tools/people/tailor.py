"""Final fit of the investigator. Runs on the packed hand rig so an existing
Studio bake can be updated without the original high-poly export."""
from pathlib import Path
import sys
from copy import deepcopy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / 'creatures'))
import s7m
from fit import ramp
import gloves


def smooth_seams(pos, tris):
    # The atlas splits a single sleeve into many islands. Weld in bind space
    # before fitting the shoulder and calculating normals across the seams.
    points, index = np.unique(pos, axis=0, return_inverse=True)
    index = index.ravel()
    triangles = index[tris]
    a, b = triangles.ravel(), np.roll(triangles, 1, axis=1).ravel()
    count = np.maximum(1, np.bincount(a, minlength=len(points)))[:, None]
    x, y, _ = points.T
    cap = ramp(.153, .23, abs(x)) * ramp(1.33, 1.46, y) * ramp(1.635, 1.55, y)
    for _ in range(3):
        neighbours = np.zeros_like(points)
        np.add.at(neighbours, a, points[b])
        np.add.at(neighbours, b, points[a])
        points += .33 * cap[:, None] * (neighbours / (2 * count) - points)
    return points[index], index, triangles


def normals(pos, index, tris):
    # Average by area on the welded surface, then restore the UV seams.
    points = np.zeros((index.max()+1, 3))
    points[index] = pos
    a, b, c = points[tris].transpose(1, 0, 2)
    face = np.cross(b-a, c-a)
    n = np.zeros_like(points)
    for corner in tris.T:
        np.add.at(n, corner, face)
    n /= np.maximum(1e-10, np.linalg.norm(n, axis=1, keepdims=True))
    return n[index]


def shape(pos):
    x, y, z = pos.T
    width, side = abs(x), np.sign(x)
    # Ease the abrupt hollow between the lapel and sleeve, and restore the
    # deltoid volume lost when folding the source T pose into its armhole.
    sleeve = ramp(.174, .238, width) * ramp(1.20, 1.37, y) * ramp(1.625, 1.53, y)
    cap = sleeve * ramp(1.32, 1.49, y)
    chest = ramp(1.16, 1.34, y) * ramp(1.56, 1.43, y) * ramp(.235, .165, width)
    x += side * (sleeve * (.14 * (width-.258) + .005) + .008 * chest * ramp(.05, .15, width))
    z += sleeve * (.16 * z + .004) + .005 * chest * ramp(.02, .10, z)
    y += cap * (.008 + .009 * ramp(.238, .32, width))
    # Keep the coattails full at the knee, with a folded return on the back
    # and a softer line either side of the centre vent.
    drape = ramp(.39, .49, y) * ramp(.89, .52, y) * ramp(.074, .126, abs(z))
    z += np.sign(z) * drape * (.009 - .006 * np.cos(46 * x))
    x += .007 * side * drape * ramp(.025, .14, width)
    # Lift the downturned brim off the eyes. Retain the crown and tilt.
    y += .022 * ramp(1.755, 1.781, y) * ramp(1.92, 1.828, y) * ramp(.078, .145, z)


def weight(pos, bi, bw, names):
    x, y, z = pos.T
    w = np.zeros((len(pos), len(names)))
    np.add.at(w, (np.arange(len(pos))[:, None], bi), bw)
    def bone(name):
        return w[:, names.index(name)]

    # He wears the scarf close. Only the ends stand free of the lapels.
    ends = ramp(.071, .036, abs(x-.008)) * ramp(1.28, 1.35, y) * ramp(1.545, 1.44, y) * ramp(.108, .144, z)
    for joint in ['torso', 'spine']:
        source = bone(joint)
        bone('scarf')[:] += ends * source
        source *= 1 - ends
    hat = ramp(1.79, 1.834, y) + ramp(.11, .13, np.hypot(x, z)) * ramp(1.77, 1.80, y)
    head = bone('head')
    bone('hat')[:] = head * np.minimum(1, hat)
    head -= bone('hat')

    for side in 'RL':
        # Smooth the shoulder's swing in the lowered rest frame. The outer
        # sleeve keeps its roll. Neighbouring rings only share swing so a
        # raised, twisting sword arm cannot turn the lapel inside out.
        swing = [names.index('arm'+side+'~'+str(k)) for k in (1, 2, 3)]
        cap = w[:, swing].sum(1)
        available = cap + bone('clavicle'+side)
        u = np.clip((abs(x)-.159)/.135 + (1.51-y)*.95, 0, 1)
        share = ramp(.11, .24, abs(x)) * ramp(1.32, 1.46, y)
        t = 3 * ramp(.03, 1, u)
        for k, col in enumerate([names.index('clavicle'+side), *swing]):
            w[:, col] += share * (available * np.maximum(0, 1-abs(t-k)) - w[:, col])
        # Let the outer panels drape past the knee instead of bending with
        # the shins. The side seams interpolate between the front and back.
        lateral = ramp(.145, .215, abs(x))
        dress = np.maximum(lateral, ramp(.069, .131, abs(z)))
        dress *= ramp(.403, .477, y) * ramp(.848, .745, y)
        hem = ramp(.748, .575, y)
        for parent in ['leg'+side, 'knee'+side]:
            source = bone(parent)
            amount = source * dress * (.46 if parent.startswith('leg') else .93)
            source -= amount
            front = ramp(-.05, .05, z)
            for face, portion in [('Front', front), ('Back', 1-front)]:
                bone('coat'+face+side)[:] += amount * portion * (1-hem)
                bone('coat'+face+side+'Hem')[:] += amount * portion * hem

    bi = np.argsort(-w, axis=1)[:, :4]
    bw = np.take_along_axis(w, bi, axis=1)
    return bi, bw / bw.sum(1, keepdims=True)


def tailor(packed):
    meta, blob = s7m.unpack(packed)
    assert meta['id'] == 'investigator'
    bones = meta['bones']
    base = len(bones)
    assert bones[-1]['name'] == 'coatBackLHem'
    bones.extend([dict(name='scarf', parent=1, at=[.008, 1.51, .12]),
                  dict(name='hat', parent=2, at=[0, 1.824, 0])])
    names = [b['name'] for b in bones] + [f'arm{s}~{k}' for s in 'RL' for k in (1, 2, 3)]
    data = bytearray(blob)
    levels = []
    for i, layout in enumerate(meta['lods']):
        lod = s7m.lod(meta, blob, i)
        pos, index, tris = smooth_seams(lod['pos'], lod['tris'])
        shape(pos)
        bi = lod['bi']
        bi[bi >= base] += len(bones)-base
        bi, bw = weight(pos, bi, lod['bw'], names)
        fitted = deepcopy(bones)
        gloves.refit(pos, bi, bw, fitted, lod['tris'])
        n = normals(pos, index, tris)
        levels.append(pos)
        changed = np.any(pos != lod['pos'], axis=1)
        moved_faces = changed[lod['tris']].any(1)
        recalc = np.isin(index, tris[moved_faces])
        old = np.frombuffer(data, np.int8, len(pos)*4, layout['nrm']).reshape(-1,4)
        old[recalc, :3] = np.round(n[recalc] * 127).astype(np.int8)
        for key, block in [('bi', bi), ('bw', s7m.quantise_weights(bw)), ('part', bi[:, 0])]:
            np.frombuffer(data, np.uint8, block.size, layout[key])[:] = block.ravel()
    points = np.concatenate(levels)
    meta['bones'] = fitted
    meta['box'] = np.r_[points.min(0), points.max(0)].tolist()
    meta['eyes'] = [-37, 1790, 26, 1790]
    for layout, pos in zip(meta['lods'], levels):
        np.frombuffer(data, '<i2', pos.size, layout['pos'])[:] = s7m.quantise_positions(pos, meta['box']).ravel()
    out = s7m.Blob()
    out.add(np.frombuffer(data, np.uint8))
    return s7m.pack(meta, out)


if __name__ == '__main__':
    source, dest = map(Path, sys.argv[1:])
    dest.write_bytes(tailor(source.read_bytes()))

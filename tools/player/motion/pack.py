"""Packs the source motion (CREDITS.md) into sources.npz: for each clip its rate and, on each of its own frames, where the bones that matter are and how they are turned from the
rest pose, in the figure's axes (y up, +z ahead, his right at -x), in the clip's world.

    node decode.mjs <raw dir> <clip.glb> ...        # each clip's local transforms, sampled at its own rate
    python3 -I pack.py <raw dir> [name ...]         # the clips named (or those sources.npz already holds), into sources.npz

Positions are whole fifths of a millimetre, turns whole parts of 32767; a clip's last frame is its first again where it is a loop.
"""
import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'sources.npz')
SIDED = ['clavicle', 'upperarm', 'lowerarm', 'hand', 'index_01', 'middle_01', 'pinky_01', 'thigh', 'calf', 'foot', 'ball']
BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'] + [f'{b}_{s}' for b in SIDED for s in 'rl']
METRE = 5000.0
ALIAS = {'Head': 'head'}


def quat_mats(q):
    x, y, z, w = [q[..., i] for i in range(4)]
    return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], -1),
                     np.stack([2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], -1),
                     np.stack([2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1)], -2)


def mat_quats(m):
    from scipy.spatial.transform import Rotation
    return Rotation.from_matrix(m.reshape(-1, 3, 3)).as_quat()[:, [3, 0, 1, 2]].reshape(m.shape[:-2] + (4,))


def world(raw, name):
    j = json.load(open(os.path.join(raw, name + '.json')))
    bones = [ALIAS.get(b, b) for b in j['bones']]
    a = np.fromfile(os.path.join(raw, name + '.f32'), np.float32).reshape(j['frames'], len(bones), 10).astype(float)
    R, P = np.zeros(a.shape[:2] + (3, 3)), np.zeros(a.shape[:2] + (3,))
    local = quat_mats(a[..., 3:7])
    for b, p in enumerate(j['parent']):
        R[:, b] = local[:, b] if p < 0 else R[:, p] @ local[:, b]
        P[:, b] = a[:, b, :3] if p < 0 else P[:, p] + np.einsum('nij,nj->ni', R[:, p], a[:, b, :3])
    at = [bones.index(b) for b in BONES]
    return j['fps'], P[:, at], R[:, at]


if __name__ == '__main__':
    raw, names = sys.argv[1], sys.argv[2:]
    names = names or sorted({k.split(':')[0] for k in np.load(OUT).files} - {'rest'})
    _, P0, R0 = world(raw, 'rest-pose')
    out = {'rest:p': np.round(P0[0] * METRE).astype(np.int16)}
    for n in names:
        fps, P, R = world(raw, n)
        q = mat_quats(R @ np.swapaxes(R0[:1], -1, -2))
        flip = np.cumprod(np.concatenate([np.ones((1, len(BONES))), np.where((q[1:] * q[:-1]).sum(-1) < 0, -1.0, 1.0)]), axis=0)
        out[n + ':fps'] = np.int16(fps)
        out[n + ':p'] = np.round(P * METRE).astype(np.int16)
        out[n + ':q'] = np.round(q * flip[..., None] * 32767).astype(np.int16)
        assert np.abs(P).max() * METRE < 32767, n
    np.savez_compressed(OUT, **out)
    print(len(names), 'clips,', os.path.getsize(OUT) // 1024, 'KB')

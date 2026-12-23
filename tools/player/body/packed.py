"""The body as the game reads it (src/render/playerBody.ts): the creatures' container (tools/creatures/s7m.py) with what this one has more of: each bone's turn
in the bind, the columns his coat hangs by, a page of forms and one of sheen beside the colours."""
import os

import numpy as np

import bindpose as R
import gloves as G
import pieces as Q
import skirt

DEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'public', 'people', 'investigator.s7m')
PARENT = {'body': None, 'torso': 'body', 'chest': 'torso', 'head': 'chest', 'hat': 'head', 'scarf0': 'chest', 'scarf1': 'scarf0', **{n: 'torso' for n in Q.HUNG}}


def bones(nodes):
    """[(name, parent's index, place, turn (x, y, z, w))] in the order the shares name them."""
    from frame import JOINTS, mat_to_quat
    bind, rest = R.bind(), []
    at = {n: bind[n] for n in bind}
    for side, sign in R.SIDES:
        arm = bind['arm' + side]
        for n in ('shoulder', 'upper'):
            at[n + side], PARENT[n + side] = arm, 'clav' + side
        at['forearm' + side], PARENT['forearm' + side] = bind['elbow' + side], 'elbow' + side
        for n, parent, place in G.joints(side):
            m = bind['hand' + side].copy()
            m[:3, 3] = R.place(bind['hand' + side], place[None])[0]
            at[n], PARENT[n] = m, parent or 'hand' + side
        for c in range(7):
            for k in range(4):
                m = np.eye(4)
                m[:3, 3] = nodes[side][c, k]
                at[f'coat{side}{c}{k}'], PARENT[f'coat{side}{c}{k}'] = m, f'coat{side}{c}{k - 1}' if k else 'body'
    move = lambda p: np.array([[1, 0, 0, p[0]], [0, 1, 0, p[1]], [0, 0, 1, p[2]], [0, 0, 0, 1.0]])
    at['hat'], at['scarf0'], at['scarf1'] = move((0.0, 1.775, 0.045)), move((0.018, 1.445, 0.105)), move((0.018, 1.315, 0.135))
    for n in Q.HUNG:
        at[n] = nodes[n]
    index = {n: i for i, n in enumerate(Q.NAMES)}
    for n in Q.NAMES:
        parent = PARENT[n] if n in PARENT else JOINTS[n][0]
        q = mat_to_quat(at[n][:3, :3])
        rest.append({'name': n, 'parent': -1 if parent is None else index[parent], 'at': [round(float(v), 5) for v in at[n][:3, 3]], 'turn': [round(float(v), 6) for v in (q[1], q[2], q[3], q[0])]})
    return rest


def write(lods, nodes, out):
    import s7m
    z = np.load(os.path.join(out, 'pages.npz'))
    lo, hi = np.min([l['pos'].min(0) for l in lods], 0), np.max([l['pos'].max(0) for l in lods], 0)
    box = [float(v) for v in np.r_[lo, hi]]
    blob = s7m.Blob()
    meta = {'id': 'investigator', 'plan': 'player', 'height': float(hi[1]), 'radius': 0.5, 'box': box, 'bones': bones(nodes), 'clips': [],
            'lods': [s7m.mesh_block(blob, l, box) for l in lods]}
    page = s7m.page_block(blob, 'base', z['palette'], z['texels'])
    size = z['normal'].shape[0]
    half = z['sheen'][..., 0].reshape(size // 2, 2, size // 2, 2).mean((1, 3)).round().astype(np.uint8)
    meta['pages'] = [page]
    meta['maps'] = {'form': {'size': size, 'at': blob.add(z['normal'])}, 'sheen': {'size': size // 2, 'at': blob.add(half)}}
    meta['coat'] = {s: [[[round(float(v), 4) for v in p] for p in column] for column in nodes[s]] for s in 'RL'}
    meta['eyes'] = [int(v) for v in EYES]
    data = s7m.pack(meta, blob)
    with open(DEST, 'wb') as f:
        f.write(data)
    print('wrote', os.path.normpath(DEST), len(data), 'bytes;', len(meta['bones']), 'bones;', [l['tris'] for l in meta['lods']])


EYES = (-43, 1737, 27, 1737)  # millimetres: where his eyes are in the bind (measured on the painted head)

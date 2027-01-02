"""
How real people keep still (2026-12-26, src/render/film/filmMotion.ts): what goes on in the back, the ribs, the neck, the shoulders and the arms of somebody who sits, waits, listens or
stands about, taken from recordings of people, as turns away from the way each of them held themselves. The films lay it over the poses of their own people.

The recordings are the CMU Graphics Lab Motion Capture Database's (mocap.cs.cmu.edu: free for all uses, and may be part of what is sold), in B. Hahne's conversion to BVH:

    git clone --depth 1 --filter=blob:none --sparse https://github.com/una-dinosauria/cmu-mocap <there>     (and `git sparse-checkout set` the files named in CLIPS)
    python3 -I tools/film/motion.py <there> [out]

writes public/film/motion.bin: 'MOVE', the length of a JSON header, the header, and then every clip's channels frame after frame, 16 bits each.
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation as R

RATE = 15  # frames a second kept: nothing in it is quicker than some four times a second
UNIT = 1 / 16384  # radians (or metres) to a step
LEG = 0.9  # metres: the leg the hips' own going is measured by
# what is taken from where, seconds from and to: nobody walks in it
CLIPS = {
    'listens': ('018/18_08', 0.6, 16.4),  # two people talk: he listens, and explains with his hands
    'old': ('137/137_32', 0.6, 24.0),  # an old man waits
    'idles': ('140/140_06', 0.6, 29.4),  # somebody stands about
    'sits': ('114/114_05', 0.4, 12.0),  # somebody sits in a chair
}
JOINTS = ['body', 'torso', 'chest', 'head', 'clavR', 'clavL', 'armR', 'armL', 'elbowR', 'elbowL']


def bvh(path):
    head, motion = path.read_text().split('MOTION')
    names, offsets, channels, stack, now = [], [], [], [], -1
    for line in head.splitlines():
        w = line.split()
        if not w:
            continue
        if w[0] in ('ROOT', 'JOINT'):
            names.append(w[1])
            offsets.append(None)
            channels.append([])
            now = len(names) - 1
        elif w[0] == 'End':
            now = -2
        elif w[0] == '{':
            stack.append(now)
        elif w[0] == '}':
            stack.pop()
        elif w[0] == 'OFFSET' and stack[-1] >= 0:
            offsets[stack[-1]] = [float(x) for x in w[1:4]]
        elif w[0] == 'CHANNELS':
            channels[stack[-1]] = w[2:]
    lines = motion.strip().splitlines()
    n, step = int(lines[0].split()[1]), float(lines[1].split()[-1])
    data = np.array([[float(x) for x in line.split()] for line in lines[3:2 + n]])  # (the first is a T-pose put before them all)
    turns, at, c = {}, None, 0
    for i, name in enumerate(names):
        kinds = channels[i]
        d = data[:, c:c + len(kinds)]
        c += len(kinds)
        r = [j for j, x in enumerate(kinds) if x.endswith('rotation')]
        if i == 0:
            at = d[:, [kinds.index(f'{a}position') for a in 'XYZ']]
        turns[name] = R.from_euler(''.join(kinds[j][0] for j in r).upper(), d[:, r], degrees=True)
    leg = sum(np.linalg.norm(offsets[names.index(x)]) for x in ('LeftLeg', 'LeftFoot'))
    return turns, at * LEG / leg, step


def mean(r):
    return r.mean()


def away(r):
    """Turns away from the mean one, in the frame of what the joint hangs from: laid before whatever a pose has."""
    return (r * mean(r).inv()).as_rotvec()


def clip(there, name, start, end):
    turns, at, step = bvh(there / 'data' / f'{name}.bvh')
    a, b = int(start / step), int(end / step)
    t = {k: v[a:b] for k, v in turns.items()}
    at = at[a:b]
    # facing +z whatever way they stood in the room
    face = mean(t['Hips']).as_matrix() @ [0, 0, 1]
    home = R.from_euler('y', -np.arctan2(face[0], face[2]))
    hips = home * t['Hips']
    spine = t['LowerBack'] * t['Spine']
    neck = t['Neck'] * t['Neck1'] * t['Head']
    hang = {'R': R.from_euler('z', 90, degrees=True), 'L': R.from_euler('z', -90, degrees=True)}  # (their arms are held out at rest, ours hang)
    parts = {'body': away(hips), 'torso': away(spine), 'chest': away(t['Spine1']), 'head': away(neck)}
    for side, long in (('R', 'Right'), ('L', 'Left')):
        parts[f'clav{side}'] = away(t[f'{long}Shoulder'])
        parts[f'arm{side}'] = away(t[f'{long}Arm'])
        parts[f'elbow{side}'] = away(hang[side] * t[f'{long}ForeArm'] * hang[side].inv())
    going = home.apply(at - at.mean(0))
    rows = np.concatenate([going] + [parts[j] for j in JOINTS], 1)
    rows = gaussian_filter1d(rows, 0.045 / step, axis=0)  # (a marker's jitter is not theirs)
    rows = rows[::max(1, round(1 / RATE / step))]
    # its end goes over into its beginning, so that it can go round
    over = int(1.6 * RATE)
    k = np.linspace(0, 1, over)[:, None]
    k = k * k * (3 - 2 * k)
    rows[:over] = rows[-over:] * (1 - k) + rows[:over] * k
    rows = rows[:-over]
    return rows - rows.mean(0)


def main():
    there = Path(sys.argv[1])
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parents[2] / 'public' / 'film'
    body, heads = b'', []
    for name, (file, start, end) in CLIPS.items():
        rows = clip(there, file, start, end)
        body += np.clip(np.round(rows / UNIT), -32767, 32767).astype('<i2').tobytes()
        heads.append({'name': name, 'frames': len(rows)})
        far = np.degrees(np.abs(rows[:, 3:]).max(0)).reshape(-1, 3).max(1)
        print(name, len(rows), 'frames', f'{len(rows) / RATE:.1f} s', 'hips', np.round(np.abs(rows[:, :3]).max(0), 3), dict(zip(JOINTS, np.round(far, 1))))
    header = json.dumps({'rate': RATE, 'unit': UNIT, 'joints': JOINTS, 'clips': heads}, separators=(',', ':')).encode()
    header += b' ' * (-len(header) % 4)
    (out / 'motion.bin').write_bytes(b'MOVE' + struct.pack('<I', len(header)) + header + body)
    print('motion.bin', 8 + len(header) + len(body), 'bytes')


main()

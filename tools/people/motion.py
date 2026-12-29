"""
A recorded person's movement, carried onto the people's own rig and kept as a small file the acts can play (2026-12-29; docs/TOOLS.md).

    python3 -I tools/people/motion.py <clips.json> [--only name,name] --raw <folder> [--out <folder>] [--show]

`tools/people/motions.json` says which clips are made: from which file of which source, which seconds of it, for which rig time, and what it is credited to. The files
themselves are never committed: `--raw` is the folder they were fetched into (the head of the json says from where). It reads
    .bvh   (100STYLE; CMU's in the same form), y up, centimetres
    .glb   (a motion made from words by Tripo: a bare skeleton with one animation)
    .fbx   (Microsoft Rocketbox: Blender's bpy reads it)
and writes src/render/personActs/motion/<name>.ts: the hips, the chest, the head, the wrists and elbows, the knees and ankles, fifteen times a second, as whole numbers.

How it is carried over. Every joint is read as its turn from the source's own rest (a body that stands straight and looks ahead), in the figure's frame: x to its left, y up, z
ahead, the origin on the ground between the feet, the way it faces taken out. A source has four to six joints from hips to neck and ours has two, so our chest takes the line from the
small of the back to the neck and the turn of the shoulders about it: the shoulders come out where they were. Lengths go by the leg (the hips) and by the arm (the wrists, from their
own shoulder), so a tall man's sway is a short woman's. What shakes faster than a body can is noise and is taken out (`cut`, in turns a second, forward and back so that nothing comes late).
Feet are not taken as angles: only where the ankles are, and an act nails them there or steps with them (limbs.ts legTo, tread.ts).
"""

import argparse
import base64
import json
import struct
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfiltfilt
from scipy.spatial.transform import Rotation as R

ROOT = Path(__file__).resolve().parents[2]
RATE = 15  # samples a second that are kept
# Our rig, in metres before a figure's own scale (src/render/npcFigures.ts): what the lengths are carried to.
LEG = 0.81  # hip joint to ankle
ANKLE = 0.07  # and the ankle over the sole
ARM = 0.58  # shoulder to wrist

# What each part is called by each source, the first that is there.
PARTS = {
    'hips': ['Hips', 'Bip01 Pelvis'],
    'spine': ['Spine1', 'Chest', 'Bip01 Spine'],
    'chest': ['Chest4', 'Bip01 Spine2', 'Chest'],
    'neck': ['Neck1', 'Neck', 'Bip01 Neck'],
    'head': ['Head', 'Bip01 Head'],
    'shoulderR': ['RightArm', 'RightShoulder', 'Bip01 R UpperArm'],
    'elbowR': ['RightForeArm', 'RightElbow', 'Bip01 R Forearm'],
    'wristR': ['RightHand', 'RightWrist', 'Bip01 R Hand'],
    'shoulderL': ['LeftArm', 'LeftShoulder', 'Bip01 L UpperArm'],
    'elbowL': ['LeftForeArm', 'LeftElbow', 'Bip01 L Forearm'],
    'wristL': ['LeftHand', 'LeftWrist', 'Bip01 L Hand'],
    'hipR': ['RightLeg', 'RightHip', 'Bip01 R Thigh'],
    'kneeR': ['RightShin', 'RightKnee', 'Bip01 R Calf'],
    'ankleR': ['RightFoot', 'RightAnkle', 'Bip01 R Foot'],
    'hipL': ['LeftLeg', 'LeftHip', 'Bip01 L Thigh'],
    'kneeL': ['LeftShin', 'LeftKnee', 'Bip01 L Calf'],
    'ankleL': ['LeftFoot', 'LeftAnkle', 'Bip01 L Foot'],
}


def chain(names, parent, local, turn):
    """World places and turns from each joint's own: [frame, joint]."""
    places = np.zeros(local.shape)
    turns = []
    for i in range(len(names)):
        q = R.from_quat(turn[:, i])
        p = parent[i]
        if p < 0:
            turns.append(q)
            places[:, i] = local[:, i]
        else:
            turns.append(turns[p] * q)
            places[:, i] = places[:, p] + turns[p].apply(local[:, i])
    return places, turns


def read_glb(path):
    raw = path.read_bytes()
    size = struct.unpack('<I', raw[12:16])[0]
    doc = json.loads(raw[20:20 + size])
    data = raw[28 + size:]

    def accessor(i):
        a = doc['accessors'][i]
        view = doc['bufferViews'][a['bufferView']]
        k = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(data, '<f4', a['count'] * k, view.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k).astype(float)

    nodes = doc['nodes']
    parent = [-1] * len(nodes)
    for i, node in enumerate(nodes):
        for child in node.get('children', []):
            parent[child] = i
    clip = doc['animations'][0]
    times = max((accessor(s['input'])[:, 0] for s in clip['samplers']), key=len)
    rest = np.array([n.get('translation', [0, 0, 0]) for n in nodes], float)
    local = np.repeat(rest[None], len(times), 0)
    turn = np.zeros((len(times), len(nodes), 4))
    turn[..., 3] = 1
    for channel in clip['channels']:
        values = accessor(clip['samplers'][channel['sampler']]['output'])
        into = {'translation': local, 'rotation': turn}.get(channel['target']['path'])
        if into is not None and len(values) == len(times):
            into[:, channel['target']['node']] = values
    names = [n['name'] for n in nodes]
    places, turns = chain(names, parent, local, turn)
    return names, places, turns, (len(times) - 1) / (times[-1] - times[0])


def read_bvh(path):
    lines = path.read_text().split('\n')
    names, parent, offset, channels, line = [], [], [], [], []
    at = 0
    while not lines[at].startswith('MOTION'):
        w = lines[at].split()
        at += 1
        if not w:
            continue
        if w[0] in ('ROOT', 'JOINT', 'End'):
            names.append(w[1].split(':')[-1] if w[0] != 'End' else f'{names[line[-1]]} end')
            parent.append(line[-1] if line else -1)
            offset.append([0.0, 0.0, 0.0])
            channels.append([])
            line.append(len(names) - 1)
        elif w[0] == '}':
            line.pop()
        elif w[0] == 'OFFSET':
            offset[line[-1]] = [float(x) for x in w[1:4]]
        elif w[0] == 'CHANNELS':
            channels[line[-1]] = w[2:]
    frames = int(lines[at + 1].split()[1])
    seconds = float(lines[at + 2].split()[2])
    data = np.array([[float(x) for x in row.split()] for row in lines[at + 3:at + 3 + frames]])
    local = np.repeat(np.array(offset)[None], frames, 0)
    turn = np.zeros((frames, len(names), 4))
    turn[..., 3] = 1
    c = 0
    for i, own in enumerate(channels):
        if not own:
            continue
        rows = data[:, c:c + len(own)]
        c += len(own)
        places = [k for k, x in enumerate(own) if 'position' in x]
        if i == 0 and places:
            local[:, i] = rows[:, places]
        spins = [k for k, x in enumerate(own) if 'rotation' in x]
        turn[:, i] = R.from_euler(''.join(own[k][0] for k in spins).upper(), rows[:, spins], degrees=True).as_quat()
    places, turns = chain(names, parent, local * 0.01, turn)
    return names, places, turns, 1 / seconds


IN_BLENDER = '''
import bpy, sys, numpy as np
source, out = sys.argv[-2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source)
rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
scene = bpy.context.scene
first, last = map(int, rig.animation_data.action.frame_range)
names = [b.name for b in rig.data.bones if b.name.startswith('Bip01')]
rest = np.array([rig.matrix_world @ rig.data.bones[n].matrix_local for n in names])
rows = []
for f in range(first, last + 1):
    scene.frame_set(f)
    rows.append([rig.matrix_world @ rig.pose.bones[n].matrix for n in names])
np.savez(out, names=names, rest=rest, rows=np.array(rows), hz=scene.render.fps)
'''


def read_fbx(path):
    with tempfile.TemporaryDirectory() as folder:
        script, out = Path(folder) / 'read.py', Path(folder) / 'out.npz'
        script.write_text(IN_BLENDER)
        subprocess.run([sys.executable, '-I', str(script), str(path), str(out)], check=True, stdout=subprocess.DEVNULL)
        kept = np.load(out)
    ours = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)  # Blender's z up, looking at -y, into y up, looking at +z
    names, rest, rows = [str(n) for n in kept['names']], kept['rest'], kept['rows']

    def bare(m):
        return m / np.linalg.norm(m, axis=-2, keepdims=True)

    turns = [R.from_matrix(ours @ bare(rows[:, i, :3, :3]) @ np.linalg.inv(bare(rest[i, :3, :3])) @ ours.T) for i in range(len(names))]
    return names, rows[:, :, :3, 3] @ ours.T, turns, float(kept['hz'])


READERS = {'.bvh': read_bvh, '.glb': read_glb, '.fbx': read_fbx}


def smooth(x, hz, cut):
    """What is slower than `cut` turns a second, without a delay."""
    return sosfiltfilt(butter(2, min(0.99, cut / (hz / 2)), output='sos'), x, axis=0, padlen=min(len(x) - 1, 3 * int(hz)))


def carry(clip, raw):
    """One clip as {name: [frames, 3]} at RATE samples a second."""
    names, places, turns, hz = READERS[Path(clip['file']).suffix](raw / clip['file'])
    index = {part: next(names.index(n) for n in called if n in names) for part, called in PARTS.items()}
    # 'Chest' is the small of the back to one source and the ribs to another: the higher one of two is the ribs.
    first, last = int(clip['from'] * hz), int(clip['to'] * hz) + 1

    def at(part):
        return places[first:last, index[part]]

    def turned(part):
        return turns[index[part]][first:last]

    # The way it faces, over the clip (or the first moment of it), and the ground between its feet, are taken out.
    across = at('hipL') - at('hipR')
    mean = across[:max(1, int(hz * clip['faces']))].mean(0) if 'faces' in clip else across.mean(0)
    yaw = np.arctan2(-mean[2], mean[0]) + np.radians(clip.get('turned', 0))
    straight = R.from_euler('y', -yaw)
    feet = (at('ankleR') + at('ankleL')) / 2
    middle = (feet[:max(1, int(hz * 0.5))] if clip.get('stands', 'mean') == 'first' else feet).mean(0)
    middle[1] = min(places[:, index[f'ankle{side}'], 1].min() for side in 'RL')  # the lowest an ankle is in the whole of it: standing

    leg = np.linalg.norm(at('hipR') - at('kneeR'), axis=1).mean() + np.linalg.norm(at('kneeR') - at('ankleR'), axis=1).mean()
    arm = np.linalg.norm(at('shoulderR') - at('elbowR'), axis=1).mean() + np.linalg.norm(at('elbowR') - at('wristR'), axis=1).mean()
    up = LEG / leg

    def placed(part):
        return straight.apply(at(part) - middle)

    def on_ours(part):
        return placed(part) * up + [0, ANKLE, 0]

    # (The hips' own turn is read from a rest that looks ahead: once the facing is out of it, what is left is lean, roll and how far they have turned since.)
    hips = straight * turned('hips')
    back = (placed('neck') - placed('spine'))
    y = back / np.linalg.norm(back, axis=1, keepdims=True)
    x = (straight * turned('chest')).apply([1, 0, 0])
    x -= (x * y).sum(1, keepdims=True) * y
    x /= np.linalg.norm(x, axis=1, keepdims=True)
    chest = R.from_matrix(np.stack([x, y, np.cross(x, y)], -1))
    head = straight * turned('head')

    def angles(q):
        a = q.as_euler('YXZ')
        return np.unwrap(a, axis=0)[:, [1, 0, 2]]  # x, y, z of a three.js Euler of the order YXZ

    out = {'hips': (on_ours('hipR') + on_ours('hipL')) / 2, 'lean': angles(hips), 'chest': angles(hips.inv() * chest), 'head': angles(chest.inv() * head)}
    for side in 'RL':
        shoulder, elbow, wrist = placed(f'shoulder{side}'), placed(f'elbow{side}'), placed(f'wrist{side}')
        out[f'wrist{side}'] = chest.inv().apply(wrist - shoulder) * (ARM / arm)
        way = (wrist - shoulder) / np.linalg.norm(wrist - shoulder, axis=1, keepdims=True)
        off = elbow - shoulder
        off -= (off * way).sum(1, keepdims=True) * way
        out[f'elbow{side}'] = chest.inv().apply(off) * (ARM / arm)
        out[f'knee{side}'] = on_ours(f'knee{side}')
        out[f'ankle{side}'] = on_ours(f'ankle{side}')
    cut = clip.get('cut', 5)
    count = int(round((last - first - 1) / hz * RATE)) + 1
    when = np.linspace(0, last - first - 1, count)
    for name, values in out.items():
        soft = smooth(values, hz, cut)
        out[name] = np.stack([np.interp(when, np.arange(len(soft)), soft[:, k]) for k in range(3)], 1)
    return out


def write(folder, name, clip, source, parts):
    """The clip as a file of the game: whole numbers, a tenth of a millimetre or a ten-thousandth of a radian each."""
    order = list(parts)
    table = np.concatenate([parts[p] for p in order], 1)
    whole = np.clip(np.round(table * 1e4), -32767, 32767).astype('<i2')
    text = base64.b64encode(whole.tobytes()).decode()
    said = clip['what']
    body = f'''/**
 * {said}
 * From: {source['title']} ({source['url']}), {clip['file']}, seconds {clip['from']} to {clip['to']}. {source['credit']}
 * Licence: {source['licence']}.
 * Carried to the people's rig by tools/people/motion.py; written by it, never by hand.
 */

import type {{ Recorded }} from '../take';

export const {clip.get('as', name)}: Recorded = {{
  hz: {RATE},
  frames: {len(table)},
  parts: {json.dumps(order).replace('"', "'")},
  data: '{text}',
}};
'''
    path = folder / f'{name}.ts'
    path.write_text(body)
    print(f'{path.name}: {len(table)} samples, {len(body) / 1024:.0f} kB')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('clips', type=Path)
    p.add_argument('--raw', type=Path, required=True)
    p.add_argument('--out', type=Path, default=ROOT / 'src/render/personActs/motion')
    p.add_argument('--only')
    p.add_argument('--show', action='store_true')
    a = p.parse_args()
    doc = json.loads(a.clips.read_text())
    for name, clip in doc['clips'].items():
        if a.only and name not in a.only.split(','):
            continue
        parts = carry(clip, a.raw)
        if a.show:
            for part, v in parts.items():
                print(f'  {part:8} middle {np.round(v.mean(0), 2)} least {np.round(v.min(0), 2)} most {np.round(v.max(0), 2)}')
        write(a.out, name, clip, doc['sources'][clip['source']], parts)


main()

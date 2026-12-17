"""Anatomical landmarks measured on the first investigator's two leather gloves."""
import numpy as np

# Palm frame in the Studio T pose. Thumb points forward, index through little run back.
FINGERS = ('index', 'middle', 'ring', 'little')
START = .418
KNUCKLES = np.array([START, .438, .454])
THUMB = np.array([.388, .405])


def palm(side, d, y, z):
    sign = 1 if side == 'L' else -1
    return np.stack([sign*(.033+(y-.804)*1.58), -.054+(z-.006)*1.42, .043+(d-START)*1.68], -1)


def joints(rig):
    original = rig['joints']
    out = list(original)
    for side in 'RL':
        wrist = next(i for i,b in enumerate(original) if b['name']=='hand'+side)
        for k,name in enumerate((*FINGERS, 'thumb')):
            parent = wrist
            for i,d in enumerate(THUMB if k==4 else KNUCKLES):
                if k==4:
                    pivot = palm(side, d, .793-.01*i, .03+.014*i)
                else:
                    pivot = palm(side, d, .804-.003*i, .029-.015*k)
                at = (pivot+original[wrist]['at']).tolist()
                out.append(dict(name=f'{name}{side}{i}',parent=parent,at=at))
                parent = len(out)-1
    return out


def place(side, p, out, w, fit, ramp):
    sign = 1 if side == 'L' else -1
    x,y,z = p.T
    d = sign*x
    at = fit.j['hand'+side]
    # Turn the palm to meet the existing item axis. Blend across the cuff, before the knuckles.
    mix = ramp(.357,.389,d)
    out += mix[:,None]*(at+palm(side,d,y,z)-out)
    base = fit.names.index('hand'+side)
    thumb = ramp(.021,.038,z)*ramp(.818,.783,y)
    bands = np.clip((.029-z)/.015,0,3)
    for k,name in enumerate((*FINGERS,'thumb')):
        owner = thumb if k==4 else (1-thumb)*np.maximum(0,1-abs(bands-k))
        chain = THUMB if k==4 else KNUCKLES
        last = base
        for i,joint in enumerate(chain):
            index = fit.names.index(f'{name}{side}{i}')
            share = owner*ramp(joint-.009,joint+.009,d)
            w[:,last] -= share
            w[:,index] += share
            last = index


def refit(pos, bi, bw, bones, tris):
    """Align the curled right glove with the handle in tools/player/grip.py."""
    index = {b['name']: i for i, b in enumerate(bones)}
    # The source web carries the thumb influence down the whole outside
    # edge of the index. Beyond the thumb tip these vertices move with
    # the index, otherwise they form a spike when the fingers close.
    for side in 'RL':
        z = pos[:, 2] - bones[index['hand'+side]]['at'][2]
        tip = (bi == index['thumb'+side+'1']) & (z[:, None] > .054)
        ray = np.clip((z - .043) / .030, 0, 2)
        bi[tip] = (index['index'+side+'0'] + np.rint(ray[tip.nonzero()[0]])).astype(int)
    wrist = np.array(bones[index['handR']]['at'])
    # Rotate the line from little to index onto the weapon, keeping each
    # finger's pivot and all of its vertices in the same frame.
    angle = np.radians(130.)
    c, s = np.cos(angle), np.sin(angle)
    turn = np.array([[1., 0, 0], [0, c, -s], [0, s, c]])
    channel = wrist + [.001, -.054, .018]
    centre = wrist + [.012, -.074, 0]
    first, last = index['palmR'], index['thumbR1']
    for b in bones[first + 1:last + 1]:
        b['at'] = (centre + turn @ (b['at'] - channel)).tolist()
    share = (bw * ((bi >= first) & (bi <= last))).sum(1)
    # Ease the web of leather between the refitted palm and fixed cuff,
    # solving across UV seams. Keep the knuckles and thumb in their new pose.
    cuff = np.isin(bi[:, 0], [first, index['handR'], index['forearmRollR']])
    softness = cuff * np.clip((.045 - abs(pos[:, 1] - wrist[1])) / .026, 0, 1)
    softness *= (share > .01) | (pos[:, 1] < wrist[1] + .014)
    pos += share[:, None] * (centre + (pos - channel) @ turn.T - pos)
    points, src, inv = np.unique(pos, axis=0, return_index=True, return_inverse=True)
    t = inv.ravel()[tris]
    a, b = t.ravel(), np.roll(t, 1, axis=1).ravel()
    count = np.maximum(1, np.bincount(np.r_[a, b], minlength=len(points)))[:, None]
    for _ in range(4):
        neighbours = np.zeros_like(points)
        np.add.at(neighbours, a, points[b])
        np.add.at(neighbours, b, points[a])
        points += .55 * softness[src, None] * (neighbours / count - points)
    pos[:] = points[inv.ravel()]

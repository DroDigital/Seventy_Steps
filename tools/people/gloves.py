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

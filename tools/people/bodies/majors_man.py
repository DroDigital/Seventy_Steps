"""
The Major's man (docs/those_who_wait/clapham_lee.md): a hulk in a private's greatcoat, his head sunk in the collar. He is laid out as the fifteen are, but for three things: what hung in strings
at his ears is cut away; the collar stands on his shoulders and not on his head, which turns within it; and the coat hangs as cloth does (src/data/bodyJoints.ts), for it is closed down to the
shins, and he takes half a step in it.
"""
import numpy as np

EYES = None  # his lids are down as he came: nobody is looked at by him
HANDS = ((8, -44, 68), (-8, -46, 68))
LIMITS = (11000, 5000, 2000)


def takes(kit, said):
    take = kit.take(said['selected'], said['sha256'], 'majors_man')
    x, y, z = (take.mid / kit.TALL).T
    strings = (y > 0.876) & (y < 0.905) & (np.abs(x) > 0.043) & (np.abs(x) < 0.06) & (z > np.where(y < 0.895, 0.03, -0.01))
    return [take.only(~strings)]


def laid(kit, rig, takes):
    from body import as_the_fifteen
    fifteen = as_the_fifteen(rig, takes, {})
    shares_of = kit.Shares(rig.bound, 1).names
    number = {n: i for i, n in enumerate(shares_of)}
    sleeves = [i for n, i in number.items() if n.startswith(('arm', 'elbow', 'hand'))]

    def place(P, which):
        out, joints, four = fifteen(P, which)
        x, y, z = (P / kit.TALL).T
        shares = kit.Shares(rig.bound, len(P))
        np.add.at(shares.w, (np.arange(len(P))[:, None], joints), four)
        arm = shares.w[:, sleeves].sum(1) > 0
        # the collar
        skull = (x / 0.062) ** 2 + ((z - 0.03) / np.where(z > 0.03, 0.095, 0.07)) ** 2 < 1
        stands = ~arm & ~skull & (out[:, 1] > 1.5)
        shares.w[stands] = 0
        shares.put('torso', stands * 1.0)
        # the coat, and what closes it below between itself and the legs
        u, h, v = out.T
        round_ = np.hypot(u / 0.29, (v - 0.01) / 0.21)
        coat = ~arm & (h < 1.0) & ((h > 0.47) | ((h > 0.3) & (round_ > 0.83)))  # (within it the legs go up to 0.48 and are closed there)
        # where the one goes over into the other, in the dark of the coat, both are drawn in from its wall: a point that hangs half on a knee is never of what one sees
        high = h + 0.07 * ((np.abs(u) < 0.06) & (v < -0.1))  # (behind, where the coat is slit, it begins lower)
        far = np.hypot(u / 0.292, (v - 0.022) / 0.222)
        dark = (~arm & (round_ < 0.83)) * (kit.ramp(0.36, 0.42, high) * kit.ramp(0.6, 0.53, h))
        near = 1 - dark * (1 - np.minimum(1, 0.69 / np.maximum(far, 1e-6)))
        out[:, 0] *= near
        out[:, 2] = 0.022 + (out[:, 2] - 0.022) * near
        # and the shins' upper ends, which nobody sees, go with the thighs: where the finished mesh has a point between coat and leg, no knee pulls at the coat
        up = ~arm & ~coat & (h < 1.0)
        for side in 'RL':
            knee, leg = number[f'knee{side}'], number[f'leg{side}']
            goes = shares.w[:, knee] * up * kit.ramp(0.36, 0.42, high)
            shares.w[:, knee] -= goes
            shares.w[:, leg] += goes
        shares.w[coat] = 0
        before = shares.w.copy()
        kit.cloth_shares(shares, rig, out, coat * 1.0)
        over = kit.ramp(0.9, 1.0, h) * coat  # at the belt it goes over into the trunk
        shares.w = np.where(coat[:, None], shares.w * (1 - over)[:, None], before)
        shares.put('torso', over)
        return (out, *shares.four())
    return place

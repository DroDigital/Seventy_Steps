"""
Major Sir Eric Moreland Clapham-Lee (docs/those_who_wait/clapham_lee.md): an officer's own service dress, whose head has been taken off at the silk scarf, and a wax head let into it, a
finger's breadth too far forward. The wax and its cap are one piece and move as one; the scarf stays with the shoulders for the most part, because nothing holds the two together but the scarf.
"""
import numpy as np

EYES = None  # of painted glass: they never close
HANDS = ((6, -60, 66), (-6, -60, 66))
WAX = 0.36  # metres the head is high, from the foot of its neck to the top of its cap
CHIN = 0.27  # of that
FORWARD = 0.014
NECK = 0.13  # and what is below this is left away: it would stand in the collar, and the scarf be taken for it
LIMITS = (12000, 5200, 2100)
RIM = ([0, 45, 90, 180], [0.875, 0.890, 0.9005, 0.911])  # the scarf's upper edge in the take: degrees from the middle of the front, height of a whole man
SET = np.array([0, 0.878, 0.004])  # where its chin's height and its neck's middle come in the take, of a whole man (the nearer of two takes tells whose a point is)


def takes(kit, said):
    n = kit.TALL
    body = kit.take(said['selected'], said['sha256'], 'clapham_lee')
    (head, sha), = said['more'].items()
    wax = kit.take(head, sha, 'clapham_lee_head')
    x, y, z = (body.mid / n).T
    about = np.degrees(np.abs(np.arctan2(x - np.median(x[y > 0.9]), z + 0.008)))
    body = body.only(~((np.abs(x) < 0.1) & (y > np.interp(about, *RIM))))
    body = body.only(kit.pieces(body.T, len(body.P), body.P) == 0)
    q = wax.P / n
    wax = wax.only(wax.mid[:, 1] > NECK * n)
    q, at = wax.P / n, sits(q)
    slim = 1 - 0.24 * kit.ramp(0.285, 0.2, q[:, 1])  # its neck, to go into a scarf that was wound about another
    q = np.stack([at[0] + (q[:, 0] - at[0]) * slim, q[:, 1], at[2] + (q[:, 2] - at[2]) * slim], 1)
    return [body.closed(sunk=0.012), wax.moved(((q - at) * WAX / n + SET) * n)]


def sits(q):
    neck = q[(q[:, 1] > 0.12) & (q[:, 1] < 0.2)]
    return np.array([(neck[:, 0].min() + neck[:, 0].max()) / 2, CHIN, (neck[:, 2].min() + neck[:, 2].max()) / 2])


def laid(kit, rig, takes):
    from body import as_the_fifteen
    fifteen = as_the_fifteen(rig, takes, {})
    names = kit.Shares(rig.bound, 1).names
    p = takes[0].P
    rim = fifteen(p[(np.abs(p[:, 0]) < 0.12) & (p[:, 1] > 0.868 * kit.TALL)], 0)[0]
    front = rim[:, 1][np.abs(rim[:, 0]) < 0.02].min()  # where the scarf ends under the chin
    middle = (rim[:, 2].min() + rim[:, 2].max()) / 2
    at = np.array([rim[:, 0].mean(), front + 0.03, middle + FORWARD])
    print('the scarf:', rim.min(0).round(3), rim.max(0).round(3), 'under the chin', round(float(front), 3))

    def place(P, which):
        out, joints, shares = fifteen(P, which)
        wax = np.broadcast_to(np.asarray(which) == 1, len(P))
        out[wax] = P[wax] - SET * kit.TALL + at
        joints[wax] = [names.index('head'), 0, 0, 0]
        shares[wax] = [1, 0, 0, 0]
        scarf = ~wax & (np.abs(out[:, 0]) < 0.13) & (out[:, 1] > 1.52)
        before = kit.ramp(-0.03, 0.05, out[scarf, 2])
        out[scarf, 2] += 0.02 * before * kit.ramp(1.53, 1.6, out[scarf, 1])
        out[scarf, 1] += 0.016 * before * kit.ramp(1.575, 1.61, out[scarf, 1])
        up = 0.45 * kit.ramp(1.56, 1.7, out[scarf, 1])
        joints[scarf] = [names.index('torso'), names.index('head'), 0, 0]
        shares[scarf] = np.stack([1 - up, up, 0 * up, 0 * up], 1)
        return out, joints, shares
    return place

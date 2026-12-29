"""
The Major (a proof that a body of two files goes the way of tools/people/README.md: the body of one without its head, the wax head of another let into the scarf). Still to do before he stands
in the game: a turned-in lip to the scarf, the pouches off the belt, the colour out of the hands, his entry in sources.json.
"""
import numpy as np

def takes(kit, said):
    n = kit.TALL
    b = kit.take(said['selected'], said['sha256'], 'clapham_lee')
    (head, sha), = said['more'].items()
    w = kit.take(head, sha, 'clapham_lee_head')
    c = b.mid / n
    mx = np.median(b.P[(b.P[:, 1] > .5 * n) & (b.P[:, 1] < .7 * n), 0]) / n
    col = b.colours(b.UV.mean(1)) * 255
    skin = (col[:, 0] - col[:, 1]) / np.maximum(col.max(1), 1) > .095
    low = .795 + (.038 - c[:, 2]) * .43
    top = low + .043
    neck = (abs(c[:, 0] - mx) < .2) & (c[:, 1] > low) & (abs(c[:, 0] - mx) < .047 + .3 * np.clip(c[:, 1] - .83, 0, .1))
    b = b.only(~(neck & (skin | (c[:, 1] > top))))
    b = b.only(kit.pieces(b.T, len(b.P), b.P) == 0)
    q = w.P / n
    foot = q[q[:, 1] < .1]
    q = q - [(foot[:, 0].min() + foot[:, 0].max()) / 2, 0, (foot[:, 2].min() + foot[:, 2].max()) / 2]
    return [b, w.moved((q * .2 + [mx, .795, .004]) * n)]

"""
Alice Keezar (docs/those_who_wait/alice.md): small, narrow and straight; a wool coat to below the knee over a black skirt to the shoe, a small close hat set straight, grey
gloves. The generator gave her the hat aslant, a waist laced tighter than a woman of her age and sort wore it by then, a skirt that ended a hand above the shoes, and bare ankles
under it, and her left eye without its colour: the hat is set level, the waist let out, the skirt let down, and what shows over the shoes is black wool. Coat and skirt hang on cloth of their own, all round, for she sits.
"""
import io

import numpy as np

EYES = (-34, 1675, 38, 1675)
EYED = ((-0.034, 1.675, 0.085), (0.038, 1.675, 0.085), (0.003, 1.601, 0.098))
HANDS = ((10, -65, 45), (-10, -65, 45))
PIXEL = (0.0014, 0.034, 0.072)  # (a seam of the picture runs down through her lips and one eye)
LIMITS = (15000, 5200, 2200)

BRIM, ASLANT, BACK = 1.753, 0.14, 0.2  # the lower edge of the hat: its height in the middle, and how much higher it stood to her left and ahead, in metres a metre
HEM, COAT = 0.166, 0.372  # of the skirt and of the coat, as they came
BELT = 0.931


def spare(P):
    """The face, the hat's edge, the collar, the hems."""
    from bodykit import ramp
    y, d = P[:, 1], np.abs(P[:, 0])
    return np.clip(0.8 * ramp(1.5, 1.58, y) * (d < 0.2) + 0.15 * (P[:, 2] > 0.02) * (np.abs(y - 1.66) < 0.11) * (d < 0.12) + 0.45 * ramp(0.55, 0.65, d) + 0.5 * (np.abs(y - COAT) < 0.02) + 0.4 * (np.abs(y - HEM) < 0.015), 0, 0.95)


def round_about(P):
    """How far out from the middle a point of coat or skirt lies, as a share of the cloth's own half width there."""
    wide = np.interp(P[:, 1], [0.17, 0.36, 0.38, 0.93], [0.245, 0.23, 0.26, 0.21])
    deep = np.interp(P[:, 1], [0.17, 0.36, 0.38, 0.93], [0.187, 0.175, 0.198, 0.158])
    return np.hypot((P[:, 0] + 0.005) / wide, P[:, 2] / deep)


def takes(kit, said):
    from PIL import Image
    take = kit.take(said['selected'], said['sha256'], 'alice')
    # Her stockings. What is over the shoe and under the skirt was drawn as bare skin.
    mid = take.mid
    leg = (mid[:, 1] > 0.085) & (mid[:, 1] < HEM + 0.05) & (round_about(mid) < 0.62)
    picture = stockings(take, leg)
    picture = eye(take, picture)
    take.picture = as_jpeg(picture)
    take.tex = np.asarray(Image.open(io.BytesIO(take.picture)).convert('RGB'))
    P = take.P.copy()
    x, y, z = P.T
    hat = kit.ramp(-0.03, 0.004, y - (BRIM + ASLANT * x + BACK * z)) * (y > 1.66)
    P[:, 1] = y - hat * (ASLANT * 0.95 * x + BACK * 0.7 * z)
    # the waist
    out = np.exp(-((y - 1.17) / 0.13) ** 2) * kit.ramp(0.26, 0.2, np.abs(x)) * (y < 1.45)
    P[:, 0] = x * (1 + 0.15 * out)
    P[:, 2] = z - 0.02 * out * kit.ramp(0.02, -0.06, z)
    return [take.moved(P)]


def stockings(take, mask):
    """The picture with the triangles of `mask` made black wool, their own light and shade kept."""
    from PIL import Image, ImageDraw, ImageFilter
    h, w = take.tex.shape[:2]
    stencil = Image.new('L', (w, h), 0)
    draw = ImageDraw.Draw(stencil)
    for uv in take.UV[mask]:
        draw.polygon([(u * w, (1 - v) * h) for u, v in uv], fill=255, outline=255)
    stencil = np.asarray(stencil.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5)), float)[..., None] / 255
    tex = take.tex.astype(float)
    light = tex.mean(2, keepdims=True)
    wool = np.array([23, 23, 25]) * (0.55 + 0.9 * light / max(light[stencil > 0.5].mean(), 1))
    return tex + stencil * (wool - tex)


# Her right eye and her left, as she came: (from the middle, up), and half the opening of the lids
SEES, BLIND, LIDS = np.array([-0.0340, 1.7150]), np.array([0.0404, 1.7163]), np.array([0.0125, 0.0066])


def eye(take, picture):
    """Her left eye came brown with a white ring to it, and the right one clear grey-blue: the left has the right one's, the other way round."""
    h, w = picture.shape[:2]
    where, face = np.full((h, w, 2), 9.0), np.flatnonzero((np.abs(take.mid[:, 1] - 1.715) < 0.02) & (take.mid[:, 2] > 0.03))
    for f in face:  # where on the face, seen from before, each texel lies
        q = take.UV[f] * [w, -h] + [0, h]
        lo, hi = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0), np.minimum(np.ceil(q.max(0)).astype(int) + 2, [w, h])
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + 0.5, np.arange(lo[1], hi[1]) + 0.5)
        d = (q[1, 0] - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[1, 1] - q[0, 1]) * (q[2, 0] - q[0, 0])
        if abs(d) < 1e-9:
            continue
        b = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (Y - q[0, 1]) * (q[2, 0] - q[0, 0])) / d
        c = ((Y - q[0, 1]) * (q[1, 0] - q[0, 0]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
        on = (b > -0.05) & (c > -0.05) & (b + c < 1.05)
        at = take.P[take.T[f]][:, :2]
        where[lo[1]:hi[1], lo[0]:hi[0]][on] = (at[0] + b[..., None] * (at[1] - at[0]) + c[..., None] * (at[2] - at[0]))[on]
    from scipy.spatial import cKDTree
    near = np.abs((where - SEES) / LIDS).max(2) < 1.6
    good = cKDTree(where[near])
    off = (where - BLIND) / LIDS
    r = np.hypot(off[..., 0], off[..., 1])
    here = r < 1.35
    d, i = good.query((where[here] - BLIND) * [-1, 1] + SEES, k=4)
    share = 1 / (d + 1e-5)
    seen = (picture[near][i] * share[..., None]).sum(1) / share.sum(1, keepdims=True)
    k = np.clip((1.35 - r[here]) / 0.45, 0, 1)[:, None]
    out = picture.copy()
    out[here] = picture[here] + k * (seen * 1.06 - picture[here])
    return out


def as_jpeg(picture):
    from PIL import Image
    f = io.BytesIO()
    Image.fromarray(np.clip(picture, 0, 255).astype(np.uint8)).save(f, 'JPEG', quality=96, subsampling=0)
    return f.getvalue()


def laid(kit, rig, takes):
    from fit import Fit
    fit = Fit(rig.bound, takes[0].whole / kit.TALL, grip=0.063)

    def place(p, _):
        q, idx, four = fit.place(p / kit.TALL)
        n = len(p)
        shares = kit.Shares(rig.bound, n)
        assert shares.names == fit.names
        np.add.at(shares.w, (np.arange(n)[:, None], idx), four)
        x, y, z = p.T
        r = round_about(p)
        arm = np.abs(x) > 0.3
        inner = (y < HEM + 0.13) & (r < 0.72)
        leg = (y < HEM - 0.012) | (inner & (y < HEM + 0.02) & (r < 0.55))
        cloth = ~leg & ~arm & (y < BELT + 0.12)
        # coat and skirt: round, and hung on their own bones. As long as they came, to the calf and to the ankle: once she sits, a longer one lies on the ground before her shoes
        low = kit.ramp(BELT + 0.1, BELT - 0.1, y) * cloth
        down = np.interp(y, [HEM, COAT, BELT, 1.2], [0.162, 0.352, 0.9, 1.2])
        q[:, 1] = np.where(cloth, q[:, 1] + low * (down - q[:, 1]), q[:, 1])
        hung = np.stack([(x + 0.006) * 0.985, q[:, 1], z * 0.985], 1)
        q[:, [0, 2]] += low[:, None] * (hung[:, [0, 2]] - q[:, [0, 2]])
        within = cloth & inner
        # what closes the skirt from below is drawn up into the dark of it, and goes with her shins: hung on the cloth it would come up through her lap where that lies on the seat
        up = within * kit.ramp(0.64, 0.46, r)
        q[:, 1] += up * np.maximum(0.27 - 0.2 * r - 0.6 * q[:, 1], 0)
        shares.over(low)
        kit.cloth_shares(shares, rig, q, low * (1 - up), belt=0.1)
        left = kit.ramp(-0.05, 0.05, x)
        shares.put('kneeL', low * up * left)
        shares.put('kneeR', low * up * (1 - left))
        # the legs, as far up as they are seen
        for side, sign in (('L', 1), ('R', -1)):
            mine = leg & (np.sign(x + 0.003) == sign)
            shares.w[mine] = 0
            kit.leg_shares(shares, rig, side, mine.astype(float), q[:, 1], cuff=0.03)
        rise = leg * kit.ramp(0.12, HEM, y)
        q[:, 1] += rise * 0.17
        return q, *shares.four()
    return place

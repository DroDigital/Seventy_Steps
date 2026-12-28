"""
What is mended of the picture a generator made for a person before they wear it (dress.py, tools/player/body/dressed.py). Every picture is worn as it came,
byte for byte, but for three with a fault of the generator's own that anyone would see: the weave of Nathaniel's coat runs out low on its back and its sides and
leaves pale smears, Kuranes's robe has a fold drawn black, and the investigator's boots are brown leather in front
and grey behind, his belt nearly the grey of his coat. It is done on the picture
itself, at its full size, and only there (docs/FIGURE_MODELS.md; public/people/CREDITS.md names them).

    python3 -I tools/people/mend.py <name> [...] [--show out.png]      the body from behind and from the side, as the generator drew it and as it is mended
"""

from __future__ import annotations

import io
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent / 'creatures')]

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from scipy.ndimage import gaussian_filter  # noqa: E402
from scipy.spatial import cKDTree  # noqa: E402

from wear_anew import raster  # noqa: E402
from wear_retouch import lab, ramp, shown  # noqa: E402

LIGHT = np.array([0.299, 0.587, 0.114])


class Page:
    """A generated body's picture, and where on the body each of its texels lies (`at`, by the body's height) and faces (`way`)."""

    def __init__(self, P, T, UV, tex):
        self.rgb = np.asarray(tex, np.float32)
        h, w = self.rgb.shape[:2]
        self.tri, share = raster(np.stack([UV[..., 0] * w, (1 - UV[..., 1]) * h], -1), (w, h))
        self.on = self.tri >= 0
        P = P / P[:, 1].max()
        corners = P[T]
        n = np.cross(corners[:, 1] - corners[:, 0], corners[:, 2] - corners[:, 0])
        self.at = np.full((h, w, 3), np.nan, np.float32)
        self.way = np.zeros((h, w, 3), np.float32)
        self.at[self.on] = np.einsum('nk,nkd->nd', share[self.on], corners[self.tri[self.on]])
        self.way[self.on] = (n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12))[self.tri[self.on]]

    def even(self, v, sigma):
        """A value evened over the texels about each, those off the body left out of it."""
        w = np.maximum(gaussian_filter(self.on.astype(np.float32), sigma), 1e-3)
        v = np.where(self.on if v.ndim == 2 else self.on[..., None], v, 0).astype(np.float32)
        return (gaussian_filter(v, sigma) / w) if v.ndim == 2 else np.stack([gaussian_filter(v[..., c], sigma) / w for c in range(v.shape[-1])], -1)


# The investigator's leathers, as their tint against their light (Oklab's a and b over its L): his belt has nearly the brown of the strap and the satchel he carries
# (tools/player/body/surface.py), his boots the quieter one that is on their own fronts, a little stronger.
TAN = np.array([0.096, 0.102])
BOOT = np.array([0.056, 0.080])
# His belt, all round him from the middle of his back (-pi) over his right side to it again: the height of its upper and its lower edge there, by his own height.
BELT = np.array([[-3.142, 0.6325, 0.6093], [-2.44, 0.6350, 0.6112], [-1.75, 0.6361, 0.6121], [-1.05, 0.6343, 0.6110], [-0.38, 0.6313, 0.6082],
                 [0.40, 0.6290, 0.6069], [1.15, 0.6293, 0.6070], [1.95, 0.6300, 0.6075], [2.60, 0.6318, 0.6085], [3.142, 0.6325, 0.6093]])
METAL = [(0.70, 1.02), (1.13, 1.38), (1.50, 1.85)]  # (from where to where its buckles and its keeper go)
STUD = np.array([0.173, 0.6172])


def leathers(p):
    """The investigator's belt and boots, brown leather all round. The generator drew the boots brown in front and grey behind, and the belt so near the coat's grey
    that it was lost in it. Only the tint of them is changed, and the belt a little lighter: every scuff, stitch and light on them stays."""
    y = p.at[..., 1]
    # the boots
    of = p.on & (y < 0.135)
    tinted(p, of, ramp(0.128, 0.114, y[of]), BOOT, 1.0)
    # the belt: what is outermost at its height, between its edges
    of = p.on & (y > 0.600) & (y < 0.642) & (np.abs(p.at[..., 0]) < 0.16)
    at = p.at[of]
    x, z = at[:, 0], at[:, 2] - np.median(at[:, 2])
    round_ = np.arctan2(x, z)
    out = (p.way[of][:, 0] * np.sin(round_) + p.way[of][:, 2] * np.cos(round_)) > -0.3
    upper, lower = (np.interp(round_, BELT[:, 0], BELT[:, k]) for k in (1, 2))
    share = ramp(0.0, 0.0012, upper - at[:, 1]) * ramp(0.0, 0.0012, at[:, 1] - lower) * out
    for a, b in METAL:
        share *= 1 - ramp(a - 0.02, a, round_) * ramp(b + 0.02, b, round_)
    share *= ramp(0.0052, 0.0066, np.hypot((round_ - STUD[0]) * 0.11, at[:, 1] - STUD[1]))
    tinted(p, of, share, TAN, 1.28)


def tinted(p, of, share, tint, light):
    """What `of` marks, `share` of it brought to the brown of a leather (`tint`), its dark and middle tones by `light` lighter."""
    ok = lab(p.rgb[of])
    L = ok[:, 0] * (1 + (light - 1) * ramp(0.42, 0.27, ok[:, 0]))
    want = np.column_stack([L, np.minimum(L, 0.32 + 0.2 * (L - 0.32))[:, None] * tint])  # (where it shines it is pale, not orange)
    p.rgb[of] = shown(ok + (want - ok) * share[:, None])


def woven(p):
    """Nathaniel's coat where its weave runs out: that of his back above, laid on again from there, as pale and as coarse as the cloth about each place."""
    y = p.at[..., 1]
    light = p.rgb @ LIGHT / 255
    plain = p.even(light, 8)
    much = np.sqrt(p.even((light - p.even(light, 3)) ** 2, 6))
    weft = much / np.maximum(plain, 0.02)  # (how strongly the weave is drawn there)
    grey = p.even(p.rgb.max(-1) - p.rgb.min(-1), 8) / 255
    coat = p.on & (np.abs(p.at[..., 0]) < 0.14) & (y > 0.27) & (y < 0.83) & (plain > 0.13) & (plain < 0.60) & (grey < 0.09)
    lost = np.zeros(p.on.shape, np.float32)
    lost[coat] = 1 - ramp(0.07, 0.15, weft[coat])
    lost = np.where(coat, np.clip(p.even(lost, 6) * 1.3, 0, 1), 0)
    # the clean of his back, as a cloth of its own: a grid as fine as the picture's grain
    per = 1.0 / np.median(np.linalg.norm(np.diff(p.at, axis=1)[p.on[:, 1:] & p.on[:, :-1]], axis=1))  # (texels to his height)
    back = p.on & (p.way[..., 2] < -0.75) & (np.abs(p.at[..., 0]) < 0.075) & (y > 0.545) & (y < 0.70) & (much > 0.02)
    xs, ys = np.arange(-0.068, 0.068, 1 / per), np.arange(0.553, 0.692, 1 / per)
    grid = np.stack(np.meshgrid(xs, ys), -1)
    near = cKDTree(p.at[back][:, :2]).query(grid.reshape(-1, 2), workers=-1)[1]
    cloth = light[back][near].reshape(grid.shape[:2])
    cloth = cloth / gaussian_filter(cloth, 14, mode='mirror') - 1
    cloth = np.clip(cloth / cloth.std(), -2.4, 2.8)
    turn = lambda v, n: np.abs(np.mod(v, 2 * (n - 1)) - (n - 1)).astype(int)  # (past its edge it runs back)
    of = np.argwhere(lost > 0.004)
    at, way = p.at[of[:, 0], of[:, 1]], p.way[of[:, 0], of[:, 1]]
    around = np.arctan2(at[:, 0], -at[:, 2]) * 0.095  # (along the cloth, from the middle of his back)
    side = np.where(np.abs(way[:, 0]) > np.abs(way[:, 2]), 0.02, 0.0)
    weave = cloth[turn((at[:, 1] + side) * per, len(ys)), turn(around * per, len(xs))]
    # and its colour and how strongly it is drawn: as the coat has them round about, the nearer the more
    good = np.argwhere(coat & (lost < 0.03))
    good = good[np.random.default_rng(3).choice(len(good), min(len(good), 40000), replace=False)]
    far, which = cKDTree(p.at[good[:, 0], good[:, 1]]).query(at[::7], k=400, workers=-1)
    weight = 1 / (far + 0.004) ** 2.5
    have = np.column_stack([p.even(p.rgb, 6)[good[:, 0], good[:, 1]], weft[good[:, 0], good[:, 1]]])
    have = np.einsum('nk,nkc->nc', weight / weight.sum(1, keepdims=True), have[which])[cKDTree(at[::7]).query(at, k=6, workers=-1)[1]].mean(1)
    tone, weave = have[:, :3], 1 + weave * have[:, 3]
    share = lost[of[:, 0], of[:, 1]][:, None]
    p.rgb[of[:, 0], of[:, 1]] = np.clip(p.rgb[of[:, 0], of[:, 1]] * (1 - share) + tone * weave[:, None] * share, 0, 255)


def closed(p):
    """Kuranes's robe where it falls in a fold so deep that the generator drew black in it. The game's body is smoother and goes straight over the fold: what lies in it
    takes the light of the cloth about it."""
    of = np.argwhere(p.on & (p.at[..., 1] > 0.10) & (p.at[..., 1] < 0.63) & (p.at[..., 2] < -0.01))
    at, light = p.at[of[:, 0], of[:, 1]], (p.rgb @ LIGHT)[of[:, 0], of[:, 1]]
    some = np.random.default_rng(5).choice(len(of), min(len(of), 60000), replace=False)
    far, which = cKDTree(at[some]).query(at[some], k=240, workers=-1)
    near = np.where(far < 0.022, light[some][which], np.nan)
    open_ = np.nanpercentile(near, 70, axis=1)[cKDTree(at[some]).query(at, workers=-1)[1]]
    lift = np.maximum(open_ / np.maximum(light, 6.0), 1.0)
    share = ramp(1.35, 1.7, lift)
    p.rgb[of[:, 0], of[:, 1]] = np.clip(p.rgb[of[:, 0], of[:, 1]] * (1 + (lift - 1) * share)[:, None], 0, 255)


MENDED = {'investigator': leathers, 'nathaniel': woven, 'kuranes': closed}


def mended(name, P, T, UV, tex, picture):
    """The picture they wear, as the bytes of a JPEG: the generator's own, or, where it is one of those mended, that."""
    if name not in MENDED:
        return picture
    p = Page(P, T, UV, tex)
    was = p.rgb.copy()
    MENDED[name](p)
    changed = np.abs(p.rgb - was).max(-1) > 1
    out = io.BytesIO()
    Image.fromarray(np.clip(np.round(p.rgb), 0, 255).astype(np.uint8)).save(out, 'JPEG', quality=95, subsampling=0, optimize=True)
    print(f'{name}: mended, {100 * changed.sum() / p.on.sum():.1f}% of the picture', flush=True)
    return out.getvalue()


def drawn(P, T, UV, tex, yaw, height=900, low=0.0, high=1.0):
    """The body as it stands, unlit, turned by `yaw` degrees: for looking at."""
    P = P / P[:, 1].max()
    c, s = np.cos(np.radians(yaw)), np.sin(np.radians(yaw))
    x, z = P[:, 0] * c - P[:, 2] * s, P[:, 0] * s + P[:, 2] * c
    k = height / (high - low)
    wide = int(0.62 * k)
    tri = np.stack([x * k + wide / 2, (high - P[:, 1]) * k], -1)[T]
    front = (tri[:, 1, 0] - tri[:, 0, 0]) * (tri[:, 2, 1] - tri[:, 0, 1]) - (tri[:, 2, 0] - tri[:, 0, 0]) * (tri[:, 1, 1] - tri[:, 0, 1]) < 0
    order = np.flatnonzero(front)[np.argsort(z[T].mean(1)[front])]
    who, share = raster(tri[order], (wide, height))
    out = np.full((height, wide, 3), 52, np.uint8)
    on = who >= 0
    uv = np.einsum('nk,nkd->nd', share[on], UV[order[who[on]]])
    h, w = tex.shape[:2]
    out[on] = tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]
    return out


def main():
    import json

    from source import BUILD, Source
    args = sys.argv[1:]
    show = args.pop(args.index('--show') + 1) if '--show' in args else None
    cast = json.loads((HERE / 'sources.json').read_text())['cast']
    cast = {c['id']: c for c in cast} if isinstance(cast, list) else cast
    rows = []
    for name in (a for a in args if a != '--show'):
        b = Source(BUILD / f"{cast[name]['selected']}.glb")
        now = np.asarray(Image.open(io.BytesIO(mended(name, b.P, b.T, b.UV, b.tex, b.picture))).convert('RGB'))
        rows.append(np.concatenate([drawn(b.P, b.T, b.UV, t, yaw) for yaw in (180, 90, 270) for t in (b.tex, now)], 1))
    if show:
        Image.fromarray(np.concatenate(rows)).save(show)


if __name__ == '__main__':
    main()

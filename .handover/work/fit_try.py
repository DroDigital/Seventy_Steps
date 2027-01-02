"""WEAR_TOOLS=<tools dir> python3 -I fit_try.py <asset> [--level 0] [--set wear_fit.OFF=0.05 ...] [--pic out.png --view deg --box=x0,x1,y0,y1 --h 700] [--worst N]: only the fit of one level (no packing,
no painting), and how far what each triangle shows lies from what is due there. Seconds to a minute."""
import sys, os, importlib, importlib.util, time
S = '/tmp/claude-0/s/094454384426/scratchpad'
TOOLS = os.environ.get('WEAR_TOOLS', '/home/user/Seventy_Steps/tools/creatures')
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
sys.path[:0] = [TOOLS, TOOLS + '/creatures', S + '/work']
import numpy as np
from numba import njit
from PIL import Image
import bpy  # noqa
import s7m, wear, wear_bodies, wear_fit, wear_cut, wear_source, wear_sheet, repaint
from wear_fit import _unit, colour

a = sys.argv[1:] if __name__ == '__main__' else []
def opt(name, some=None):
    if name in a:
        k = a.index(name); v = a[k + 1]; del a[k:k + 2]; return v
    for x in a:
        if x.startswith(name + '='):
            a.remove(x); return x.split('=', 1)[1]
    return some
level = int(opt('--level', 0)); pic = opt('--pic'); view = float(opt('--view', 0)); box = [float(v) for v in opt('--box', '-0.5,0.5,0,1').split(',')]; h = int(opt('--h', 700)); worst = int(opt('--worst', 0))
while (s := opt('--set')):
    k, v = s.split('=', 1); mod, k = k.rsplit('.', 1); setattr(sys.modules[mod], k, eval(v)); print('set', mod, k, v)

@njit(cache=True)
def cover(uv, mask):
    H, W = mask.shape
    for t in range(len(uv)):
        x = uv[t, :, 0] * W; y = (1 - uv[t, :, 1]) * H
        ar = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0])
        x0, x1 = max(int(x.min() - 0.5), 0), min(int(x.max() + 0.5), W - 1); y0, y1 = max(int(y.min() - 0.5), 0), min(int(y.max() + 0.5), H - 1)
        if abs(ar) < 1e-12: continue
        for j in range(y0, y1 + 1):
            for i in range(x0, x1 + 1):
                px, py = i + .5, j + .5
                p = ((x[1] - px) * (y[2] - py) - (x[2] - px) * (y[1] - py)) / ar
                q = ((x[2] - px) * (y[0] - py) - (x[0] - px) * (y[2] - py)) / ar
                if p < -.5 or q < -.5 or 1 - p - q < -.5: continue
                mask[j, i] = 1

def main(name):
    t0 = time.time()
    data = open(f'{S}/bare/{name}.s7m', 'rb').read()
    meta, blob = s7m.unpack(data)
    mod = importlib.import_module(name)
    says = importlib.import_module(f'{name}_wear') if importlib.util.find_spec(f'{name}_wear') else None
    if getattr(says, 'MATCHED', False): mod.MATCHED = True
    sk = mod.skeleton()
    body = wear_bodies.of(name, mod, sk)
    shift = np.asarray(getattr(mod, 'SHIFT', (0, 0, 0)), float)
    lod = wear.level(meta, blob, level, shift)
    box_ = [v - shift[i % 3] for i, v in enumerate(meta['box'])]
    sources = body.laid.sources
    own = {s.sheet: wear_sheet.original(s.sheet) for s in sources}
    pixel, passes = wear.PIXEL[level], wear.PASSES[level]
    tex = {s.sheet: wear_fit.seen_as(own[s.sheet], pixel * s.per * wear.FULL) for s in sources}
    eyes = [np.subtract(q['at'], shift) for q in meta.get('anchors', []) if q['name'].startswith('eye')] + [np.asarray(at, float) for at in getattr(says, 'EYED', ())]
    fill = wear.FILLED / wear.FULL / body.laid.finest
    t1 = time.time()
    w = wear_fit.Worn(lod, body.laid, [tex[s.sheet] for s in sources], [own[s.sheet] for s in sources], max(fill, wear.LEAST * pixel), passes, box_, pixel,
                      [i for i, s in enumerate(sources) if s.sheet in body.anew], (eyes, wear.EYES * meta['height']) if level == 0 else None)
    t2 = time.time()
    on = np.flatnonzero((w.source >= 0) & ~w.apart)
    tri, nrm, uv, src = w.pos[on], w.nrm[on], w.uv[on], w.source[on]
    area = 0.5 * np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    g = 0.0025 if level == 0 else 0.008
    n = np.clip(np.ceil(area / g ** 2 / 4).astype(int), 1, 64)
    t = np.repeat(np.arange(len(tri)), n)
    r = np.random.default_rng(3).random((len(t), 2)); s = np.sqrt(r[:, 0])
    share = np.stack([1 - s, s * (1 - r[:, 1]), s * r[:, 1]], 1)
    q = np.einsum('nk,nkd->nd', share, tri[t]); m = _unit(np.einsum('nk,nkd->nd', share, nrm[t]))
    own_ = lod['pos'][lod['tris'][w.tri[on]]]; geo = _unit(np.cross(own_[:, 1] - own_[:, 0], own_[:, 2] - own_[:, 0]))[t]
    m = np.where((m * geo).sum(1, keepdims=True) > .5, m, _unit(geo + .25 * m))
    there = wear_source.Laid.look(body.laid, q, m, w.whose[on][t])
    weight = (area / n)[t]
    al = np.flatnonzero(w.source >= 0); ar_ = 0.5 * np.linalg.norm(np.cross(w.pos[al][:, 1] - w.pos[al][:, 0], w.pos[al][:, 2] - w.pos[al][:, 0]), axis=1); W = ar_.sum(); anew_ = 100 * ar_[w.apart[al]].sum() / W
    at = np.einsum('nk,nkd->nd', share, uv[t])
    names = [s.sheet for s in sources]
    same = np.array([names[max(x, 0)] for x in there.source]) == np.array([names[x] for x in src[t]])
    slid = np.where(same & (there.source >= 0), np.linalg.norm(at - there.uv, axis=1) / there.per, np.inf)
    # padding
    mask = {}
    for k, s_ in enumerate(sources):
        if s_.sheet in mask: continue
        d_ = np.load(f'/home/user/Seventy_Steps/tools/creatures/build/{wear_sheet.wear_retouch.source_of(s_.sheet)}/body.npz')
        T_, UV_ = d_['T'].astype(np.int64), d_['UV'].astype(np.float64)
        mask[s_.sheet] = np.zeros((2048, 2048), np.uint8); cover(UV_ if UV_.ndim == 3 else UV_[T_], mask[s_.sheet])
    pad = np.zeros(len(t), bool); mine = np.zeros((len(t), 3)); due = np.zeros((len(t), 3))
    for k, s_ in enumerate(sources):
        o = src[t] == k
        if o.any():
            pad[o] = colour(mask[s_.sheet][..., None], at[o])[:, 0] == 0; mine[o] = colour(tex[s_.sheet], at[o])
        o = there.source == k
        if o.any(): due[o] = colour(tex[s_.sheet], there.uv[o])
    d = np.abs(mine - due).mean(1); L = np.maximum(due.mean(1), 0.02)
    # drawn
    e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    x = e1 / np.maximum(np.linalg.norm(e1, axis=1, keepdims=True), 1e-12); nn = _unit(np.cross(e1, e2)); y = np.cross(nn, x)
    J = np.stack([np.stack([(e1 * x).sum(1), (e2 * x).sum(1)], 1), np.stack([(e1 * y).sum(1), (e2 * y).sum(1)], 1)], 1)
    good = area > 1e-10
    U = np.stack([uv[:, 1] - uv[:, 0], uv[:, 2] - uv[:, 0]], 2)
    sv = np.full((len(tri), 2), 1.0); sv[good] = np.linalg.svd(U[good] @ np.linalg.inv(J[good]), compute_uv=False) / np.array([s_.per for s_ in sources])[src[good]][:, None]
    by_ = {}
    for k_, s_ in enumerate(sources):
        o_ = w.source[al] == k_; by_.setdefault(s_.sheet, np.zeros(2)); by_[s_.sheet] += [ar_[o_].sum(), ar_[o_ & w.apart[al]].sum()]
    print('  laid anew of each: ' + ', '.join(f'{n_.split("_", 1)[-1]} {100 * v_[1] / max(v_[0], 1e-9):.0f}% of {v_[0]:.2f}' for n_, v_ in by_.items()))
    A = W; p = lambda c: 100 * weight[c].sum() / W
    print(f'{name} L{level}: {len(w.tri)} triangles of {len(lod["tris"])}; laid anew {anew_:.1f} % ({w.apart.sum()}); slid >7 mm {p(slid > .007):.2f}, >15 {p(slid > .015):.2f}, >40 {p(slid > .04):.2f} %; drawn <0.4 {100*area[sv[:, 1] < .4].sum()/A:.2f}, >2.5 {100*area[sv[:, 0] > 2.5].sum()/A:.2f} %; '
          f'on padding {p(pad):.2f} %; colours off mean {(d*weight).sum()/W:.4f}, >0.04 {p(d > .04):.2f}, >0.1 {p(d > .1):.2f}, >30% of it {p((d > .3*L) & (d > .015)):.2f} %; code {np.mean(w.source < 0)*100:.1f} %; {t1-t0:.0f}+{t2-t1:.0f} s', flush=True)
    if pic:
        from faithful import draw, drawn, halved
        H = meta['height']; c, s_ = np.cos(np.radians(view)), np.sin(np.radians(view))
        right, ahead = np.array([c, 0, -s_]), np.array([s_, 0, c]); sc = h / ((box[3] - box[2]) * H); wd = int((box[1] - box[0]) * H * sc)
        put = lambda t_: ((t_ @ right - box[0] * H) * sc, h - (t_[..., 1] - box[2] * H) * sc, t_ @ ahead)
        def shot(items):
            col, zb, who = np.full((h, wd, 3), 60, np.float32), np.full((h, wd), -1e9), np.full((h, wd), -1, np.int64)
            first = 0
            for t_, uv_, im in items: draw(*put(t_), uv_, im, col, zb, who, 0, 0, 0)
            return col, who
        pics = {n_: halved(own[n_][..., :3], 1) for n_ in own}
        B, _ = shot([(drawn(s_, 2048)[0], drawn(s_, 2048)[1], pics[s_.sheet]) for s_ in sources])
        # what is worn, pixel by pixel: what is laid anew shows what lies there
        every = np.flatnonzero(w.source >= 0); P3, U3, S3, AP = w.pos[every], w.uv[every], w.source[every], w.apart[every]
        _, who = shot([(P3, np.zeros((len(P3), 3, 2)), pics[sources[0].sheet])])
        yy, xx = np.nonzero(who >= 0); tt = who[yy, xx]; sx, sy, _z = put(P3[tt]); px, py = xx + .5, yy + .5
        ar = (sx[:, 1] - sx[:, 0]) * (sy[:, 2] - sy[:, 0]) - (sx[:, 2] - sx[:, 0]) * (sy[:, 1] - sy[:, 0]); ar = np.where(np.abs(ar) < 1e-9, 1e-9, ar)
        b0 = ((sx[:, 1] - px) * (sy[:, 2] - py) - (sx[:, 2] - px) * (sy[:, 1] - py)) / ar; b1 = ((sx[:, 2] - px) * (sy[:, 0] - py) - (sx[:, 0] - px) * (sy[:, 2] - py)) / ar
        ba = np.clip(np.stack([b0, b1, 1 - b0 - b1], 1), 0, 1); ba /= ba.sum(1, keepdims=True)
        qq = np.einsum('nk,nkd->nd', ba, P3[tt]); uu = np.einsum('nk,nkd->nd', ba, U3[tt]); so = S3[tt].copy()
        mm_ = _unit(np.einsum('nk,nkd->nd', ba, w.nrm[every][tt])); own3 = lod['pos'][lod['tris'][w.tri[every][tt]]]; g3 = _unit(np.cross(own3[:, 1] - own3[:, 0], own3[:, 2] - own3[:, 0]))
        mm_ = np.where((mm_ * g3).sum(1, keepdims=True) > .5, mm_, _unit(g3 + .25 * mm_)); th = wear_source.Laid.look(body.laid, qq, mm_, w.whose[every][tt])
        ap = AP[tt]; uu[ap] = th.uv[ap]; so[ap] = np.maximum(th.source[ap], 0)
        A_ = np.full((h, wd, 3), 60, np.float32); D_ = np.zeros(len(tt)); val = np.zeros((len(tt), 3), np.float32); du_ = np.zeros((len(tt), 3), np.float32)
        for k, s_ in enumerate(sources):
            o = so == k; val[o] = colour(pics[s_.sheet], uu[o])
            o = th.source == k; du_[o] = colour(pics[s_.sheet], th.uv[o])
        A_[yy, xx] = val; mk = A_.copy(); wrong = (np.linalg.norm(uu - th.uv, axis=1) / th.per > .007) | (so != th.source)
        tint = np.where(wrong[:, None], [220, 0, 0], np.where(ap[:, None], [0, 160, 60], [0, 0, 0])).astype(np.float32); keep_ = np.where(wrong | ap, .5, 1.0)[:, None]; mk[yy, xx] = val * keep_ + tint * (1 - keep_)
        Image.fromarray(np.clip(np.concatenate([A_, mk, B], 1), 0, 255).astype(np.uint8)).save(pic); print(pic, wd, h)
    if worst:
        bad = np.bincount(t, weight * (slid > .007), len(tri)); o = np.argsort(-bad)[:worst]
        for i in o: print(i, 'area mm2', round(area[i] * 1e6), 'at', tri[i].mean(0).round(3), 'scale', sv[i].round(2), 'pad', round(float(pad[t == i].mean()), 2), 'slid', np.median(slid[t == i]).round(3))
    return w
if __name__ == '__main__':
    for name in a: main(name)

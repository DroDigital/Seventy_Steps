"""What his original shows of each stuff, area-weighted, in display sRGB; and how his skirt's rays stand (holes, hem)."""
import sys
R0 = '/home/user/Seventy_Steps/tools'
sys.path[:0] = [R0 + '/creatures', R0 + '/creatures/creatures', R0 + '/player', R0 + '/player/body', R0 + '/people']
import numpy as np
z = np.load('/tmp/claude-0/s/094454384426/scratchpad/work/inv_studio.npz')
B, S, T, N, UV, tex, coat, drawn = (z[k] for k in ('B', 'S', 'T', 'N', 'UV', 'tex', 'coat', 'drawn'))
import bindpose as R
tri = B[T]; area = 0.5 * np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
H, W = tex.shape[:2]
b = np.array([(1/3,)*3, (.6,.2,.2), (.2,.6,.2), (.2,.2,.6)])
uv = np.einsum('pk,tkc->tpc', b, UV)
col = (tex[np.clip(((1-uv[..., 1])*H).astype(int), 0, H-1), np.clip((uv[..., 0]*W).astype(int), 0, W-1)] / 255.0)
c = col.mean(1); mid = tri.mean(1); nS = np.cross(S[T][:, 1]-S[T][:, 0], S[T][:, 2]-S[T][:, 0]); nS /= np.maximum(np.linalg.norm(nS, axis=1, keepdims=True), 1e-12)
def say(name, m):
    w = area[m]; l = c[m] @ [.3, .55, .15]; o = np.argsort(l); cum = np.cumsum(w[o]) / w.sum()
    q = [c[m][o][np.searchsorted(cum, p)].round(3).tolist() for p in (.1, .5, .9)]
    print(f'{name:18s} mean {((c[m]*w[:,None]).sum(0)/w.sum()).round(3).tolist()}  dark/mid/light {q}  area {w.sum():.3f}')
for side, sign in R.SIDES:
    d = -R.unplace(R.bind()['arm' + side], mid)[:, 1]
    g = coat & (np.sign(mid[:, 0]) == sign) & (np.abs(drawn[T].mean(1)[:, 0]) > 0.3)
    say('glove back ' + side, g & (d > (.575 if side == 'R' else .56)) & (nS[:, 1] > .35)); say('glove palm ' + side, g & (d > (.575 if side == 'R' else .56)) & (nS[:, 1] < -.35)); say('glove ' + side, g & (d > (.575 if side == 'R' else .56)))
    say('sleeve ' + side, g & (d < .5))
D = drawn[T].mean(1)
trunk = coat & (np.abs(D[:, 0]) < .25)
say('belt', trunk & (D[:, 1] > 1.152) & (D[:, 1] < 1.176) & (c[:, 0] > c[:, 2] * 1.15))
say('coat back', trunk & (D[:, 2] < -.03) & (D[:, 1] > .5) & ((D[:, 1] < 1.14) | (D[:, 1] > 1.2)) & (N[T].mean(1)[:, 2] < -.3)); say('coat front', trunk & (D[:, 2] > .05) & (D[:, 1] > .5) & (N[T].mean(1)[:, 2] > .3) & (c[:, 0] < 1.3 * c[:, 1]))
say('scarf', trunk & (c[:, 0] > 1.6 * c[:, 1]) & (D[:, 1] > 1.2))
for n in ('legR', 'legL'):
    m = z[n]; y = mid[:, 1]
    say(n + ' boot', m & (y > .03) & (y < .25)); say(n + ' trousers', m & (y > .3) & (y < .6))
bs = [(-0.107, 1.410), (0.1245, 1.4915), (-0.058, 1.265), (0.074, 1.270), (0.010, 1.165), (-0.052, 1.137), (0.080, 1.137), (-0.052, 1.076), (0.072, 1.075)]
near = np.zeros(len(T), bool)
for x, y in bs: near |= (np.hypot(D[:, 0]-x, D[:, 1]-y) < .008) & (D[:, 2] > .08)
say('buttons', near & (c[:, 0] > 1.2 * c[:, 2]))
hat = z['head'] & (mid[:, 1] > 1.78); say('hat', hat); say('hair', z['head'] & (mid[:, 1] < 1.72) & (mid[:, 2] < -.04))

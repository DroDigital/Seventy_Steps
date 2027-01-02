"""His original's hands from six sides, close, unlit: the picture itself on the dense body."""
import sys
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/player', '/home/user/Seventy_Steps/tools/player/body', '/home/user/Seventy_Steps/tools/people']
import numpy as np
from PIL import Image
import bindpose as R
z = np.load('/tmp/claude-0/s/094454384426/scratchpad/work/inv_studio.npz')
B, T, UV, tex = z['B'], z['T'], z['UV'], z['tex'] / 255.0
H, W = tex.shape[:2]
def shot(P, tris, uv, look, up, span, h):
    look, up = np.array(look, float), np.array(up, float)
    right = np.cross(look, up)
    c = P[tris].reshape(-1, 3); mid = (c.min(0) + c.max(0)) / 2
    x, y, d = (P - mid) @ right, (P - mid) @ up, -(P - mid) @ look
    k = h / span; w = h
    sx, sy = x * k + w / 2, h / 2 - y * k
    out, zb = np.full((h, w, 3), 0.23), np.full((h, w), -1e9)
    for t, (a, b, c) in enumerate(tris):
        ar = (sx[b]-sx[a])*(sy[c]-sy[a])-(sx[c]-sx[a])*(sy[b]-sy[a])
        if abs(ar) < 1e-9: continue
        x0, x1 = max(int(min(sx[a],sx[b],sx[c])),0), min(int(max(sx[a],sx[b],sx[c]))+1,w-1)
        y0, y1 = max(int(min(sy[a],sy[b],sy[c])),0), min(int(max(sy[a],sy[b],sy[c]))+1,h-1)
        if x1 < x0 or y1 < y0: continue
        px, py = np.meshgrid(np.arange(x0,x1+1)+.5, np.arange(y0,y1+1)+.5)
        w0 = ((sx[b]-px)*(sy[c]-py)-(sx[c]-px)*(sy[b]-py))/ar; w1 = ((sx[c]-px)*(sy[a]-py)-(sx[a]-px)*(sy[c]-py))/ar; w2 = 1-w0-w1
        dd = w0*d[a]+w1*d[b]+w2*d[c]; box = (slice(y0,y1+1), slice(x0,x1+1))
        ok = (w0>=0)&(w1>=0)&(w2>=0)&(dd>zb[box])
        if not ok.any(): continue
        u = w0*uv[t,0,0]+w1*uv[t,1,0]+w2*uv[t,2,0]; v = w0*uv[t,0,1]+w1*uv[t,1,1]+w2*uv[t,2,1]
        col = tex[np.clip(((1-v)*H).astype(int),0,H-1), np.clip((u*W).astype(int),0,W-1)]
        out[box][ok] = col[ok]; zb[box][ok] = dd[ok]
    return out
rows = []
for side, sign in R.SIDES:
    m = R.bind()['arm' + side]
    q = R.unplace(m, B)
    on = (np.sign(B[:, 0]) == sign) & (q[:, 1] < -0.47) & (B[:, 1] > 0.6) & (np.abs(B[:, 0]) > 0.3)
    keep = on[T].all(1)
    looks = [((1,0,0),(0,1,0)), ((-1,0,0),(0,1,0)), ((0,0,1),(0,1,0)), ((0,0,-1),(0,1,0)), ((0,1,0),(0,0,1))]
    rows.append(np.concatenate([shot(q, T[keep], UV[keep], l, u, 0.27, 330) for l, u in looks], 1))
Image.fromarray((np.clip(np.concatenate(rows), 0, 1) ** 0.8 * 255).astype(np.uint8)).save('/tmp/claude-0/s/094454384426/scratchpad/shots/inv_hands.png')

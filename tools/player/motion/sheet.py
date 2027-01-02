"""A quick look at a clip without the game: his joints as limbs, the weapon and the way its point goes, a row for each view. `rows([(played, frames), ...], out)`.

    python3 -I tools/player/motion/sheet.py <clip id[,id]> <out.png> [--n 10] [--yaw 90,0,180] [--every]
"""
import os, sys
import numpy as np

if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from PIL import Image, ImageDraw
import clipkit
import frame as F
import grip as G
import solve as S

BONES = [('body', 'chest', .15), ('chest', 'head', .11), ('clavR', 'armR', .07), ('clavL', 'armL', .07), ('armL', 'elbowL', .055), ('elbowL', 'handL', .045), ('armR', 'elbowR', .055),
         ('elbowR', 'handR', .045), ('legL', 'kneeL', .085), ('kneeL', 'footL', .06), ('legR', 'kneeR', .085), ('kneeR', 'footR', .06), ('footL', 'toeL', .05), ('footR', 'toeR', .05)]
RIGHT, LEFT, MID = (222, 98, 62), (72, 120, 196), (178, 176, 168)


ITEM = {'sheath': (0.0, -0.71), 'gun': (-0.02, -0.3), 'laudanum': (0.0, -0.2), 'vial': (0.0, -0.2), 'syringe': (0.0, -0.2), 'flask': (-0.04, -0.26), 'match': (0.0, -0.08), 'book': (0.0, -0.2), 'oilcloth': (0.075, -0.11)}  # what his left hand has, from one end to the other


def rows(clips, out, yaws=(90, 180), n=10, scale=100, cell=(190, 215), length=None, every=False, world=True):
    """`clips`: Played or solved Clip objects. `yaws`: where the eye is about him, degrees (0 before him, 90 at his left, 180 behind)."""
    bars = []
    for c in clips:
        L = length or clipkit.LENGTH.get(c.weapon, 0.94)
        N = len(c.rigs)
        pick = range(N) if every else sorted({int(round(v)) for v in np.linspace(0, N - 1, n)})
        tips = np.array([S.tip_of(r, 'R', L)[1] for r in c.rigs])
        roots = np.array([c.root(i) for i in range(N)])
        for yaw in yaws:
            a = np.radians(yaw)
            right, to = np.array([np.cos(a), 0, -np.sin(a)]), np.array([np.sin(a), 0, np.cos(a)])
            img = Image.new('RGB', (cell[0] * len(pick), cell[1]), (38, 42, 44))
            d = ImageDraw.Draw(img)
            for k, f in enumerate(pick):
                ox, oy = cell[0] * (k + 0.5), cell[1] - 22
                at = lambda p: (ox + float(np.dot(p, right)) * scale, oy - float(p[1]) * scale)
                hit = c.markers.get('hit0', 1e9) <= f <= c.markers.get('hit1', -1e9)
                d.rectangle([cell[0] * k + 1, 1, cell[0] * (k + 1) - 2, cell[1] - 2], outline=(170, 60, 50) if hit else (54, 58, 60))
                d.line([cell[0] * k, oy, cell[0] * (k + 1), oy], fill=(80, 86, 86))
                r = c.rigs[f]
                if world:  # where the clip's world has gone since: a tick each half metre
                    for m in range(-12, 13):
                        p = np.array([0, 0, m * 0.5]) - roots[f]
                        x = at(p)[0]
                        if cell[0] * k < x < cell[0] * (k + 1):
                            d.line([x, oy, x, oy + 5], fill=(120, 128, 126))
                trail = [at(tips[j] + roots[j] - roots[f]) for j in range(max(0, f - 9), f + 1)]
                for p, q in zip(trail, trail[1:]):
                    d.line([p, q], fill=(120, 112, 70), width=1)
                parts = []
                for p, q, w in BONES:
                    A, B = r.world.get(p), r.world.get(q)
                    if q.startswith('toe'):
                        A = r.world[p]
                        s = q[-1]
                        B = np.eye(4)
                        ball = (A @ np.r_[F.JOINTS['toe' + s][1], 1])[:3]
                        parts.append((np.dot(ball, to), at(A[:3, 3]), at(ball), w, LEFT if s == 'L' else RIGHT))
                        heel, sole = (A @ np.r_[0, -S.SOLE, S.HEEL, 1])[:3], (A @ np.r_[0, -S.SOLE, S.BALL, 1])[:3]
                        parts.append((np.dot(ball, to), at(heel), at(sole), .03, LEFT if s == 'L' else RIGHT))
                        continue
                    A, B = A[:3, 3], B[:3, 3]
                    parts.append((np.dot((A + B) / 2, to), at(A), at(B), w, LEFT if q.endswith('L') else RIGHT if q.endswith('R') else MID))
                Hd = r.world['head']
                hc = (Hd @ np.array([0, .12, .03, 1]))[:3]
                g, tip, _ = S.tip_of(r, 'R', L)
                W = r.world['weaponR']
                parts.append((np.dot((g + tip) / 2, to), at(g + W[:3, 1] * .1), at(tip), .022, (232, 226, 190)))
                for item in getattr(c, 'props', ()):
                    if item in ITEM:
                        M = r.world['handL'] @ G.off_hand(item)
                        u, v = ((M @ np.array([0, y, 0.02, 1]))[:3] for y in ITEM[item])
                        parts.append((np.dot((u + v) / 2, to), at(u), at(v), .03, (150, 120, 170)))
                for depth, p, q, w, col in sorted(parts, key=lambda v: v[0]):
                    sh = np.clip(0.72 + depth * 0.7, 0.4, 1.15)
                    col = tuple(int(min(255, v * sh)) for v in col)
                    wd = max(2, int(w * scale))
                    d.line([p, q], fill=col, width=wd)
                    for e in (p, q):
                        d.ellipse([e[0] - wd / 2, e[1] - wd / 2, e[0] + wd / 2, e[1] + wd / 2], fill=col)
                x, y = at(hc)
                rr = .115 * scale
                d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(214, 200, 172))
                nose = (Hd @ np.array([0, .12, .17, 1]))[:3]
                if np.dot(nose - hc, to) > -0.05:
                    nx, ny = at(nose)
                    d.ellipse([nx - 3, ny - 3, nx + 3, ny + 3], fill=(120, 60, 50))
                for s in 'RL':
                    F3 = r.world['hand' + s]
                    p, q = F3[:3, 3], (F3 @ np.array([0, -.1, 0, 1]))[:3]
                    d.line([at(p), at(q)], fill=(240, 220, 120), width=3)
                d.text((cell[0] * k + 5, 4), f'{f}' + (f'  {c.id}' if k == 0 else ''), fill=(236, 226, 150) if not hit else (255, 150, 130))
            bars.append(img)
    W = max(b.width for b in bars)
    H = sum(b.height for b in bars)
    sheet = Image.new('RGB', (W, H), (20, 22, 24))
    y = 0
    for b in bars:
        sheet.paste(b, (0, y))
        y += b.height
    sheet.save(out)
    return sheet.size


if __name__ == '__main__':
    import clips
    a = sys.argv[1:]
    opt = lambda k, d: a[a.index(k) + 1] if k in a else d
    got = [c if c.poses is not None else c.solve() for c in clips.all_clips(a[0].split(','))]
    print(rows(got, a[1], yaws=[float(v) for v in opt('--yaw', '90,180').split(',')], n=int(opt('--n', 10)), every='--every' in a))

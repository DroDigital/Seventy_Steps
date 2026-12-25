"""
check.py for the bodiless (`PLAN = 'form'`, docs/CREATURE_MODELS.md "The formats"): what it holds a form to in place of a mesh's
budgets and the self-hit gate. Its ribbons within their budget, every point weighed to one on at most four bones, inside its capsule
and above the ground; and no ribbon through another or itself on any frame of any clip, swung as the game swings its chains
(formhit.py). A clip's frames are drawn as the ribbons stand swung, both faces (a veil has two). The clips' own warnings, their
markers and the strike sphere are check.py's, as for any model.
"""

from __future__ import annotations

import numpy as np
from PIL import Image

import formhit
import formkit
import keykit
import mesh_ops
import preview

LIMITS = {'ribbons': 32, 'tris': 800, 'bones': 64, 'page': 256}  # a standard enemy's form: the strips are few, and one draw for all of them


def budgets(mod, sk, say):
    ribs = mod.ribbons(sk)
    parts = [formkit.extrude(r) for r in ribs]
    tris = sum(len(p[1]) for p in parts)
    say(len(ribs) <= LIMITS['ribbons'], f'{len(ribs)} ribbons (at most {LIMITS["ribbons"]})')
    say(tris <= LIMITS['tris'], f'{tris} triangles (at most {LIMITS["tris"]}), no levels of detail')
    say(len(sk.names) <= LIMITS['bones'], f'{len(sk.names)} bones (at most {LIMITS["bones"]})')
    say(mod.PAGE <= LIMITS['page'], f'a {mod.PAGE} px page (at most {LIMITS["page"]})')
    bw = np.concatenate([p[3] for p in parts])
    say(abs(bw.sum(1) - 1).max() < 1e-6, 'every point weighed on at most four bones, summing to one')
    pts = np.concatenate([p[0] for p in parts])
    top, low = float(pts[:, 1].max()), float(pts[:, 1].min())
    say(top <= mod.HEIGHT + 0.02, f'{top:.2f} m tall in its {mod.HEIGHT:.2f} m capsule')
    say(low > -0.02, f'its lowest point {low * 100:.1f} cm from the ground at rest')
    veil = np.concatenate([p[4] for p in parts])
    roots = min(float(p[4][:2].max()) for p in parts)
    say(veil.min() >= 0 and veil.max() <= 1 and roots > 0.3, f'every veil between {veil.min():.2f} and {veil.max():.2f}, each ribbon at least {roots:.2f} at its root (it frays to nothing at its tip)')
    return ribs


def crossings(work, mod, sk, ribs, say):
    clips = keykit.bake(mod, sk, work)
    for name, pairs in formhit.measure_kept(work, mod, sk, ribs, clips).items():
        lines = formhit.say(name, pairs)
        say(len(lines) == 1, 'swung, nothing through another: ' + '\n       '.join(lines))


def picture(mod, sk, clip, frames, views, size, out):
    """A clip's frames as the ribbons stand swung (formhit.Swing), grey, the light's ribbons green."""
    ribs = mod.ribbons(sk)
    rot, pos, notes = keykit.solve_clip(mod, sk, clip)
    for line in sorted(notes) + keykit.qa(mod, sk, clip, rot, pos):
        print('WARN', line)
    sw = formhit.Swing(mod, sk)
    n, want = clip.frames, {}
    for f in range(-formhit.WARM, max(frames) + 1):
        fr = f % n if clip.loop else min(max(f, 0), n)
        walked = clip.stride * max(f, 0) / n if clip.name in ('walk', 'run') else 0.0
        wq, wp = sw.pose(rot[fr], pos[fr], (0.0, 0.0, walked, 0.0), (f + formhit.WARM) / formhit.RATE, 1 / formhit.RATE if f > -formhit.WARM else 0.0)
        if f in frames:
            r, p = formhit._locals(sk, wq, wp, None)
            p[0] -= np.array([0, 0, walked])  # (drawn where it stands)
            want[f] = formkit.posed_points(sk, ribs, r, p)
    sheet = Image.new('RGB', (size * len(frames), size * len(views)))
    sun = np.array([-0.35, 0.8, 0.5]) / np.linalg.norm([-0.35, 0.8, 0.5])
    for i, f in enumerate(frames):
        P, T, C, at = [], [], [], 0
        for rib, (p, t) in zip(ribs, want[f]):
            P.append(p)
            T.append(t + at)
            at += len(p)
            C.append(np.tile([0.6, 1.0, 0.8] if rib.light else [0.85, 0.85, 0.85], (len(p), 1)))
        P, T, C = np.concatenate(P), np.concatenate(T), np.concatenate(C)
        lit = (0.35 + 0.65 * np.abs(mesh_ops.normals(P, T) @ sun))[:, None]
        T = np.concatenate([T, T[:, ::-1]])  # both faces
        for j, v in enumerate(views):
            sheet.paste(preview.raster(P, T, v, size, 2.6, (0.0, 0.95, 0.0), lit * C)[0], (i * size, j * size))
    sheet.save(out)

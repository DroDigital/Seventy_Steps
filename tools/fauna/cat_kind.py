"""What the baker asks of the cat of the streets (docs/FAUNA_MODELS.md): its body is cat_body.py's, its movement cat_clips.py's, on the old general's rig."""

import cat_body as body
import cat_clips as moves
import horse_shape
import keykit
import numpy as np
from bake import Kind


def mended(p, t):
    """The whiskers, thick as straws, laid down into the skin."""
    hair = body.whiskers(p, t)
    near = np.flatnonzero((hair > 0)[t].any(1))  # (the triangles about the whiskers alone: the rest of it is not touched)
    of, some = np.unique(t[near], return_inverse=True)
    p[of] = horse_shape.smooth(p[of], some.reshape(-1, 3), p[of], 60, keep=1 - hair[of])
    return horse_shape.smooth(p, t, p, 10)


def clips(sk):
    out = []
    for c in moves.clips(sk, body.cat):
        rot, pos, notes = keykit.solve_clip(body.cat, sk, c)
        for line in sorted(notes) + keykit.qa(body.cat, sk, c, rot, pos):
            print('  WARN', line, flush=True)
        out.append({'name': c.name, 'frames': c.frames, 'loop': c.loop, 'stride': c.stride, 'markers': c.markers, 'rot': rot, 'pos': pos})
    return out


def kind(_name):
    return Kind(size=body.TIMES, placed=body.stood, skeleton=body.cat.skeleton, weights=body.weights, clips=clips, sheet=moves.SHEET, limits=(9000, 3200, 1100), page=1024,
                mended=mended, height=body.HIGH, anchors=body.cat.ANCHORS, chains=body.CHAINS,
                eyes=(0.022, 0.42, lambda r, g, b: (g > b * 1.45) & (g > r * 0.88) & (g > 0.25)))  # (its one clear yellow: in the dark they give back what light there is)

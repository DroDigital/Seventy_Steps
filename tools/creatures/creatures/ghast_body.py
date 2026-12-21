"""
The ghast's body as generated, and its skin's weights (docs/creature_models/ghast.md, Phase 16a). Tripo AI made it from the sheet's
prompt (the fourth take: the sheet has its task): a pale upright thing the size of a small horse, the noseless near-human face with the
red eyes, short forelegs curled before the chest on dark clawed forehooves, and long hind legs on long dark hooves, no tail;
tripo_body.py brought it unrigged to build/ghast/body.npz (`--ahead x`). Here it is grown to 1.21 m (the crown at the top) and
weighted by region onto the module's own skeleton: each hind leg's column below the crotch to its own bones, each short foreleg to its
own where it stands clear of the flank and the belly (a hand's breadth of air between the curled forehooves and the belly), the head
over the neck, the rest to the trunk; the jaw and the throat given their shares by hand. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import region_skin as rs
import tripo

GROWN = 1.21  # the crown's top (data/bodies.ts: H)
MOUTH_Y = 1.038  # the line of the closed mouth across the face
CROTCH = 0.54  # below it, beside the middle, the hind legs' own
_BODY = []


def made():
    """The body as made and grown (its texture read for the page; read once)."""
    if not _BODY:
        _BODY.append(tripo.Body('ghast', GROWN))
    return _BODY[0]


def _regions(p, seg):
    """Each region and the bones that share it, first come first served."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    near = lambda *bones: np.min([seg[b] for b in bones], axis=0)  # noqa: E731
    out = []
    for s, sx in (('L', 1.0), ('R', -1.0)):
        side = x * sx
        arm = ['arm' + s, 'fore' + s, 'hand' + s]
        out.append(((side > 0.03) & (z > 0.13) & (y < 0.81) & (y > 0.6) & (near('hand' + s) < 0.075), ['hand' + s], 0.012))  # the forehoof
        out.append(((side > 0.03) & (z > 0.075) & (y > 0.62) & (y < 0.86) & (near('fore' + s, 'hand' + s) < 0.075), ['fore' + s, 'hand' + s], 0.015))  # (in the air before the belly)
        out.append(((side > 0.125) & (y > 0.66) & (y < 0.88) & (near(*arm) < 0.06), arm, 0.02))  # the upper arm and elbow at the flank
        out.append(((side > 0.09) & (y > 0.84) & (near('clav' + s, 'arm' + s) < 0.09), ['clav' + s, 'arm' + s, 'chest'], 0.03))
        leg = ['thigh' + s, 'shin' + s, 'foot' + s]
        out.append(((side > 0.1) & (y < 0.06) & (near('foot' + s) < 0.08), ['foot' + s], 0.012))  # the long hoof on the ground
        out.append(((side > 0.08) & (y < 0.25) & (near('foot' + s, 'shin' + s) < 0.08), ['shin' + s, 'foot' + s], 0.015))
        out.append(((side > 0.01) & (y < CROTCH) & (near(*leg) < 0.12), leg, 0.025))
        out.append(((side > 0.05) & (y < 0.64) & (near('thigh' + s) < 0.12), ['thigh' + s, 'hips'], 0.05))  # the haunch
    out.append(((y > 1.04) & (z > -0.16), ['head'], 0.02))  # the skull, the back of it too
    out.append(((y > 0.99) & (z > -0.16), ['head', 'neck'], 0.025))
    out.append((y > -1.0, ['hips', 'spine', 'chest', 'neck'], 0.05))
    return out


def weights(names, sk, points):
    """Per-point skin weights over the skeleton's bones: by region, then the jaw's and the throat's shares by hand."""
    p = np.asarray(points, float)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = rs.smooth(0.03, 0.07, z) * rs.smooth(MOUTH_Y + 0.003, MOUTH_Y - 0.01, y) * rs.smooth(0.98, 0.992, y) * rs.smooth(0.07, 0.05, np.abs(x))
    throat = rs.smooth(-0.04, 0.0, z) * rs.smooth(0.93, 0.955, y) * rs.smooth(1.005, 0.99, y) * rs.smooth(0.06, 0.035, np.abs(x)) * (1 - jaw)
    shares = [(jaw, 'jaw', ('head', 'neck')), (throat, 'throat', ('head', 'neck', 'chest'))]
    return rs.weights(p, sk, names, _regions, shares)

"""
The colossus' originals where they lie on it (tools/creatures/wear.py): the body as it crouches, the pad of either hand, and the head that was made once and
stands ten times on them. The hooks beside its mouths and the feelers of its lip are the repository's own.
"""

from __future__ import annotations

import colossus_pyramids_body as body
import colossus_pyramids_parts as parts
from wear_bodies import Body
from wear_source import Source

COAT = 'base'  # the page that was painted for him is kept: where it is ochre his locks grow (src/render/models/colossusFur.ts)


def stood(points):
    """The crouched body's points set on the ground as its drawn surface was (colossus_pyramids_body.py, `_build_state`)."""
    P = points.copy()
    P[:, 1] -= P[:, 1].min()
    P[(P[:, 1] < 0.25) & (P[:, 2] < 0.0), 1] *= 0.20
    P[:, 1] *= min(13.88 / P[:, 1].max(), 1.0)
    return P


def pad(side, wrist):
    raw = parts.pad()
    return Source('colossus_source2', raw.P * [side, 1.0, 1.0] + [wrist[0], 0.0, 0.0], raw.T[:, ::side], raw.UV[:, ::side])


def head(spec):
    raw, (origin, axes) = parts.feeder(), parts.frame(spec)
    return Source('colossus_feeder', origin + raw.P @ axes, raw.T, raw.UV)


def laid(mod, sk):
    mod.MATCHED = True  # (the hooks and the feelers are horn, of a colour of their own: not to be brought to the hair behind them)
    raw = body.whole()
    return Body([Source('colossus_source3', stood(raw.P), raw.T, raw.UV), pad(1, body.WRIST_L), pad(-1, body.WRIST_R), *(head(s) for s in body.ALL_PAW_SPECS)],
                mod.HEIGHT, apart=True)

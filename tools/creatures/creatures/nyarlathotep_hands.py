"""Where the Pharaoh's finger joints are at rest (creatures/hypnos_fingers.py reads them: the left hand's), from the arm he was given. Metres."""

from __future__ import annotations

import nyarlathotep_arm as arm
import nyarlathotep_pieces as pieces

FINGERS = {f: tuple(f'{f}{j}' for j in (1, 2, 3)) for f in arm.JOINTS}
_AT = {f: pieces.arm_place(v) for f, v in arm.JOINTS.items()}
JOINTS = {f: v[:3] for f, v in _AT.items()}
TIPS = {f: v[3] for f, v in _AT.items()}


def line(f):
    return _AT[f]

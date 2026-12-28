"""
The Ancient Ones' pictures (tools/creatures/wear_retouch.py): the Shape's swathings, its mitre and its sceptre, made one by one and each lit from one side.
"""

from __future__ import annotations

from wear_retouch import ramp

BONE = (188, 179, 160)  # the cloth of the first body, whose foot it sits on


def _cloth(p):
    """The swathings came as dark as wet slate beside the pale cloth they fall on; and stone where they hide a stone."""
    q, _ = p.at
    cloth = 1.0 - ramp(0.215, 0.185, q[..., 1])
    p.light(1.62, cloth, about=0.62).dye(BONE, 0.45, cloth)


def _fold(p):
    p.light(1.40, about=0.66).dye(BONE, 0.40)


def _mitre(p):
    """“tall, uncertainly coloured mitres”: red, blue and white that run into one another. On the side it shows, all three stood in the dark."""
    shade = ramp(0.62, 0.36, p.L)
    p.light(1.75, shade, about=0.62)
    p.ab = p.ab * (1.0 + 0.35 * shade[..., None])


def _sceptre(p):
    """Carved all round, and black behind."""
    p.evened(0.50, 0.65, ramp(0.45, 0.30, p.L), most=2.4)


MENDED = {'ancient_ones_a2': _cloth, 'ancient_ones_fold': _fold, 'ancient_ones_mitre2': _mitre, 'ancient_ones_sceptre': _sceptre}

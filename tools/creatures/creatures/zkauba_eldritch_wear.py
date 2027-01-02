"""
Zkauba's originals where they lie on his own body (tools/creatures/wear.py): each piece where shelled.py laid it, but that his head is one skin of two of
them, the head as it was made, without the muzzle in front of its mouth, and the snout that was grown on it instead (zkauba_flesh.py), each asked in the
frame it was made in. The balls of his eyes are the repository's own.
"""

from __future__ import annotations

import zkauba_flesh as flesh
from wear_bodies import ZKAUBA, Body
from wear_laid import laid_by, of_whole, original
from wear_set import as_told, fused


def _head(p):
    """What is left of the head as generated (zkauba_flesh.pieces)."""
    q = flesh.ahead(p)
    lip = (q[:, 1] > flesh.mouth(q[:, 2]) - 0.012) & (q[:, 2] > 0.05)
    return (q[:, 1] > flesh.NECK - 0.02) & ~(lip & (flesh.along(q)[0] > flesh.ENDS))


def _snout(p):
    return flesh.along(flesh.snouted(p))[0] > flesh.ENDS - 0.02


def laid(mod, sk):
    whole = sk.whole()
    out, parts = [], []
    for shell, source in zip(whole.shells, of_whole(whole, ZKAUBA)):
        eye, head = shell.name.startswith('eye'), shell.name == 'head'
        parts.append((shell.P, -2 if eye else len(out)))
        if head:
            skin = len(out), len(out) + 1
            out.append(laid_by(original('zkauba_head'), lambda p: flesh.set_on(flesh.ahead(p)), keep=_head))
            out.append(laid_by(original('zkauba_snout'), lambda p: flesh.set_on(flesh.snouted(p)), keep=_snout))
        elif not eye:
            out.append(source)
    return fused(as_told(Body(out, mod.HEIGHT, apart=True), parts), skin)

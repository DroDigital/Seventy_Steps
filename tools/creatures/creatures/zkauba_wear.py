"""
Zkauba's originals where they lie on him as he goes about in his robe, mask and mittens (tools/creatures/wear.py): each piece where shelled.py laid it. The
balls of his eyes, behind the wax, are the repository's own.
"""

from __future__ import annotations

from wear_bodies import ZKAUBA, Body
from wear_laid import of_whole
from wear_set import as_told


def laid(mod, sk):
    whole = sk.whole()
    out, parts = [], []
    for shell, source in zip(whole.shells, of_whole(whole, ZKAUBA)):
        eye = shell.name.startswith('eye')
        parts.append((shell.P, -2 if eye else len(out)))
        if not eye:
            out.append(source)
    return as_told(Body(out, mod.HEIGHT, apart=True), parts)

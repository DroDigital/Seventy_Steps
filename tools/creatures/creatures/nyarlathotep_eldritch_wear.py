"""
The Crawling Chaos's originals where they lie on it (tools/creatures/wear.py), laid as its rig laid them; and which of its ten hands has which skin: they are
"all of the one brown skin" (docs/creature_models/nyarlathotep.md), and no two side by side are of one shade (mends/nyarlathotep.py, `_arm`).
"""

from __future__ import annotations

import nyarlathotep_eldritch_rig as rig
import wear_bodies
import wear_laid

ARM = 'nyarlathotep_arm'
#         the two that hang from its sleeves and the two behind, a woman's and a child's, an old man's and the one that gropes from under the hem
SHADES = {0: 'dark', 1: 'dark', 2: 'young', 3: 'old', 4: 'brown', 5: 'dark', 6: 'dark', 7: 'young', 8: 'old', 9: 'brown'}


def _shade(shell):
    """The picture a hand is in: its shell's number says which of the ten it is (the finger too many is that of its hand)."""
    hand = SHADES.get(int(shell.name.lstrip('armdigt')), 'brown') if shell.name[:3] in ('arm', 'dig') else 'brown'
    return f'{ARM}_{hand}'


def laid(mod, sk):
    shells = rig.LAID.shells
    sources = wear_laid.of_laid(rig.LAID)
    for shell, source in zip(shells, sources):
        if source.sheet == ARM:
            source.sheet = _shade(shell)
    wear_bodies.ANEW[mod.ID] = tuple(sorted({s.sheet for s in sources if s.sheet.startswith(ARM)}))  # (every shade of it is laid out anew, as the arm is)
    return wear_bodies.Body(sources, mod.HEIGHT, apart=True)

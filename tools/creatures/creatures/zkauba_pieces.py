"""
Zkauba's pieces as Tripo AI made them (docs/creature_models/zkauba.md, Phase 19a), read and cut by the tools of pieces.py.
"""

from __future__ import annotations

from pieces import Pieces, brought, drawn, grid, only, smooth, unit  # noqa: F401 (his other files take them from here)

_MADE = Pieces('zkauba')
WORK = _MADE.work
piece, kept, seen, closed = _MADE.piece, _MADE.kept, _MADE.seen, _MADE.closed

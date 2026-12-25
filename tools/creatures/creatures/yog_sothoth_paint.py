"""
Yog-Sothoth's page (docs/creature_models/yog_sothoth.md, Phase 20d): next to nothing is on it, for nothing of him has a colour of its own. The film
on each globe, what is seen in it, and the light in it are the game's (src/render/shaders/globes.ts); the page is the dark clear stuff behind them,
the measure his wounds and his shadow are toned from. No detail pack, and nothing glows.
"""

from __future__ import annotations

import numpy as np

CLEAR, FILM = np.array([0.105, 0.125, 0.112]), np.array([0.235, 0.225, 0.190])


def paint(surf, _kit, _skin, _mod, _sk):
    rgb = np.zeros((*surf.mask.shape, 3))
    p = surf.pos[surf.mask]
    swirl = 0.5 + 0.5 * np.sin(1.7 * p[:, 1] + 1.1 * np.sin(1.3 * p[:, 0] + 0.6 * p[:, 2]) + 0.8 * np.sin(2.1 * p[:, 2]))
    rgb[surf.mask] = CLEAR + (FILM - CLEAR) * (0.75 * swirl ** 2)[:, None]
    return rgb, np.zeros(surf.mask.shape)

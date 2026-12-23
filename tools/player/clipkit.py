"""The game's own clock for a clip: a move's frames, windows and travel as the game has them (build/game.json, written by export_data.mjs), so what is keyed falls on its frames.

    m = timing('cane', 'light1')    # m.frames, m.hit0, m.hit1, m.arc, m.item, m.shot, m.volley, m.parry, m.iframes, m.cancel, m.release, m.motion, m.ease, m.hold
    travelled(m, 12)                # where the move has carried him by its twelfth frame
"""
import json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(HERE, 'build', 'game.json')))
LENGTH = {'cane': 0.94, 'axe': 0.926, 'razor': 0.275, 'cutlass': 0.77, 'rapier': 1.09}  # down the weapon's own line from where its frame is to its far end (model_arms.py)


class Timing:
    """A move as the game has it: its length and the windows that decide when the blow lands, where the body travels, when an item takes effect."""

    def __init__(self, weapon, move, data):
        self.weapon, self.move, self.d = weapon, move, data
        self.frames = data['frames']
        hit = data.get('hit')
        self.hit = hit
        self.hit0, self.hit1 = (hit['window'] if hit else (None, None))
        self.arc = hit['arc'] if hit else None
        mo = data.get('motion')
        self.motion = (mo['window'][0], mo['window'][1], mo['distance'], mo['dir']) if mo else None
        self.ease = tuple(mo['ease']) if mo and mo.get('ease') else None
        self.item = data.get('item')
        self.use = data.get('use')
        self.shot = data['shot']['frame'] if data.get('shot') else None
        self.volley = data['volley']['frame'] if data.get('volley') else None
        self.parry = tuple(data['parry']) if data.get('parry') else None
        self.iframes = tuple(data['iframes']) if data.get('iframes') else None
        self.cancel, self.release = data.get('cancel'), data.get('release')
        self.hold = bool(data.get('hold'))
        self.length = LENGTH.get(weapon, 0.94)


def covered(u, ease=None):
    """The share of its ground a move has covered `u` of the way through its window: src/systems/travel.ts's."""
    u = min(1.0, max(0.0, u))
    if not ease or u in (0.0, 1.0):
        return u
    a, b = ease
    top = 1 / (1 - (a + b) / 2)
    return top * u * u / (2 * a) if u < a else top * (u - a / 2) if u <= 1 - b else 1 - top * (1 - u) ** 2 / (2 * b)


def timing(weapon, move):
    """Timing for `move` with `weapon` in hand (the reactions and the one-off moves are the same whichever weapon)."""
    data = GAME['moves'][weapon].get(move) or GAME['reactions'].get(move)
    return Timing(weapon, move, data)


def travelled(m, t):
    """Where the actor's root is at frame `t` of a move, in the clip's world: carried along +z, or back, through its motion window."""
    if not m.motion:
        return np.zeros(3)
    w0, w1, dist, kind = m.motion
    return np.array([0.0, 0.0, (-1.0 if kind == 'back' else 1.0) * dist * covered((t - w0) / (w1 - w0), m.ease)])

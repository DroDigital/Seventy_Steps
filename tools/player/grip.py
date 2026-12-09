"""How the investigator's right hand holds a weapon (2026-12-09): a hammer grip, the haft across the palm, not along the forearm.

Until now the weapon in his right hand ran on straight from the forearm (the hand's own -y) and he held it at its very end, so an axe was an arm a metre longer
and a stick's knob sat inside his cuff. Now the fist closes on a channel across the palm's crease, a little below the knuckles of the back of the hand: from the
heel of the hand (the little finger's side, nearer the wrist) to between the thumb and the index finger, tilted `TILT` degrees below square to the forearm, as a
hand's oblique grip is. The weapon leaves the fist on the thumb's side; what lies behind the little finger (a pommel, an axe's knob) shows there. The weapon is
the old one tipped about the palm's normal and nothing more: its edge keeps the side it had (the thumb's), so every edge and wrist roll the clips were keyed
with holds, and only the angle between the hand and what it holds is new.

A weapon is still modelled as before (model_arms.py: in its own frame, the grip on the line (0, y, 0.02), the business end down -y, its edge +z), with the middle
of the fist on it at `SEAT`; `GRIP` places that frame in the hand's. A clip keys the weapon, not the hand (Swing's `blade` and `toward`, Grip's `aim` and `edge`):
solve.py turns the hand so the weapon points where the key says. The wrist stays where the key puts it, so the arm moves as it did and a blow passes a few
centimetres from where it passed (the fist is below the wrist now): what lands is the game's data, not the picture.
"""
import numpy as np

TILT = 40.0  # degrees: the channel below square to the forearm (0: across the palm as a hammer's; 90: on along the forearm, the old hold)
CENTRE = np.array([0.012, -0.074, 0.0])  # the channel's middle in the hand's frame (wrist at the origin, fingers down -y, palm toward +x, thumb toward +z)
SEAT = np.array([0.0, -0.06, 0.02])  # the same point in a weapon's own frame


def _rot():
    t = np.radians(TILT)
    along = np.array([0.0, -np.sin(t), np.cos(t)])  # the weapon's way out of the fist, by the thumb
    edge = np.array([0.0, np.cos(t), np.sin(t)])  # square to it, on the thumb's side
    return np.column_stack([np.cross(-along, edge), -along, edge])  # the weapon's axes (x, y, z) in the hand's frame: a turn about x


# How a weapon is carried, walking and standing (src/render/playerPose.ts, baked into data/player/playerIndex as PLAYER_GRIP): the hand turned this many radians
# more about the palm's normal than the idle clip turns it, which lowers the weapon toward plumb (+) or raises it toward level (-). At the idle's own turn the
# weapon in the channel points about 38 degrees forward of plumb; these take the cane down to a gentleman's 30 (its ferrule before his boots), the axe up to 55
# (its head clear of the floor ahead, its knob behind the little finger) and the rapier's long point to 60; the cutlass and the razor ride as the hand has them.
# Each clip's first and last key is this pose (clips/common.py `carried`), so a blow begins where he stood.
CARRY = {'cane': 0.15, 'axe': -0.1, 'razor': 0.4, 'cutlass': 0.2, 'rapier': -0.4}
WALK_TIP = {'cane': -0.3, 'axe': -0.3, 'cutlass': -0.25, 'rapier': -0.3}  # and the more of it at a walk, raised, as the walk clip lets the hand hang lower than the idle's (none at a run)

ROT = _rot()
GRIP = np.eye(4)  # a weapon's frame in the hand's: x_hand = GRIP @ x_weapon
GRIP[:3, :3] = ROT
GRIP[:3, 3] = CENTRE - ROT @ SEAT
ALONG = -ROT[:, 1]  # the channel's direction in the hand's frame, toward the business end


def in_hand(shape):
    """A Shape modelled in a weapon's own frame, placed in the right hand's (a rotation: the faces keep their winding)."""
    from kit import Shape
    v = shape.v @ ROT.T + GRIP[:3, 3]
    return Shape(v, shape.f, shape.c, shape.tag)

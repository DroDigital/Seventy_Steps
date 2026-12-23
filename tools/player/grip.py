"""How the investigator's right hand holds a weapon (2026-12-09): a hammer grip, the haft across the palm, not along the forearm.

Until now the weapon in his right hand ran on straight from the forearm (the hand's own -y) and he held it at its very end, so an axe was an arm a metre longer
and a stick's knob sat inside his cuff. Now the fist closes on a channel across the palm's crease, a little below the knuckles of the back of the hand: from the
heel of the hand (the little finger's side, nearer the wrist) to between the thumb and the index finger, tilted `TILT` degrees below square to the forearm, as a
hand's oblique grip is. The weapon leaves the fist on the thumb's side; what lies behind the little finger (a pommel, an axe's knob) shows there. Its edge faces the
knuckles' side, as a punch leads with them: a cut leads with the fist's knuckles and a knuckle-bow or a shell covers them.

A weapon is still modelled as before (model_arms.py: in its own frame, the grip on the line (0, y, 0.02), the business end down -y, its edge +z), with the middle
of the fist on it at `SEAT`; `GRIP` places that frame in the hand's. A clip keys the weapon, not the hand (Swing's `blade` and `toward`, Grip's `aim` and `edge`):
motion/take.py turns the hand so the weapon points where the key says, and swings the elbow so the wrist is wrung as little as it can be.
"""
import numpy as np

TILT = 40.0  # degrees: the channel below square to the forearm (0: across the palm as a hammer's; 90: on along the forearm, the old hold)
TILTS = {'rapier': 62.0}  # a rapier lies along the forearm, a finger over its quillon: its point goes where the arm does without the wrist breaking to it
CENTRE = np.array([0.012, -0.074, 0.0])  # the channel's middle in the hand's frame (wrist at the origin, fingers down -y, palm toward +x, thumb toward +z)
SEAT = np.array([0.0, -0.06, 0.02])  # the same point in a weapon's own frame


def _rot(tilt=TILT):
    t = np.radians(tilt)
    along = np.array([0.0, -np.sin(t), np.cos(t)])  # the weapon's way out of the fist, by the thumb
    edge = np.array([0.0, -np.cos(t), -np.sin(t)])  # square to it, on the knuckles' side: a cut leads with the fist's knuckles, as a punch does
    return np.column_stack([np.cross(-along, edge), -along, edge])  # the weapon's axes (x, y, z) in the hand's frame: a turn about x


ROT = _rot()
GRIP = np.eye(4)  # a weapon's frame in the hand's: x_hand = GRIP @ x_weapon
GRIP[:3, :3] = ROT
GRIP[:3, 3] = CENTRE - ROT @ SEAT
ALONG = -ROT[:, 1]  # the channel's direction in the hand's frame, toward the business end


def of(weapon):
    """The frame `weapon` has in the right hand (4 x 4: x_hand = m @ x_weapon)."""
    if weapon not in TILTS:
        return GRIP
    m = np.eye(4)
    m[:3, :3] = _rot(TILTS[weapon])
    m[:3, 3] = CENTRE - m[:3, :3] @ SEAT
    return m


def in_hand(shape, weapon=None):
    """A Shape modelled in a weapon's own frame, placed in the right hand's (a rotation: the faces keep their winding)."""
    return placed(shape, of(weapon))


def placed(shape, m):
    from kit import Shape
    return Shape(shape.v @ m[:3, :3].T + m[:3, 3], shape.f, shape.c, shape.tag, shape.g)


# What the left hand takes up (2026-12-22): each is modelled as a weapon is, its grip on (0, y, 0.02) and its business end down -y, and lies in the hand as a hand holds such a
# thing: a bottle across the palm with its neck by the thumb, a syringe like a dart with its plunger against the heel of the hand, a revolver along the forearm. For each:
# which way its -y and its +z go in the hand's frame (the left palm faces -x, the thumb +z), the point of it that is held, and where in the hand that point is.
OFF = {
    'gun': dict(down=(0, -1, 0), edge=(0, 0, 1), seat=(0, -0.078, -0.004), at=(-0.0125, -0.080, 0.014)),  # high on the stock, the web of the thumb under the hammer (model_revolver.py)
    'laudanum': dict(down=(0.10, 0.20, -0.97), edge=(-1, 0, 0), seat=(0, -0.140, 0.02), at=(-0.044, -0.082, -0.002)),
    'syringe': dict(down=(-0.05, -0.92, 0.38), edge=(-1, 0, 0), seat=(0, -0.110, 0.02), at=(-0.036, -0.095, 0.012)),
    'flask': dict(down=(0.12, 0.25, -0.96), edge=(-1, 0, 0), seat=(0, -0.150, 0.02), at=(-0.056, -0.086, -0.002)),
    'powder': dict(down=(0.25, -0.55, -0.80), edge=(-0.8, -0.6, 0), seat=(0, -0.100, 0.03), at=(-0.045, -0.104, 0.006)),
    'match': dict(down=(-0.30, -0.86, 0.41), edge=(0, 0.4, 0.9), seat=(0, -0.035, 0.02), at=(-0.034, -0.118, 0.042)),
    'book': dict(down=(1, 0, 0), edge=(0, -1, 0), seat=(0, -0.102, 0.09), at=(-0.030, -0.098, 0.004)),
    'sheath': dict(down=(0, -0.6428, 0.766), edge=(0, -0.766, -0.6428), seat=(0, -0.06, 0.02), at=(-0.027, -0.075, 0.0)),  # the sword-cane's, by its mouth, as the right hand has the blade
    'haft': dict(down=(0, -0.42, 0.907), edge=(0, -0.907, -0.42), seat=(0, 0, 0.02), at=(-0.029, -0.074, 0.0)),  # an axe's haft or a hilt held in both hands
}


def off_hand(item):
    """The frame of what the left hand holds, in the hand's own."""
    o = OFF[item]
    down = np.asarray(o['down'], float)
    down = down / np.linalg.norm(down)
    edge = np.asarray(o['edge'], float)
    edge = edge - down * (edge @ down)
    edge = edge / np.linalg.norm(edge)
    m = np.eye(4)
    m[:3, :3] = np.column_stack([np.cross(-down, edge), -down, edge])
    m[:3, 3] = np.asarray(o['at'], float) - m[:3, :3] @ np.asarray(o['seat'], float)
    return m

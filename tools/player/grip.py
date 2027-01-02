"""How the investigator's right hand holds a weapon. The weapon has a joint of its own in the hand (`hold`, frame.py; 2026-12-23), for a hand does not carry a thing always the one way:

- In the FIST a grip lies aslant across the palm, from between the thumb and the index finger to the heel of the hand, and the weapon leaves it on the thumb's side. How far aslant is
  the hand's to choose: square across it and past square an axe hangs back over the shoulder (`TILTS[0]`), well down along the palm a blade runs on from the arm in a thrust
  (`TILTS[-1]`), and between the two is every blow (`TILT`). Its edge faces the knuckles' side: a cut leads with them, and a knuckle-bow or a shell covers them.
- Under the PALM the sword-cane, whole, is the walking-stick it passes for: the hand laid over the silver knob, the stick going down out of the palm, free to lean in it any way. (So
  too the cutlass, stood on its point, when he kneels.)

Before, the weapon was fast in the hand at one slant, forty degrees below square, and the wrist had to do all the rest: at his ease with his stick, and in most blows, it was bent sixty to
eighty degrees toward the little finger, twice as far as a wrist goes.

A weapon is modelled in its own frame (model_arms.py): the grip on the line (0, y, 0.02), the business end down -y, its edge +z. `fist` and `palm` are the turns of that frame in the hand's,
and `place` where its origin then is: the middle of the fist on `SEAT`, or the middle of the knob (`KNOBS`) under the palm at `PALM`, and by degrees between the two as the weapon comes round
from the one to the other (`share`). src/render/weaponHold.ts does the same sums from the numbers bake.py writes. A clip keys the weapon, not the hand: motion/wrist.py finds the hand.
"""
import numpy as np

TILT = 50.0  # degrees: a grip's line in the fist below square to the forearm (0: across the palm as a hammer's; 90: on along the forearm)
TILTS = (-12.0, 12.0, 35.0, 58.0)  # from past square, a haft let lie back over his shoulder, to the flattest it lies: the fingers' closing is baked at these (body/holds.py)
LAY = (8.0, -10.0)  # degrees: how the palm lies on what the fist holds, at the wrist: toward the little finger, and back
CENTRE = np.array([0.012, -0.074, 0.0])  # the middle of the fist in the hand's frame (wrist at the origin, fingers down -y, palm toward +x, thumb toward +z)
SEAT = np.array([0.0, -0.06, 0.02])  # the same point in a weapon's own frame
PALM = np.array([0.0465, -0.073, 0.004])  # the middle of the knob under his palm, in the hand's frame...
KNOBS = {'cane': 0.026, 'cutlass': -0.021, 'axe': 0.218}  # ...and how far up its own line it is: three centimetres under the top of a stick's knob, or of the cutlass's cap or the axe's butt, that he bows over when he kneels
LEAN = (30.0, 0.0)  # degrees the stick runs off square to the palm as he stands with it: toward the fingers, and toward the thumb
SHARE = (0.30, 0.85)  # how far the weapon's line is out of the palm (its x in the hand's frame) as it leaves the fist, and when it is wholly under the palm


def fist(tilt=TILT):
    """(..., 3, 3) a weapon's axes in the hand's frame, its line `tilt` degrees below square: a turn about x."""
    t = np.radians(np.asarray(tilt, float))
    z, o = np.zeros_like(t), np.ones_like(t)
    along = np.stack([z, -np.sin(t), np.cos(t)], -1)  # the weapon's way out of the fist, by the thumb
    edge = np.stack([z, -np.cos(t), -np.sin(t)], -1)  # square to it, on the knuckles' side
    return np.stack([np.cross(-along, edge), -along, edge], -1) + 0 * o[..., None, None]


def palm(fingers=LEAN[0], thumb=LEAN[1]):
    """(..., 3, 3) the stick's axes in the hand's frame with its knob under the palm, leant by so many degrees toward the fingers and the thumb: come to from the fist the short way."""
    a, b = np.radians(np.asarray(fingers, float)), np.radians(np.asarray(thumb, float))
    a, b = np.broadcast_arrays(a, b)
    size = np.maximum(np.hypot(a, b), 1e-9)
    d = np.stack([np.cos(size), -np.sin(size) * a / size, np.sin(size) * b / size], -1)
    base = fist()
    return _aligned(-base[:, 1], d) @ base


def _aligned(u, v):
    """The shortest turns taking the unit vector `u` to `v` (..., 3)."""
    c = np.cross(np.broadcast_to(u, v.shape), v)
    w = (u * v).sum(-1)
    k = np.zeros(v.shape[:-1] + (3, 3))
    k[..., 0, 1], k[..., 0, 2], k[..., 1, 2] = -c[..., 2], c[..., 1], -c[..., 0]
    k -= np.swapaxes(k, -1, -2)
    return np.eye(3) + k + k @ k / (1 + w)[..., None, None]


def share(R):
    """(...) how much of the hold is the palm's, 0 in the fist and 1 with the knob under it, by which way the weapon runs in the hand."""
    u = np.clip((-R[..., 0, 1] - SHARE[0]) / (SHARE[1] - SHARE[0]), 0, 1)
    return u * u * (3 - 2 * u)


def knob(weapon='cane'):
    return np.array([0.0, KNOBS.get(weapon, KNOBS['cane']), 0.02])


def seat(R, weapon='cane'):
    """(..., 3) the point of the weapon that is held, in its own frame, turned in the hand by `R`."""
    return SEAT + (knob(weapon) - SEAT) * share(R)[..., None]


def centre(R):
    """(..., 3) where in the hand that point is."""
    return CENTRE + (PALM - CENTRE) * share(R)[..., None]


def place(R, weapon='cane'):
    """(..., 3) where a weapon's origin is in the hand's frame, turned there by `R`."""
    return centre(R) - (R @ seat(R, weapon)[..., None])[..., 0]


PINCH = np.array([0.034, -0.118, 0.042])  # what his thumb and his first finger hold between them, in the right hand's frame: a match's stick, a cartridge...
PINCHED = np.array([0.1, 0.3, 0.95])  # ...and which way it runs there, a round with its nose the other way


def pinched():
    """Where a round is in his right hand, its own y along the way it runs there (4x4)."""
    y = PINCHED / np.linalg.norm(PINCHED)
    x = np.cross(y, (0.0, 1.0, 0.0))
    x /= np.linalg.norm(x)
    m = np.eye(4)
    m[:3, :3] = np.column_stack([x, y, np.cross(x, y)])
    m[:3, 3] = PINCH
    return m


# What the left hand takes up (2026-12-22): each is modelled as a weapon is, its grip on (0, y, 0.02) and its business end down -y, and lies in the hand as a hand holds such a
# thing: a bottle across the palm with its neck by the thumb, a syringe like a dart with its plunger against the heel of the hand, a revolver along the forearm. For each:
# which way its -y and its +z go in the hand's frame (the left palm faces -x, the thumb +z), the point of it that is held, and where in the hand that point is.
OFF = {
    'gun': dict(down=(0, -1, 0), edge=(0, 0, 1), seat=(0, -0.078, -0.004), at=(-0.0125, -0.080, 0.014)),  # high on the stock, the web of the thumb under the hammer (model_revolver.py)
    'laudanum': dict(down=(0.10, 0.20, -0.97), edge=(-1, 0, 0), seat=(0, -0.140, 0.02), at=(-0.044, -0.082, -0.002)),
    'vial': dict(down=(0.10, 0.20, -0.97), edge=(-1, 0, 0), seat=(0, -0.118, 0.02), at=(-0.049, -0.083, -0.002)),  # an oil for the lantern (src/render/oilVessels.ts), held as the Laudanum is, lower on its belly
    'syringe': dict(down=(-0.05, -0.92, 0.38), edge=(-1, 0, 0), seat=(0, -0.110, 0.02), at=(-0.036, -0.095, 0.012)),
    'flask': dict(down=(0.12, 0.25, -0.96), edge=(-1, 0, 0), seat=(0, -0.150, 0.02), at=(-0.056, -0.086, -0.002)),
    'powder': dict(down=(0.25, -0.55, -0.80), edge=(-0.8, -0.6, 0), seat=(0, -0.100, 0.03), at=(-0.045, -0.104, 0.006)),
    'match': dict(down=(-0.30, -0.86, 0.41), edge=(0, 0.4, 0.9), seat=(0, -0.035, 0.02), at=(-0.034, -0.118, 0.042)),
    'book': dict(down=(1, 0, 0), edge=(0, -1, 0), seat=(0, -0.102, 0.09), at=(-0.030, -0.098, 0.004)),
    'oilcloth': dict(down=(0.06, 0.14, -0.99), edge=(-1, 0, 0), seat=(0, -0.050, 0.02), at=(-0.036, -0.086, -0.002)),  # wound about a blade that runs through his fist to the little finger's side (clips/coat.py)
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

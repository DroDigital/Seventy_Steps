"""The investigator's joint frame in the game's axes (y up, +z ahead, his right at -x), as src/render/playerFrame.ts hangs it: bake.py writes this table to
src/data/player/playerIndex.ts. The body, the weapons, the solver of the clips and the baker all read it here, so none of them keeps its own copy of a number.

Every joint is a group at a fixed offset from its parent, turned by a rotation the clip sets; only the pelvis (`body`) also moves. A game joint at rest
has no rotation, so the frames of all joints at rest are the world's: a point of a part (given in its joint's frame, as the TypeScript builds it) is at
the joint's world position plus itself.
"""
import numpy as np

# skeleton('humanoid', { hip: 0.92, shoulder: [0.18, 0.565], hipX: 0.11, neck: [0.64, 0], leg: 0.91, thigh: 0.42, upper: 0.3, fore: 0.28, ankle: 0.08, ... }) (to the sole of the boot he wears: 1 cm under what LEG and ANKLE say here; the joints are the same)
HIP, SHOULDER_X, SHOULDER_Y, HIP_X, NECK_Y = 0.92, 0.18, 0.565, 0.11, 0.64  # (2026-12-22: the shoulders are a man's, 36 cm between the joints; they were 56)
LEG, THIGH, UPPER, FORE, ANKLE = 0.9, 0.42, 0.30, 0.28, 0.07
SHIN = LEG - THIGH
CHEST_Y = 0.30  # 2026-12-22: the ribs turn on the waist here, above the belt: a blow winds the shoulders past the hips
CLAV = (0.025, 0.525, 0.02)  # the collarbone's root in the torso's frame (his left; the right mirrored): a reach takes the shoulder with it
TOE = (0.0, -0.052, 0.135)  # the ball of the foot in the ankle's frame: the heel comes up over it

# name: (parent, offset from the parent in the parent's frame, game axes). `body` is at the figure's root (the feet) at height HIP.
JOINTS = {
    'body':   (None,    (0, HIP, 0)),
    'torso':  ('body',  (0, 0, 0)),
    'chest':  ('torso', (0, CHEST_Y, 0)),
    'head':   ('chest', (0, NECK_Y - CHEST_Y, 0)),
    'clavR':  ('chest', (-CLAV[0], CLAV[1] - CHEST_Y, CLAV[2])),
    'armR':   ('clavR', (CLAV[0] - SHOULDER_X, SHOULDER_Y - CLAV[1], -CLAV[2])),
    'elbowR': ('armR',  (0, -UPPER, 0)),
    'handR':  ('elbowR', (0, -FORE, 0)),
    'clavL':  ('chest', (CLAV[0], CLAV[1] - CHEST_Y, CLAV[2])),
    'armL':   ('clavL', (SHOULDER_X - CLAV[0], SHOULDER_Y - CLAV[1], -CLAV[2])),
    'elbowL': ('armL',  (0, -UPPER, 0)),
    'handL':  ('elbowL', (0, -FORE, 0)),
    'legR':   ('body',  (-HIP_X, 0, 0)),
    'kneeR':  ('legR',  (0, -THIGH, 0)),
    'footR':  ('kneeR', (0, ANKLE + THIGH - LEG, 0)),
    'toeR':   ('footR', TOE),
    'legL':   ('body',  (HIP_X, 0, 0)),
    'kneeL':  ('legL',  (0, -THIGH, 0)),
    'footL':  ('kneeL', (0, ANKLE + THIGH - LEG, 0)),
    'toeL':   ('footL', TOE),
    'skirtR': ('body',  (0, 0, 0)),
    'skirtL': ('body',  (0, 0, 0)),
    'lantern': ('torso', (0.29, -0.005, 0.02)),  # what the lantern hangs from at the belt: it swings (clips: lantern.py), its pivot is where the strap ends
    'hold':   ('handR', (0, 0, 0)),  # the weapon in his right hand (2026-12-23): its turn there is the clip's, its place follows from that turn (grip.place, src/render/weaponHold.ts)
}
ORDER = list(JOINTS)  # parents before children

def rest_world():
    """Each joint's world position at rest, game axes."""
    out = {}
    for j, (p, off) in JOINTS.items():
        out[j] = np.array(off, float) + (out[p] if p else 0)
    return out

REST = rest_world()

# ---- turns ------------------------------------------------------------------------------------------------------------------------------------------------

def quat_to_mat(q):
    w, x, y, z = q / np.linalg.norm(q)
    return np.array([[1 - 2*(y*y + z*z), 2*(x*y - z*w), 2*(x*z + y*w)], [2*(x*y + z*w), 1 - 2*(x*x + z*z), 2*(y*z - x*w)], [2*(x*z - y*w), 2*(y*z + x*w), 1 - 2*(x*x + y*y)]])

def mat_to_quat(m):
    m = np.asarray(m, float)
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        q = np.array([s / 4, (m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s])
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = np.sqrt(1 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        q = np.array([(m[2, 1] - m[1, 2]) / s, s / 4, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s])
    elif m[1, 1] > m[2, 2]:
        s = np.sqrt(1 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        q = np.array([(m[0, 2] - m[2, 0]) / s, (m[0, 1] + m[1, 0]) / s, s / 4, (m[1, 2] + m[2, 1]) / s])
    else:
        s = np.sqrt(1 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        q = np.array([(m[1, 0] - m[0, 1]) / s, (m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, s / 4])
    return q / np.linalg.norm(q)

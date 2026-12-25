"""
The Great One's hands (docs/creature_models/great_ones.md): Tripo's own, grown by a quarter (great_ones_body.py), their fingers free of one
another and closed joint by joint as Hypnos's are (hypnos_fingers.py, which reads this table): a dancer speaks with them.

    FINGERS          the bones of each finger, its side's letter after them
    line(finger)     its joints and its tip, on the left hand
    THEIRS           Tripo's finger bones, each as one of these
"""

from __future__ import annotations

import numpy as np

JOINTS = {  # the left hand's joints, metres: Tripo's rig's, both sides' mean, where the grown hand has them
    'th': ((0.7305, 1.9783, 0.1229), (0.7239, 1.9059, 0.1844), (0.7253, 1.8151, 0.2039)),
    'in': ((0.8624, 1.8267, 0.1557), (0.9156, 1.7377, 0.1684), (0.9187, 1.6406, 0.1812)),
    'mi': ((0.8819, 1.8183, 0.0867), (0.9268, 1.7007, 0.1061), (0.9089, 1.5976, 0.1174)),
    'ri': ((0.8753, 1.8053, 0.0288), (0.8752, 1.6751, 0.0482), (0.8458, 1.5929, 0.0613)),
    'pi': ((0.8464, 1.8007, -0.0212), (0.8433, 1.6914, 0.0027), (0.8108, 1.6252, 0.0187)),
}
TIPS = {'th': (0.7333, 1.6945, 0.2079), 'in': (0.9182, 1.5327, 0.1907), 'mi': (0.8972, 1.5018, 0.1501), 'ri': (0.8467, 1.5327, 0.1021), 'pi': (0.7918, 1.5492, 0.0422)}
FINGERS = {k: [f'{k}{i}' for i in (1, 2, 3)] for k in JOINTS}
THEIRS = {f'{s}_{theirs}{i}': f'{ours}{i}{s}' for s in 'LR' for i in (1, 2, 3)
          for theirs, ours in (('Thumb', 'th'), ('Index', 'in'), ('Mid', 'mi'), ('Ring', 'ri'), ('Pinky', 'pi'))}


def line(finger):
    return [np.array(p) for p in (*JOINTS[finger], TIPS[finger])]

"""
Erich Zann's eyes (tools/creatures/wear.py): "his blue eyes were bulging, glassy, and sightless" (The Music of Erich Zann), and so the generator made them.
They are left as they are and lit enough to be found in the dark of the room; the ones his painter drew lay over them as flat blue patches.
"""

from wear_lit import eyeballs

EYES_OF_HIS = ((0.0406, 1.2649, 0.317), 0.028), ((-0.0437, 1.2558, 0.318), 0.028)
DROPPED = {'base': [*EYES_OF_HIS]}
LIT = {'base': eyeballs(EYES_OF_HIS, 0.5)}
EYED = [at for at, _ in EYES_OF_HIS]  # (no anchor of the model is named for them: it is the window that is fought)

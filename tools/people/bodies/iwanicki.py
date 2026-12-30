"""
Father Iwanicki of St. Stanislaus' (docs/those_who_wait/iwanicki.md): fifty, broad, short in the neck, bareheaded; his cassock hitched up into a belt, his cuffs turned back.
He is laid out as the fifteen are, but for his head: theirs are pressed down under a hat, and his is seen whole.
"""
import numpy as np

HANDS = ((8, -57, 74), (-18, -53, 72))
EYES = (-36, 1696, 34, 1698)

NECK, CHIN = 1.545, 1.6  # between these heights the collar goes over into the head
TALLER, NARROWER = 1.135, 0.945


def laid(kit, rig, takes):
    from body import as_the_fifteen
    fifteen = as_the_fifteen(rig, takes, {})

    def place(P, which):
        out, joints, shares = fifteen(P, which)
        x, y, _ = out.T
        head = kit.ramp(NECK, CHIN, y) * (np.abs(x) < 0.2)
        out[:, 0] *= 1 - (1 - NARROWER) * head
        out[:, 1] += head * (y - NECK) * (TALLER - 1)
        return out, joints, shares
    return place

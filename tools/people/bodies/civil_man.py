"""
The man at the shore end of the planks, in Zadok Allen's night (docs/IN_YOUR_CARE.md 4.3): sixty, narrow in the head, bareheaded, in a black Sunday overcoat with a velvet collar.
He is laid out as the fifteen are, but for his head: theirs are pressed down under a hat, and his is seen whole (as Father Iwanicki's is).
"""
import numpy as np

NECK, CHIN = 1.545, 1.6  # between these heights the collar goes over into the head
TALLER, NARROWER = 1.12, 0.94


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

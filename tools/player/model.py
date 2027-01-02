"""The investigator's parts, assembled: each a Shape in the frame of the joint it hangs from, with the texture the game draws it in, whether it glows, and
the group that decides when it is shown (`gear`, the lantern, always; `arm:<id>` the weapon in hand; `gun`, `holstered`, `flash`, `flame`; `prop:<id>` what a hand
takes up for a move). bake.py writes them to the game. His body is not among them, nor the satchel, the holster and the straps he wears over the coat: tools/player/body/ builds those.
"""
from dataclasses import dataclass
from kit import Shape, merge
import model_arms as A
import model_gear as G
import model_revolver as V
import frame as F
import grip


TUCKED = ((0.185, 0.27, 0.06), (0.8547, 0.5159, 0.0000, 0.0586))  # where his sheath goes when the left hand is wanted: through the belt at the left hip, its foot out behind him


@dataclass
class Part:
    name: str
    joint: str
    tex: str  # the world texture kind it is drawn in
    group: str
    shape: Shape
    emissive: float = 0.0
    at: tuple = (0.0, 0.0, 0.0)  # where the part's own origin sits in the joint's frame...
    turn: tuple = (1.0, 0.0, 0.0, 0.0)  # ...and how it is turned there (w, x, y, z)


def placed(m):
    """A place as a part has it."""
    return {'at': tuple(float(v) for v in m[:3, 3]), 'turn': tuple(float(v) for v in F.mat_to_quat(m[:3, :3]))}


def parts(holstered):
    """`holstered`: where the revolver's grip stands out of its holster, in the torso's frame (tools/player/body/gear.py)."""
    out = []
    add = lambda *a, **k: out.append(Part(*a, **k))
    add('lantern', 'lantern', 'cloth', 'gear', merge(G.lantern()))
    add('chain', 'lantern', 'cloth', 'gear', merge(G.chain()))
    for wid, (tex, build) in A.WEAPONS.items():
        add(f'arm_{wid}', 'hold', tex, f'arm:{wid}', merge(build()))  # in its own frame, on a joint of its own (grip.py)
    held = lambda pid: placed(grip.off_hand(pid))  # as his left hand holds it
    muzzle = grip.off_hand('gun') @ (0, -0.32, 0.03, 1)
    add('gun', 'handL', 'cloth', 'gun', merge(V.revolver()), **held('gun'))
    add('flash', 'handL', 'flesh', 'flash', merge(G.flash()), emissive=1.0, at=tuple(float(v) for v in muzzle[:3]))
    add('holstered', 'torso', 'cloth', 'holstered', merge(V.in_holster()), **placed(holstered))
    add('tucked', 'torso', 'cloth', 'tucked', merge(A.cane_sheath()), at=TUCKED[0], turn=TUCKED[1])  # the sheath through the back of his belt while the left hand has something else to do
    add('flame', 'lantern', 'cloth', 'flame', merge(G.flame()), emissive=1.0, at=(0.0, G.FLAME_Y, 0.0))
    for pid, build in (('flask', G.oil_flask), ('laudanum', G.laudanum_bottle), ('syringe', G.syringe), ('powder', G.powder_packet), ('oilcloth', G.oilcloth), ('match', G.match), ('book', G.book), ('sheath', A.cane_sheath)):
        add(f'prop_{pid}', 'handL', 'cloth', f'prop:{pid}', merge(build()), emissive=0.6 if pid in ('syringe', 'match') else 0.0, **held(pid))
    add('prop_round', 'handR', 'cloth', 'prop:round', merge(V.cartridge()), **placed(grip.pinched()))  # a round on its way to the revolver, in his right
    return out

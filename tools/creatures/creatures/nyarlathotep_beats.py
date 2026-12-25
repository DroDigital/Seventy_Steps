"""
The frames of the change at three tenths of him, which both of Nyarlathotep's bodies keep (docs/creature_models/nyarlathotep.md, "At 30% he takes off his
face"; docs/PHASE_CHANGES.md): the Pharaoh's `phase` clip, played by what he leaves standing (render/models/modelHusk.ts), and the Crawling Chaos's first
move, `nyar_unmask`, on the same frames. Metres, at his post.
"""

FRAMES = 210
STOPS = 12  # he looks at where you struck him, and then at you
LETS = 30  # what he holds is let go of, and stays on the air
TAKES = 52  # both hands are at the crown
OFF = 66  # the face comes away, and there is no head behind it
DOWN = 108  # it has been brought down before him, and looks at you
FILLS = 88  # something fills the robe
COVERS = 114  # the grey linen has gone over the white
DARK = 128  # the crown goes out; from here on the face is in another hand
RISES = 186  # it has stood up
HELD = (0.0, 1.47, 0.44)  # where the face is then, its middle
HELD_ROT = (-7.0, 0.0, 0.0)

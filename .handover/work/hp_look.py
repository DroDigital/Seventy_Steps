import sys; sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures']
import numpy as np
import wear_retouch as r, wear_sheet
from PIL import Image
p = r.Picture('high_priest_eldritch', np.asarray(Image.open(wear_sheet.downloaded('high_priest_eldritch')).convert('RGB')).astype(np.float32) / 255 if False else np.asarray(Image.open(wear_sheet.downloaded('high_priest_eldritch')).convert('RGB')))
q, n = p.at
x, y, z = np.abs(q[..., 0]), q[..., 1], q[..., 2]
on = p.laid
h = np.degrees(np.arctan2(p.ab[..., 1], p.ab[..., 0]))
def say(name, m):
    m = m & on
    print(f"{name:26s} {m.sum():7d}  L {np.percentile(p.L[m],[5,25,50,75,95]).round(2)}  strength {np.percentile(p.strength[m],[5,50,95]).round(3)}  hue {np.percentile(h[m],[5,50,95]).round(0)}")
say('back', (z < -0.08) & (y > .28) & (y < .5) & (x < .12))
say('back upper arm', (z < -0.05) & (y > .4) & (y < .58) & (x > .15))
say('flank', (z < 0.0) & (y > .25) & (y < .36) & (x > .15))
say('belly', (z > .15) & (y > .24) & (y < .34) & (x < .10))
say('breast', (z > .10) & (y > .40) & (y < .55) & (x < .06))
say('breast side', (z > .05) & (z < .16) & (y > .38) & (y < .58) & (x > .16) & (x < .24))
say('paws', (z > .16) & (y > .27) & (y < .45) & (x > .17))
say('forearm', (z > .0) & (z < .14) & (y > .36) & (y < .55) & (x > .25))
say('veil', (y > .66) & (y < .84))
say('scalp', (y > .93))
say('fringe back', (y > .58) & (y < .62) & (z < -.05))

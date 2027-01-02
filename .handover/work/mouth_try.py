import sys
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import bpy  # noqa
import numpy as np
from PIL import Image
import shoggoth_paint as sp
b = sp.generated('azathoth_mouth')
print('extent', np.round(b.P.min(0), 2), np.round(b.P.max(0), 2))
Image.fromarray(sp.mouth()).save('/tmp/claude-0/s/094454384426/scratchpad/shots/mouth.png')

import sys, io
sys.path[:0] = ['/home/user/Seventy_Steps/tools/people', '/home/user/Seventy_Steps/tools/creatures']
from pathlib import Path
from source import Source
from PIL import Image
s = Source(Path('/home/user/Seventy_Steps/tools/people/build/investigator.glb'))
print(len(s.P), len(s.T), s.tex.shape, len(s.picture))
Image.fromarray(s.tex).resize((1400, 1400), Image.LANCZOS).save('/tmp/claude-0/s/094454384426/scratchpad/shots/inv_tex.png')

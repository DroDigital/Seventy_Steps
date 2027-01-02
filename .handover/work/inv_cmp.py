import sys; sys.path[:0]=['/home/user/Seventy_Steps/tools/player/body']
import numpy as np, build, studio
s=studio.figure() if hasattr(studio,'figure') else None
print([n for n in dir(studio) if not n.startswith('_')])

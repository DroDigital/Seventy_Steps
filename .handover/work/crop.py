"""crop.py <in> <out> x y w h scale"""
import sys
from PIL import Image
i, o, x, y, w, h, s = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:8])
Image.open(i).crop((x, y, x + w, y + h)).resize((w * s, h * s), Image.NEAREST).save(o)

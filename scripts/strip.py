# A strip of film frames. python3 strip.py <dir> <out> <cols> <width> <n,n,n...>
import sys
from PIL import Image, ImageDraw
d, out, cols, width = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
ns = [int(n) for n in sys.argv[5].split(',')]
ims = [Image.open(f'{d}/{n:03d}.png').convert('RGB') for n in ns]
h = round(ims[0].height * width / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * (width + 4), rows * (h + 4)), (60, 60, 60))
for i, im in enumerate(ims):
    im = im.resize((width, h), Image.NEAREST if im.width % width == 0 and im.width != width else Image.LANCZOS)
    ImageDraw.Draw(im).text((6, 4), str(ns[i]), fill=(255, 255, 0))
    sheet.paste(im, ((i % cols) * (width + 4) + 2, (i // cols) * (h + 4) + 2))
sheet.save(out)
print(sheet.size)

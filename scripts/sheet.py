# A contact sheet. usage: sheet.py out.png cols width file...
import sys
from PIL import Image, ImageDraw
out, cols, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]
h = round(w * ims[0].height / ims[0].width)
rows = -(-len(ims) // cols)
sheet = Image.new('RGB', (cols * (w + 4), rows * (h + 18)), (60, 60, 60))
d = ImageDraw.Draw(sheet)
for i, (im, f) in enumerate(zip(ims, files)):
    x, y = (i % cols) * (w + 4), (i // cols) * (h + 18)
    sheet.paste(im.resize((w, h), Image.LANCZOS), (x, y + 14))
    d.text((x + 2, y + 1), f.split('/')[-1].replace('.png', ''), fill=(255, 255, 255))
sheet.save(out)

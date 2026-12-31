"""sheet.py <out.png> <label=picture> ...: pictures side by side on grey, each with its name under it. Run with python -I."""
import sys
from PIL import Image, ImageDraw

out, items = sys.argv[1], [a.split('=', 1) for a in sys.argv[2:]]
n = len(items)
cols = min(6, n)
rows = (n + cols - 1) // cols
W, H = 330, 380
s = Image.new('RGB', (cols * W, rows * H), (74, 74, 78))
d = ImageDraw.Draw(s)
for k, (name, path) in enumerate(items):
    x, y = (k % cols) * W, (k // cols) * H
    try:
        i = Image.open(path).convert('RGBA')
        i.thumbnail((W - 6, H - 26))
        s.paste(i, (x + (W - i.width) // 2, y + (H - 22 - i.height) // 2), i)
    except Exception as e:
        d.text((x + 8, y + 40), str(e)[:40], fill=(255, 120, 120))
    d.text((x + 8, y + H - 18), name, fill=(235, 235, 235))
s.save(out)
print(out, s.size)

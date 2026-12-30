# TEMPORARY (pull request 537): photographs the screen each second, and says when it stood still
import sys, time
from PIL import ImageGrab, ImageChops
secs, t0, last, row = float(sys.argv[1]), time.time(), None, []
while time.time() - t0 < secs:
    a = time.time()
    im = ImageGrab.grab().convert('L').resize((640, 480))
    if last is not None:
        row.append((round(a - t0), sum(1 for v in ImageChops.difference(im, last).getdata() if v > 8)))
    last = im
    time.sleep(max(0, 1 - (time.time() - a)))
print('SCREEN ' + ' '.join(f'{t}:{c}' for t, c in row))

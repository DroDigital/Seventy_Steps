# TEMPORARY (pull request 537): photographs the screen each second, and says when it stood still
import base64, io, sys, time
from PIL import ImageGrab, ImageChops
secs, t0, last, row = float(sys.argv[1]), time.time(), None, []
shots = [30, 45, 62, 66, 70, 80, 100, 120]
while time.time() - t0 < secs:
    a = time.time()
    whole = ImageGrab.grab()
    im = whole.convert('L').resize((640, 480))
    if shots and a - t0 >= shots[0]:
        shots.pop(0)
        out = io.BytesIO()
        whole.convert('RGB').resize((480, 360)).save(out, 'JPEG', quality=50)
        print(f'SHOT {a - t0:.0f} {base64.b64encode(out.getvalue()).decode()}', flush=True)
    if last is not None:
        row.append((round(a - t0), sum(1 for v in ImageChops.difference(im, last).getdata() if v > 8)))
    last = im
    time.sleep(max(0, 1 - (time.time() - a)))
print('SCREEN ' + ' '.join(f'{t}:{c}' for t, c in row))

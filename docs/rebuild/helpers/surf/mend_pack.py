f = 'lib/pack.py'
t = open(f, encoding='utf8').read()
b = t.index('import os')
t = '''"""
A page written out (docs/FINISH.md, docs/SURFACES.md):
  <kind>.webp       colour, display sRGB, no alpha
  <kind>_form.webp  the surface's form. A and G: the unit normal's x (to the picture's right) and y (up the picture), 0.5 + 0.5 v; R: how open it lies to the sky (1 open, 0 a
                    hollow's floor); B: gloss
  <kind>_deep.webp  its height, grey, half the breadth: 0 its lowest, 255 its highest, `relief` metres between them (data/surfaces.ts)

WebP keeps what is bright and dark at every pixel, and alpha, but colour only at every second: the lean laid in red and green came back four degrees wrong, whatever the quality.
So its two halves stand in alpha and in green (which carries the brightness), and the two that are broad by nature, the openness and the gloss, in red and blue, at every second pixel.
"""
''' + t[b:]


def s(a, b, c=1):
    global t
    assert t.count(a) == c, (t.count(a), a)
    t = t.replace(a, b)


s("    form = np.stack([0.5 - 0.5 * dx * z, 0.5 - 0.5 * dy * z, op, np.clip(s.gloss, 0, 1)], -1)\n", "    form = np.stack([_second(op), 0.5 - 0.5 * dy * z, _second(s.gloss), 0.5 - 0.5 * dx * z], -1)\n")
s("quality=COLOUR, method=4, use_sharp_yuv=True)", "quality=COLOUR, method=4)")
s("quality=FORM, method=4, alpha_quality=90, exact=True, use_sharp_yuv=True)", "quality=FORM, method=4, alpha_quality=92, exact=True)")
s("def write(out, kind, s):\n", '''def _second(a):
    """At every second pixel, led smoothly between."""
    n = a.shape[0]
    b = np.clip(a, 0, 1).reshape(n // 2, 2, n // 2, 2).mean((1, 3)).astype(np.float32)
    return np.asarray(Image.fromarray(b).resize((n, n), Image.BILINEAR))


def write(out, kind, s):
''')
open(f, 'w', encoding='utf8').write(t)

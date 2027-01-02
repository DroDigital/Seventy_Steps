import re
f = 'tools/surfaces/see.py'
t = open(f, encoding='utf8').read()
a = "    f = np.asarray(Image.open(f'{d}/{k}_form.webp').convert('RGBA'), np.float32) / 255\n"
assert t.count(a) == 1
t = t.replace(a, "    f = (np.asarray(Image.open(f'{d}/{k}_form.webp').convert('RGBA'), np.float32) / 255)[..., [3, 1, 0, 2]]  # lean right, lean up, open, gloss (lib/pack.py)\n")
open(f, 'w', encoding='utf8').write(t)
f = 'docs/SURFACES.md'
t = open(f, encoding='utf8').read()
for a, b in (("R, G: the lean of the surface; B: openness; A: gloss | the normal's x (right) is `2R-1`", "A, G: the lean of the surface; R: openness; B: gloss | the normal's x (right) is `2A-1`"),
             ("It is the prop's sheet too (lean right, lean up, open, gloss), so one piece of shader reads both.", "The lean stands in alpha and green because WebP keeps only those at every pixel: laid in red and green it came back 4 degrees wrong on average, so 1.8. A prop's sheet still has the older order (R, G lean; B open; A gloss): the shader must be told which it reads, until the two are made alike.")):
    assert t.count(a) == 1, a
    t = t.replace(a, b)
t, n = re.subn(r'\b104\b(?= (?:kinds|pages|surfaces))', '103', t)
print('104 made 103 in', n, 'places of SURFACES.md')
open(f, 'w', encoding='utf8').write(t)

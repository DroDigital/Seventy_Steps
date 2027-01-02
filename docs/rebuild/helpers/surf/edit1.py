import re
def sub(f, pairs):
    t = open(f, encoding='utf8').read()
    for a, b in pairs:
        assert t.count(a) == 1, (f, t.count(a), a[:70])
        t = t.replace(a, b)
    open(f, 'w', encoding='utf8').write(t)

sub('lib/draw.py', [("""        pts = np.asarray(pts, float)
        for i in range(len(pts)):
            self.dot(pts[i], (w0""", """        pts = np.asarray(pts, float)
        far = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))])
        k = max(len(pts), int(far[-1] / (max(min(w0, w1), self.metres / self.n) * 0.35)) + 2)  # its dots so near that none is seen
        pts = np.stack([np.interp(np.linspace(0, far[-1], k), far, pts[:, i]) for i in (0, 1)], 1)
        for i in range(k):
            self.dot(pts[i], (w0""")])

# tide marks are lines left by the wet, hardly a darker ground within them
sub('kinds/walls.py', [("""        w.stain(s, smooth(level, level + 0.1, f) * 0.5 + smooth(0.016, 0, np.abs(f - level)) * noise(N, 14, seed + 5, 3), brown, tide * 0.32)""",
"""        w.stain(s, smooth(level, level + 0.1, f) * 0.22 + smooth(0.012, 0, np.abs(f - level)) * noise(N, 14, seed + 5, 3) ** 0.6, brown, tide * 0.34)"""),
("""    w.stain(s, smooth(0.6, 1, noise(N, 4, seed + 3, 4)), (0.13, 0.12, 0.10), 0.16)
    return s""", """    w.stain(s, smooth(0.5, 1, noise(N, 4, seed + 3, 4, (1, 1.8))), (0.15, 0.14, 0.115), 0.10)
    return s"""),
("""    w.stain(s, smooth(0.75, 1, noise(N, 4, seed + 9, 4)), (0.10, 0.11, 0.085), 0.16)  # mould""",
"""    w.stain(s, smooth(0.72, 1, noise(N, 4, seed + 9, 4)) * smooth(0.45, 0.8, noise(N, 75, seed + 10, 3)), (0.10, 0.11, 0.085), 0.4)  # mould, in its specks"""),
("(0.46, 0.455, 0.36), p.astype(np.float32), (0.225, 0.285, 0.185), 0.13, brown=0.9)", "(0.455, 0.44, 0.35), p.astype(np.float32), (0.255, 0.285, 0.205), 0.13, brown=0.8)"),
])

sub('kinds/joinery.py', [
("""    w.stain(s, smooth(0.6, 1, noise(N, 5, 64, 4)), (0.10, 0.075, 0.055), 0.22)""", """    w.stain(s, smooth(0.55, 1, noise(N, 6, 64, 4, (1, 2.5)) + L.each(lambda r: r.uniform(-0.2, 0.2))), (0.10, 0.075, 0.055), 0.16)"""),
("""        gone = smooth(0.62, 0.7, 0.5 * noise(N, 26, 97, 4) + 0.5 * noise(N, 5, 98, 3) + 0.25 * w.proud(s, 0.012) - 0.02)""",
"""        gone = smooth(0.74, 0.79, 0.5 * noise(N, 44, 97, 4, (1, 1.6)) + 0.42 * noise(N, 6, 98, 3) + 0.34 * w.proud(s, 0.012))"""),
])

sub('kinds/far.py', [
# onyx: the bands broad and few, as the old drawing had them, the fine ones a whisper between
("""    bands = photo('Onyx013', 512, 2.0)
    w.even(bands, 0.5, 0.4, 0.9)
    w.tone(bands, 0.26, 0.12, 0.35)
    fine = photo('Onyx013', 256, 1.0).tiled(2)
    w.tone(fine, 0.24, 0.09, 0.35)
    fine.metres = 2.0
    s = L.dress(dark_bed(0.03), [bands, fine],""", """    fine = photo('Onyx013', 512, 2.0)
    w.even(fine, 0.5, 0.4, 0.9)
    w.tone(fine, 0.15, 0.035, 0.3)
    s = L.dress(dark_bed(0.03), [fine],"""),
("""    broad = noise(N, 3.5, 422, 4)
    s.rgb *= (0.72 + 0.5 * broad)[..., None]
""", """    spin = L.each(lambda r: r.uniform(0, TAU))
    along = L.X * np.cos(spin) + L.Y * np.sin(spin) + 0.55 * (noise(N, 4, 422, 3) - 0.5) + 0.05 * (noise(N, 14, 425, 2) - 0.5)
    at = along * L.each(lambda r: r.uniform(1.1, 2.0)) + L.each(lambda r: r.random())
    pale = np.zeros((N, N), np.float32)
    for off, wide, a_ in ((0.0, 0.055, 1.0), (0.13, 0.016, 0.6), (-0.10, 0.011, 0.5), (0.46, 0.030, 0.55), (0.53, 0.008, 0.4)):  # each block's own few bands, the same seam cut at another slant
        q = np.abs((at - off + 0.5) % 1 - 0.5)
        pale += a_ * np.exp(-(q / wide) ** 2)
    pale = np.clip(pale * (0.45 + 0.75 * noise(N, 7, 426, 4)), 0, 1)
    s.rgb += (np.array([0.47, 0.465, 0.455], np.float32) * (0.9 + 0.5 * (s.rgb.mean(-1, keepdims=True) - 0.15)) - s.rgb) * (pale * 0.85 * L.on)[..., None]
"""),
("    w.tone(s, 0.29, 0.105, 0.9, (0.31, 0.31, 0.33), 0.2)", "    w.tone(s, 0.22, 0.10, 0.9, (0.31, 0.31, 0.33), 0.2)"),
# obsidian: fewer rings, more of the face plain
("    phase = q * fine * (7 + 5 * rng.random(k))[ids] * TAU / (1 + 0.5 * q)\n    ripple = (0.5 + 0.5 * np.sin(phase)) ** 2 * np.exp(-1.0 * q)",
 "    phase = q * fine * (7 + 5 * rng.random(k))[ids] * TAU / (1 + 0.5 * q)\n    ripple = (0.5 + 0.5 * np.sin(phase)) ** 2 * np.exp(-1.0 * q) * smooth(0.35, 0.75, noise(N, 6, 457, 3)) * smooth(0.06, 0.3, q)"),
# a shelf's edge is scalloped by chance, never a star
("    lobes = 1 + 0.09 * np.sin(5 * a + ph[0]) + 0.05 * np.sin(9 * a + ph[1]) + 0.03 * np.sin(17 * a + ph[2])",
 "    lobes = np.ones_like(a)\n    for f, g in ((2, 0.09), (3, 0.07), (4, 0.04), (7, 0.035), (11, 0.03), (16, 0.025), (23, 0.015)):\n        lobes = lobes + g * rng.uniform(0.2, 1) * np.sin(f * a + rng.random() * TAU)"),
# lava: one flow, not plates of two colours
("    s.rgb *= L.each(lambda r: r.uniform(0.85, 1.15), 0.4)[..., None]", "    s.rgb *= L.each(lambda r: r.uniform(0.93, 1.07), 0.5)[..., None]"),
("    smoothed = smooth(0.35, 0.6, noise(N, 4, 515, 3))", "    smoothed = 0.3 + 0.7 * smooth(0.2, 0.8, noise(N, 4, 515, 3))"),
("    return w.tone(s, 0.24, 0.085, 1.0)\n\n\n@kind('starstone'", "    return w.tone(s, 0.215, 0.07, 1.0)\n\n\n@kind('starstone'"),
])

sub('kinds/masonry.py', [
("""    s = grown(['castle_wall_varriation'], 7, mirror=False)
    w.even(s, 0.5, 0.7)
    various(s, 0.2, 0.03, 0.22, 8)""", """    s = grown(['castle_wall_varriation', 'rabdentse_ruins_wall'], 7)
    w.even(s, 0.25, 0.8)
    various(s, 0.2, 0.03, 0.22, 8)"""),
("""    s = grown(['medieval_red_brick'], 12, mirror=False)
    w.even(s, 0.3, 0.8, 0.9)
    various(s, 0.24, 0.05, 0.16, 13)
    w.tone(s, 0.31, 0.105, 0.72)
    w.grime(s, 0.4)
    w.salt(s, 0.35, 14, 0.06)
    return s""", """    s = grown(['medieval_red_brick', 'church_bricks_02'], 12)
    w.even(s, 0.3, 0.8, 0.9)
    various(s, 0.34, 0.06, 0.16, 13)
    w.tone(s, 0.29, 0.105, 0.72)
    w.grime(s, 0.6)
    fallen = smooth(0.66, 0.8, 0.6 * noise(N, 26, 16, 3) + 0.4 * noise(N, 4, 17, 4)) * w.sunk(s, 0.02)  # the lime gone out of the joints
    s.h -= 0.012 * fallen
    w.dim(s, fallen, 0.35)
    w.runs(s, 18, 40, (0.3, 1.3), (0.015, 0.06), 0.66, a=0.55)
    w.soot(s, 0.34, 19, 5)
    w.salt(s, 0.35, 14, 0.06)
    w.wear(s, 0.2)
    return w.tone(s, 0.28, 0.1)"""),
("""    s = grown(['worn_brick_wall'], 15, mirror=False)
    w.even(s, 0.3, 0.8, 0.8)
    w.tone(s, 0.25, 0.085, 0.9, (0.36, 0.24, 0.18), 0.45)""", """    s = grown(['castle_brick_02_red'], 15, 4.5, times=3, mirror=False)
    w.even(s, 0.25, 0.85, 0.9)
    various(s, 0.2, 0.05, 0.14, 16)
    w.tone(s, 0.25, 0.085, 0.55, (0.36, 0.25, 0.19), 0.3)"""),
("    w.salt(s, 0.55, 20, 0.1)\n", "    w.salt(s, 0.42, 20, 0.12, (0.50, 0.49, 0.455), 9)\n"),
])
t = open('kinds/masonry.py', encoding='utf8').read()
a = t.index("@kind('ashlar'"); b = t.index("@kind('castle'")
t = t[:a] + '''def hammered(s, L, seed, margin=0.035, deep=0.007):
    """Rock-faced work: each stone's middle left standing as the hammer left it within a margin drafted smooth."""
    f = 0.55 * noise(N, 16, seed, 4) + 0.45 * noise(N, 48, seed + 1, 3)
    m = smooth(margin, margin * 2.2, L.d + 0.012 * (noise(N, 30, seed + 2, 3) - 0.5))
    s.h += m * (deep * (0.55 + 1.3 * f))
    return m


@kind('ashlar', 'granite ashlar: squared courses a foot and more high, hammer-dressed within a drafted margin, close-jointed, rust-wept and lichened')
def ashlar():
    L = Lay(N, M, 51)
    for x, y, a, b in courses(L.rng, [0.45, 0.36, 0.5, 0.4, 0.34, 0.46, 0.38, 0.42, 0.33, 0.36], lambda k: 5 + int(L.rng.integers(2)), 0.3):
        L.block(x, y, a, b, gap=0.0045, round=0.012, wob=0.004, rough=0.006, chip=0.1, deep=0.022)
    speck = photo('Granite005B', 256, 1.0).tiled(2)
    faces = [face('rock_01', sat=0.3, mean=0.31, sd=0.045), face('worn_rock_natural_01', sat=0.25, mean=0.31, sd=0.045, relief=0.7), face('rock_boulder_dry', sat=0.3, mean=0.31, sd=0.06, relief=0.5)]
    for k, f in enumerate(faces):  # its crystals: grey, white and black, a little pink
        g = speck.rolled(37 * k, 91 * k).rgb
        f.rgb = f.rgb * (0.45 + 0.55 * g / g.mean((0, 1)) * (1 + 0.03 * k * np.array([1, 0, -0.6], np.float32)))
    s = L.dress(earth(0.15, 'gravel_floor_02', 0.5), faces, joint=0.018, bevel=0.010, relief=0.6, tone=0.2, lift=0.006, tilt=0.008, hue=0.016)
    m = hammered(s, L, 52)
    w.dim(s, m * smooth(0.55, 0.1, noise(N, 48, 53, 3)), 0.82)
    w.grime(s, 0.65, broad=0.03)
    w.runs(s, 54, 34, (0.3, 1.2), (0.01, 0.045), 0.66, a=0.6)
    w.runs(s, 55, 14, (0.3, 1.0), (0.008, 0.025), 0.6, (0.24, 0.155, 0.09), 0.4)  # iron in the stone
    w.fill(s, moss(8, 0.14), 0.02, 0.6, where=noise(N, 4, 56, 4), a=0.8)
    w.damp(s, 0.22, 0.75, 0.45, 57, 5)
    w.wear(s, 0.25, 0.02)
    w.even(s, 0.7, 0.5, 0.5)
    return w.tone(s, 0.30, 0.085, 1.0, COOL, 0.15)


''' + t[b:]
a = t.index("@kind('brownstone'"); b = t.index("@kind('limestone'")
t = t[:a] + '''@kind('brownstone', 'brownstone ashlar, its face scaling in sheets, sooted under its joints')
def brownstone():
    L = Lay(N, M, 251)
    for x, y, a, b in courses(L.rng, [0.34, 0.28, 0.4, 0.3, 0.36, 0.32, 0.3, 0.38, 0.28, 0.34, 0.36, 0.34], lambda k: 5 + int(L.rng.integers(2)), 0.3):
        L.block(x, y, a, b, gap=0.004, round=0.014, wob=0.005, rough=0.006, chip=0.12, deep=0.025)
    faces = [face('sandstone_cracks', sat=0.8, mean=0.28, sd=0.035, relief=0.5), face('rock_face', sat=0.8, mean=0.27, sd=0.04, relief=0.5), face('rock_surface', sat=0.8, mean=0.28, sd=0.035)]
    s = L.dress(earth(0.13), faces, joint=0.016, bevel=0.012, relief=0.6, tone=0.2, lift=0.004, tilt=0.006, hue=0.02)
    w.tone(s, 0.27, 0.06, 0.9, (0.33, 0.235, 0.18), 0.55)
    for k, (level_, thick) in enumerate(((0.80, 0.005), (0.90, 0.005))):  # sheets that have fallen: the stone's bed stands in the wall, and lets go a leaf at a time
        f = 0.75 * noise(N, 6, 252 + k, 5, (1, 1.3)) + 0.25 * L.each(lambda r: r.random())
        off = smooth(level_ - 0.006, level_ + 0.006, f / np.quantile(f, 0.995)) * L.on
        s.h -= thick * off
        s.rgb *= (1 + 0.14 * off)[..., None]
        w.dim(s, smooth(0.03, 0, np.abs(f / np.quantile(f, 0.995) - level_ + 0.012)) * L.on, 0.72)
    w.grime(s, 0.65, broad=0.03)
    w.runs(s, 256, 46, (0.2, 1.0), (0.01, 0.05), 0.55, a=0.65)
    w.soot(s, 0.3, 257, 5)
    w.fill(s, moss(9, 0.13), 0.02, 0.6, where=noise(N, 4, 258, 4), a=0.8)
    w.wear(s, 0.3, 0.02)
    w.even(s, 0.7, 0.4, 0.5)
    return w.tone(s, 0.235, 0.07, 0.85)


''' + t[b:]
t = t.replace("from .far import face\n", "from lib.photo import photo\nfrom .far import face\n")
open('kinds/masonry.py', 'w', encoding='utf8').write(t)

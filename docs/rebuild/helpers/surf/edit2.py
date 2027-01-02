f='kinds/ground.py'; t=open(f,encoding='utf8').read()
def cut(name, new):
    global t
    a=t.index(f"@kind('{name}'"); b=t.find("\n\n\n",a); b=len(t) if b<0 else b
    t=t[:a]+new.strip('\n')+t[b:]
def sub(a,b,n=1):
    global t
    assert t.count(a)==n,(t.count(a),a[:60]); t=t.replace(a,b)
a=t.index("@kind('rock'")
t=t[:a]+'''def broken(seed, nx, ny, faces, joint=0.05, tilt=0.16, bevel=0.03, tone=0.16, small=(13, 15, 0.022), stretch=1.0, gap=0.0, wob=0.09, bed=0.10):
    """Rock as it breaks: great faces, each its own way tilted and clefts where they meet, broken again over them into less."""
    L = Lay(N, M, seed)
    L.cells(scattered(np.random.default_rng(seed + 1), nx, ny, M, 1.15), gap=gap, wob=wob, rough=0.012, chip=0.25, deep=0.05, stretch=stretch, bend=5)
    s = L.dress(earth(bed), faces, joint=joint, bevel=bevel, relief=1.0, tone=tone, lift=joint * 0.5, tilt=tilt, hue=0.012)
    K = Lay(N, M, seed + 2)
    K.cells(scattered(np.random.default_rng(seed + 3), small[0], small[1], M, 1.2), gap=0, wob=wob * 0.5, rough=0.006, chip=0.2, deep=0.02, stretch=stretch, bend=9)
    some = smooth(0.35, 0.6, noise(N, 4, seed + 4, 3))
    way = lambda: K.each(lambda r: r.uniform(-1, 1))
    facet = way() * (K.fx - 0.5) * 3 + way() * (K.fy - 0.5) * 3 + 0.5 * way()
    edge = smooth(0.006, 0.0, K.d)
    s.h += some * (small[2] * facet - 0.006 * edge)
    w.dim(s, edge * some, 0.55)
    s.rgb *= (1 + 0.10 * some * K.each(lambda r: r.uniform(-1, 1)))[..., None]
    return s, L


'''+t[a:]
cut('rock','''
@kind('rock', 'living rock: broken faces, ledges and clefts, water-stained')
def rock():
    faces = [face('Rock022', sat=0.3, mean=0.31, sd=0.07, relief=0.8), face('rock_face_03', sat=0.35, mean=0.32, sd=0.06), face('rock_boulder_dry', sat=0.35, mean=0.32, sd=0.065, relief=0.7), face('dark_rock_02', sat=0.4, mean=0.30, sd=0.05)]
    s, L = broken(731, 4, 5, faces, 0.06, 0.22, stretch=1.5)
    s.h += 0.05 * (noise(N, 3, 732, 3) - 0.5)
    w.grime(s, 0.6, broad=0.03)
    w.runs(s, 734, 40, (0.4, 1.8), (0.02, 0.07), 0.66, a=0.55)
    w.runs(s, 733, 14, (0.3, 1.4), (0.015, 0.05), 0.7, (0.23, 0.165, 0.105), 0.35)
    w.fill(s, moss(13, 0.16), 0.03, 0.6, where=noise(N, 4, 735, 4), a=0.8)
    lichened(s, 736, 60)
    w.damp(s, 0.25, 0.74, 0.5, 737, 5)
    w.wear(s, 0.4, 0.02)
    w.even(s, 0.8, 0.5, 0.5)
    return w.tone(s, 0.315, 0.095, 1.0, (0.335, 0.345, 0.335), 0.25)
''')
cut('mineRock','''
@kind('mineRock', 'a driven way\\'s side: dark rock broken out by hand, the steel\\'s half-holes and the pick\\'s scores in it, wet')
def mine_rock():
    faces = [face('dark_rock_02', sat=0.35, mean=0.22, sd=0.045), face('Rock001', sat=0.3, mean=0.22, sd=0.05, relief=0.6), face('quarry_wall_02', sat=0.3, mean=0.22, sd=0.05)]
    s, L = broken(761, 7, 7, faces, 0.05, 0.20, 0.02, small=(20, 20, 0.02), stretch=1.2, bed=0.08)
    s.h += 0.07 * (noise(N, 3.5, 762, 3) - 0.5)
    tooled(s, 764, 480, (0.08, 0.26), (0.008, 0.018), 0.010, -1.1, 0.6, 0.30)
    pen, rng = Pen(N, M), np.random.default_rng(763)
    for _ in range(8):  # where the steel was driven, and the shot took half the hole away
        at, a = rng.random(2) * M, rng.normal(0, 0.3)
        l = rng.uniform(0.30, 0.6)
        pen.taper([at, at + np.array([np.cos(a), np.sin(a)]) * l], 0.032, 0.030)
    m = blur(pen.mask(), 1)
    s.h -= 0.018 * m
    s.rgb *= (1 - 0.15 * m)[..., None]
    w.grime(s, 0.6, broad=0.03)
    w.runs(s, 765, 40, (0.4, 1.6), (0.02, 0.06), 0.62, a=0.6)
    w.runs(s, 766, 14, (0.3, 1.2), (0.02, 0.07), 0.6, (0.23, 0.145, 0.08), 0.45)
    w.damp(s, 0.5, 0.70, 0.68, 767, 5)
    w.wear(s, 0.4, 0.015)
    return w.tone(s, 0.20, 0.075, 1.0, (0.225, 0.22, 0.21), 0.3)
''')
cut('caveLime','''
@kind('caveLime', 'cave limestone: a grey-tan wall the water has dissolved to scallops and hollows, flowstone in curtains down it, all of it wet')
def cave_lime():
    faces = [face('Rock041', sat=0.5, mean=0.29, sd=0.05, relief=0.6), face('worn_rock_natural_01', sat=0.4, mean=0.30, sd=0.045, relief=0.7), face('rock_boulder_dry', sat=0.4, mean=0.29, sd=0.055, relief=0.5)]
    s, B = broken(771, 3, 5, faces, 0.05, 0.12, 0.05, tone=0.10, small=(9, 11, 0.006), stretch=1.8, wob=0.14)
    L = Lay(N, M, 773)  # the scallops moving water leaves
    L.cells(scattered(np.random.default_rng(774), 20, 24, M, 1.1), gap=0, wob=0.03, rough=0, chip=0, deep=0, stretch=0.8, bend=7)
    where = smooth(0.25, 0.6, noise(N, 4, 775, 3))
    rim = smooth(0.016, 0.0, L.d) * where
    s.h += where * (0.022 * (1 - smooth(0, 0.08, L.d))) + 0.07 * (noise(N, 3, 776, 3) - 0.5)
    s.rgb *= (0.92 + 0.26 * rim)[..., None]
    w.tone(s, 0.29, 0.055, 0.7, (0.315, 0.29, 0.245), 0.5)
    w.grime(s, 0.4, broad=0.025)
    flow = smooth(0.66, 0.76, noise(N, 3.4, 777, 3, (1, 1.6)))
    pipe = noise(N, 17, 778, 2, (1, 12))
    ridge = 1 - np.abs(2 * pipe - 1)
    s.h = s.h * (1 - 0.7 * flow) + flow * (0.03 + 0.045 * ridge ** 0.7)
    lime = np.array([0.42, 0.37, 0.285], np.float32) * (0.72 + 0.34 * ridge + 0.10 * (noise(N, 30, 781, 3, (2, 1)) - 0.5))[..., None]
    s.rgb += (lime - s.rgb) * (0.88 * flow)[..., None]
    w.runs(s, 779, 40, (0.4, 1.8), (0.015, 0.05), 0.66, a=0.5)
    w.damp(s, 0.5, 0.74, 0.75, 780, 5)
    s.gloss = np.clip(s.gloss + 0.35 * flow, 0, 0.88)
    return w.tone(s, 0.265, 0.08)
''')
cut('tuff','''
@kind('tuff', 'soft stone cut by spade and adze, yellow-grey, every stroke still in it, candle-smoked')
def tuff():
    s = plain('worn_rock_natural_01', N, M, seed=792)
    w.even(s, 0.4, 0.8)
    s.h = s.h + 0.06 * (noise(N, 3.5, 793, 3) - 0.5)
    w.tone(s, 0.32, 0.035, 0.5, (0.345, 0.315, 0.245), 0.5)
    for k in range(3):  # each pass of the tool over the last
        f = tooled(s, 794 + k, 620, (0.10, 0.24), (0.018, 0.034), 0.011, -1.05, 0.7, 0.10)
        w.dim(s, np.clip(np.roll(f, (3, 2), (0, 1)) - f, 0, 1), 0.72)
    pit = smooth(0.95, 0.99, noise(N, 75, 800, 3))
    s.h -= 0.006 * pit
    w.dim(s, pit, 0.6)
    w.grime(s, 0.55, broad=0.02)
    w.soot(s, 0.32, 797, 5, (1, 2.4))
    w.runs(s, 798, 30, (0.3, 1.4), (0.015, 0.06), 0.72, a=0.5)
    w.damp(s, 0.25, 0.75, 0.42, 799, 5)
    w.wear(s, 0.3)
    return w.tone(s, 0.285, 0.07, 0.85)
''')
sub("    tooled(s, 753, 1500, (0.05, 0.13), (0.010, 0.020), 0.003, -0.9, 0.5, 0.12)\n    pit = smooth(0.84, 0.97, noise(N, 70, 754, 3)) * noise(N, 5, 755, 3)\n    s.h -= 0.005 * pit\n    w.dim(s, pit, 0.6)\n    lichened(s, 756, 70, (0.012, 0.05))",
"""    for k in range(2):
        f = tooled(s, 753 + 7 * k, 1300, (0.05, 0.13), (0.008, 0.016), 0.005, -0.9, 0.5, 0.16)
        w.dim(s, np.clip(np.roll(f, (2, 1), (0, 1)) - f, 0, 1), 0.72)
    pit = smooth(0.90, 0.98, noise(N, 95, 754, 3)) * smooth(0.4, 0.8, noise(N, 5, 755, 3))
    s.h -= 0.004 * pit
    w.dim(s, pit, 0.72)
    pen = Pen(N, M)
    cracks(pen, np.random.default_rng(759), 5, (0.3, 1.1), 0.006, 0.08)
    carve(s, pen.mask(), 0.008, 0.35, 0.6)
    lichened(s, 756, 110, (0.015, 0.06), a=0.75)""")
sub("w.fill(s, white, 0.17, 0.5,","w.fill(s, white, 0.24, 0.5,")
open(f,'w',encoding='utf8').write(t)
f='kinds/body.py'; t=open(f,encoding='utf8').read()
sub("scattered(np.random.default_rng(915), 90, 100, M, 1.2)","scattered(np.random.default_rng(915), 150, 130, M, 1.2)")
sub("L.cells(scattered(np.random.default_rng(915), 150, 130, M, 1.2), gap=0.004, wob=0.006","L.cells(scattered(np.random.default_rng(915), 150, 130, M, 1.2), gap=0.003, wob=0.006")
sub("open_ = smooth(0.80, 0.93, noise(N, 5, 916, 5, (1, 2)))","open_ = smooth(0.84, 0.985, noise(N, 5, 916, 5, (1, 2.5)))")
sub("    pore = smooth(0.0, 0.006, L.d) * open_","    pore = smooth(0.0, 0.006, L.d) * smooth(0.1, 0.5, open_ * (0.5 + L.each(lambda r: r.random())))")
sub("cracks(pen, rng, 46, (0.3, 1.6), 0.0055, 0.05,","cracks(pen, rng, 46, (0.3, 1.6), 0.0055, 0.0,")
open(f,'w',encoding='utf8').write(t)

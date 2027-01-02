def edit(f, pairs):
    t=open(f,encoding='utf8').read()
    for a,b in pairs:
        assert t.count(a)==1,(f,t.count(a),a[:80])
        t=t.replace(a,b)
    open(f,'w',encoding='utf8').write(t)
edit('kinds/ground.py',[
("strewn(s, 606, 900, (0.004, 0.018), 0.25,","strewn(s, 606, 1300, (0.005, 0.026), 0.27,"),
("    s.h = s.h * 1.3 + 0.05 * (noise(N, 3.5, 612, 3) - 0.5)","    s.h = s.h * 1.2 + 0.11 * (noise(N, 2.6, 612, 2) - 0.5)"),
("(0.066, 0.062, 0.054)","(0.092, 0.083, 0.070)"),
("w.fill(s, water, 0.24, 0.0, a=0.94, soft=0.0015)","w.fill(s, water, 0.22, 0.0, a=0.90, soft=0.0015)"),
("    f = Y + 0.62 * (noise(N, 2.4, 653, 2) - 0.5) + 0.10 * (noise(N, 9, 654, 3, (1.5, 1)) - 0.5)","    f = Y + 0.34 * (noise(N, 2.2, 653, 2) - 0.5) + 0.085 * (noise(N, 9, 654, 2, (1.8, 1)) - 0.5)"),
("    s.h += 0.017 * blur(wave.astype(np.float32), 2)","    s.h += 0.030 * blur(wave.astype(np.float32), 2)"),
("    s.rgb *= (0.90 + 0.14 * blur(wave.astype(np.float32), 3))[..., None]","    s.rgb *= (0.84 + 0.24 * blur(wave.astype(np.float32), 3))[..., None]"),
("    s.h = s.h * 1.4 + 0.016 * scale","    s.h = s.h * 0.35 + 0.018 * scale"),
("    w.tone(s, 0.27, 0.075, 0.55, (0.29, 0.31, 0.165), 0.45)","    w.tone(s, 0.28, 0.075, 0.85, (0.285, 0.33, 0.155), 0.5)"),
("w.fill(s, earth(0.10, 'forest_ground_06'), 0.07,","w.fill(s, earth(0.12, 'forest_ground_06'), 0.03,"),
("(pen, (0.25, 0.30, 0.13)), (dead, (0.40, 0.35, 0.20))","(pen, (0.25, 0.325, 0.12)), (dead, (0.40, 0.35, 0.19))"),
("    return w.tone(s, 0.27, 0.095, 0.85)","    return w.tone(s, 0.28, 0.095)"),
])
edit('kinds/body.py',[
("        way = 0.10 * (noise(N, 3, seed, 2) - 0.5) + 0.02 * (noise(N, 10, seed + 1, 2) - 0.5)\n        f = noise(N, 46, seed + 2, 3, (1, 20), 0.75)","        way = 0.050 * (noise(N, 2.5, seed, 2) - 0.5) + 0.006 * (noise(N, 9, seed + 1, 2) - 0.5)\n        f = noise(N, 64, seed + 2, 3, (1, 24), 0.8)"),
("noise(N, 13, seed + 3, 2, (1, 9))","noise(N, 20, seed + 3, 2, (1, 12))"),
("h = 0.045 * cord + 0.012 * f","h = 0.034 * cord + 0.010 * f"),
])
edit('kinds/masonry.py',[
("    pit = smooth(0.84, 0.97, noise(N, 42, 823, 3, (1.6, 1)))","    pit = smooth(0.92, 0.99, noise(N, 42, 823, 3, (1.6, 1)))"),
("    hole = smooth(0.93, 0.965, 0.75 * noise(N, 24, 855, 3) + 0.25 * noise(N, 4, 856, 3) + 0.08)","    hole = smooth(0.93, 0.965, 0.72 * noise(N, 26, 855, 4) + 0.28 * noise(N, 4, 856, 3) + 0.035)"),
])
edit('kinds/joinery.py',[
("        at = rng.random() * M\n        cut_ = rng.uniform(0.4, 0.6) * M\n        for x, l in ((at, cut_), (at + cut_, M - cut_)):\n            L.block(x, y, l, h, gap=0.026,","        for x, l in ((rng.random() * M, M),):  # a log is as long as the wall: one end to a page\n            L.block(x, y, l, h, gap=0.022,"),
])
edit('kinds/metal.py',[
("def plated(seed, plan, faces, rivet=0.10, r=0.011,","def plated(seed, plan, faces, rivet=0.125, r=0.015,"),
("    w.dim(s, ring_, 0.55)\n    swell(s, m, high, 1.6, bright)","    w.dim(s, ring_, 0.38)\n    swell(s, m, high, 1.6, bright)"),
("rust = smooth(0.66, 0.8, 0.65 * noise(N, 6, 1015, 5) + 0.35 * noise(N, 60, 1016, 3))","rust = smooth(0.72, 0.86, 0.55 * noise(N, 7, 1015, 5) + 0.45 * noise(N, 70, 1016, 3))"),
("w.tone(b, 0.17, 0.03, 0.6, (0.23, 0.145, 0.095), 0.5)","w.tone(b, 0.15, 0.03, 0.45, (0.20, 0.14, 0.10), 0.6)"),
("    dents = smooth(0.7, 0.95, noise(N, 22, 1042, 3))\n    s.h -= 0.006 * dents","    dents = smooth(0.80, 1.0, noise(N, 13, 1042, 2))\n    s.h -= 0.009 * dents"),
("    for k, (n_, d) in enumerate(((7, 0.016), (24, 0.004))):\n        s.h -= d * smooth(0.82, 1, noise(N, n_, 1062 + k, 2))","    for k, (n_, d) in enumerate(((5, 0.020), (15, 0.004))):\n        s.h -= d * smooth(0.86, 1, noise(N, n_, 1062 + k, 1)) ** 2"),
("    s.rgb = 0.6 * w.match_mean(b.rgb, s.rgb) + 0.4 * s.rgb\n","    s.rgb = 0.88 * w.match_mean(b.rgb, s.rgb) + 0.12 * s.rgb\n"),
("    s.h = 0.25 * s.h + 0.022 * roll","    s.h = 0.06 * s.h + 0.022 * roll"),
("    return w.tone(s, 0.17, 0.055)","    return w.tone(s, 0.165, 0.05, 0.8)"),
("    return w.tone(s, 0.215, 0.085, 0.85)","    return w.tone(s, 0.21, 0.085, 0.75)"),
])

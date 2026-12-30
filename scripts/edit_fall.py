from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('src/render/deep/moment.ts', [
('const DIMS = 0.5;\n', 'const DIMS = 0.15;\n'),
('const SEES = 0.8;\n', 'const SEES = 0.6;\n'),
])
sub('src/render/deep/water.ts', [
('  l=vec2(shine*mix(1.,1.7,fast)*(1.-.8*way)/pow(float(steps),.38),0.);\n',
 '  l=vec2(shine*(mix(1.,1.7,fast)+.25*max(0.,speed-1.))*(1.-.8*way)/pow(float(steps),.38),0.);   // (the faster, the thinner a streak is spread: it is seen as well at any speed)\n'),
])
sub('src/ui/inkTitle.ts', [
('''/** The letters come out of the dark, middle first. Returns the animations (to cancel); none with reduced motion. */
export function playIn(spans: readonly HTMLElement[], seed: number, span: number = INK.span, extra = 0): Animation[] {
''', '''/**
 * The letters come out of the dark, middle first. Returns the animations (to cancel); none with reduced motion. `blur` 0: they fade and rise alone, which
 * the browser goes on drawing while the page itself is at work (2026-12-28: a blur stood still half done while the world was made).
 */
export function playIn(spans: readonly HTMLElement[], seed: number, span: number = INK.span, extra = 0, blur: number = INK.blur): Animation[] {
'''),
('''        { opacity: 0, filter: `blur(${INK.blur}px)`, transform: `translateY(${INK.sink}px)` },
        { opacity: 1, filter: 'blur(0px)', transform: 'translateY(0)' },
      ],
''', '''        { opacity: 0, transform: `translateY(${INK.sink}px)`, ...(blur && { filter: `blur(${blur}px)` }) },
        { opacity: 1, transform: 'translateY(0)', ...(blur && { filter: 'blur(0px)' }) },
      ],
'''),
])
sub('src/ui/veil.ts', [
('''    inked = playIn(inkLetters(said, name), inkSeed(name));
''', '''    inked = playIn(inkLetters(said, name), inkSeed(name), INK.span, 0, under ? 0 : INK.blur); // (over the water a world is being made: nothing there may wait for a frame)
'''),
('''    words.style.opacity = `${wordsShown}`;
''', '''    words.style.opacity = `${full && under && inked.length ? 1 : wordsShown}`; // (the letters come up of themselves)
'''),
])
sub('src/ui/ready.ts', [('BEHIND = 5', 'BEHIND = 8')])

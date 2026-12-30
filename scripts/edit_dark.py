from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('src/ui/veil.ts', [
('''    const p = Math.min(1, (now - startedAt) / (seconds * 1000));
''', '''    const p = Math.min(1, Math.max(0, (now - startedAt) / (seconds * 1000))); // (a frame can bear a time from before it was asked for)
'''),
('''      say(text);
      if (shownAt >= 0 && text) ink(); // already dark: the words come out of it as a name does
      void go(1, 0.01);
''', '''      say(text);
      if (shownAt >= 0 && text) ink(); // already dark: the words come out of it as a name does
      coverage = 1; // at once: on its way there for a moment, it wrote the name twice where a frame came late
      void go(1, 0.01);
'''),
])

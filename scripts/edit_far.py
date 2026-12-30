from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:90])
        s = s.replace(a, b)
    p.write_text(s)
sub('src/render/figureModels.ts', [
('''  const [seen, made] = [new Int32Array(1 << 16).fill(-1), new Int32Array(1 << 16)]; // the last colours met and what each came to (2026-12-28): most texels are of one lately met
''', '''  const byte = (v: number): number => Math.round(v * 255) & 255;
  const [seen, made] = [new Int32Array(1 << 16).fill(-1), new Int32Array(1 << 16)]; // the last colours met and what each came to (2026-12-28): most texels are of one lately met
'''),
('''      [seen[at], made[at]] = [colour, (Math.round(r * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(b * 255)];
''', '''      [seen[at], made[at]] = [colour, (byte(r) << 16) | (byte(g) << 8) | byte(b)];
'''),
])
sub('src/render/actorViews.ts', [
('''  /** A figure for everyone new: at once for those who can be seen, and for those farther off as the frames have time for it (2026-12-28: the first frame of a world built everyone there is in it, most of a second on a slow machine). */
  function sync(budget: number): void {
    const began = performance.now();
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    const waits = (id: Entity): boolean => {
      const at = g.ecs.c.transform.get(id)?.pos;
      return !!at && !!me && Math.hypot(at.x - me.x, at.z - me.z) > SEEN && performance.now() - began >= budget;
    };
''', '''  /**
   * A figure for everyone new: at once for those who can be seen, and for those farther off as the frames have time for it, one a frame at the least
   * (2026-12-28: the first frame of a world built everyone there is in it, most of a second on a slow machine).
   */
  function sync(budget: number): void {
    const began = performance.now();
    const me = g.ecs.c.transform.get(g.player.id)?.pos;
    let far = 0; // built this frame
    const waits = (id: Entity): boolean => {
      const at = g.ecs.c.transform.get(id)?.pos;
      if (!at || !me || Math.hypot(at.x - me.x, at.z - me.z) <= SEEN) return false;
      return far++ > 0 && performance.now() - began >= budget;
    };
'''),
])

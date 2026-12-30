import sys
sys.path.insert(0, '/tmp/claude-0/s/063095132402/scratchpad/scripts')
from pathlib import Path
R = Path('/home/user/Seventy_Steps')
def sub(f, pairs):
    p = R / f
    s = p.read_text()
    for a, b in pairs:
        assert s.count(a) == 1, (f, s.count(a), a[:80])
        s = s.replace(a, b)
    p.write_text(s)

sub('src/ui/journeys.ts', [
('''  /** Each drawn frame, with the chunk jobs still pending. */
  update(pending: number): void;
''', '''  /** Each drawn frame, with the land's jobs still pending, and how many of them are of buildings too far off to be waited for as long. */
  update(pending: number, farther?: number): void;
'''),
('''const HOLD_MS = [900, 4000] as const; // under the veil after a jump, from its first drawn frame: at least (the sign shows), and at most while chunks build
''', '''const HOLD_MS = [900, 4000] as const; // under the veil after a jump, from its first drawn frame: at least (the sign shows), and at most while chunks build
const FARTHER_MS = 1800; // ...and at most while nothing is left but a building far off, which goes on being raised in sight (2026-12-28: one dungeon held a full sign its whole four seconds)
'''),
('''  let [from, peak] = [0, 0]; // the hold's line: the share made before it, and the most chunk jobs it has seen pending
''', '''  let [from, peak] = [0, 0]; // the hold's line: the share made before it, and the most jobs it has seen pending of what it waits for
'''),
('''    update(pending) {
''', '''    update(pending, farther = 0) {
'''),
('''      peak = Math.max(peak, pending);
      veil.progress(from + (1 - from) * (peak > 0 ? 1 - pending / peak : 1));
      if (now - since < least || (pending > 0 && now - since < Math.max(least, HOLD_MS[1]))) return;
''', '''      const near = pending - farther;
      peak = Math.max(peak, near);
      veil.progress(from + (1 - from) * (peak > 0 ? 1 - near / peak : 1));
      if (now - since < Math.max(least, near > 0 ? HOLD_MS[1] : farther > 0 ? FARTHER_MS : 0)) return;
'''),
])
sub('src/render/worldScene.ts', [
('''  /** How many of them are of what stands about (x, z): the 3 × 3 chunks and the sites `ensureNear` would finish. */
  waiting(x: number, z: number): number;
''', '''  /** How many of them are of what stands about (x, z): the 3 × 3 chunks and the sites `ensureNear` would finish. */
  waiting(x: number, z: number): number;
  /** And how many are of sites that touch none of those chunks: more than a chunk away, in the mist (journeys.ts waits less long for them). */
  farther(x: number, z: number): number;
'''),
('''  /** The jobs not finished of what stands about a chunk: the 3 × 3 chunks, then the sites that touch them. */
  const nearJobs = (cx: number, cz: number): number[] => {
    if (slicer.pending === 0) return [];
    const near: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near.push(chunkKey(cx + dx, cz + dz));
    const about = all.flatMap((s, k) => (s.chunks.some((c) => near.includes(c)) ? [-1 - k] : []));
    return [...near, ...about].filter((k) => slicer.has(k));
  };
''', '''  const about = (cx: number, cz: number): number[] => {
    const near: number[] = [];
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) near.push(chunkKey(cx + dx, cz + dz));
    return near;
  };
  /** The jobs not finished of what stands about a chunk: the 3 × 3 chunks, then the sites that touch them. */
  const nearJobs = (cx: number, cz: number): number[] => {
    if (slicer.pending === 0) return [];
    const near = about(cx, cz);
    const touching = all.flatMap((s, k) => (s.chunks.some((c) => near.includes(c)) ? [-1 - k] : []));
    return [...near, ...touching].filter((k) => slicer.has(k));
  };
'''),
('''    waiting: (x, z) => nearJobs(chunkOf(x), chunkOf(z)).length,
''', '''    waiting: (x, z) => nearJobs(chunkOf(x), chunkOf(z)).length,
    farther(x, z) {
      if (slicer.pending === 0) return 0;
      const near = about(chunkOf(x), chunkOf(z));
      return all.filter((s, k) => slicer.has(-1 - k) && !s.chunks.some((c) => near.includes(c))).length;
    },
'''),
])
sub('src/main.ts', [
('''        journeys.update(world?.pending ?? 0);
''', '''        journeys.update(world?.pending ?? 0, world?.farther(at.x, at.z));
'''),
])

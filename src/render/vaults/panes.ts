/** The high windows of a boss hall's raised roof (data/hallVaults.ts HighPane), and the light at its crown: glass, its frame, its bars. */

import type { HallVault, HighPane } from '../../data/hallVaults';
import type { P3, Rib, VaultShape } from './shape';

export interface Glass {
  pts: readonly P3[]; // a face's corners in turn, about its middle
  toward: P3;
  tone: readonly [number, number, number];
}

const OFF = 0.14; // metres the glass stands before the wall it is let into: nearer, the two fought for the same depth across the hall
const SET = OFF + 0.02; // and how far behind the glass its frame begins: in the wall

/** Its outline about its own middle: across, and up. */
function outline({ form, wide, tall }: Pick<HighPane, 'form' | 'wide' | 'tall'>): [number, number][] {
  const [w, h] = [wide / 2, tall / 2];
  if (form === 'round') return Array.from({ length: 20 }, (_, i) => [Math.sin((i / 20) * Math.PI * 2) * w, Math.cos((i / 20) * Math.PI * 2) * h]);
  if (form !== 'lancet') return [[-w, -h], [w, -h], [w, h], [-w, h]];
  const spring = h - w * 1.5; // a pointed head, each side of it struck from beyond the other
  const side = (s: number): [number, number][] => Array.from({ length: 6 }, (_, i) => [s * w * Math.cos((i / 5) * (Math.PI / 2)), spring + w * 1.5 * Math.sin((i / 5) * (Math.PI / 2))]);
  return [[-w, -h], [w, -h], ...side(1), ...side(-1).reverse().slice(1)];
}

/** The plane a window is in: its middle, its way across, the way it looks into the hall. */
function seat(p: HighPane, s: VaultShape): { mid: P3; across: P3; toward: P3 } {
  if (p.on === 'drum') {
    const t = (p.at * Math.PI) / 180;
    const [x, z] = [Math.sin(t), Math.cos(t)];
    const r = s.drum * Math.cos(Math.asin(Math.min(1, p.wide / 2 / s.drum))) - OFF - 0.05; // (flat, in a wall that is round)
    return { mid: [x * r, z * r, p.h], across: [z, -x, 0], toward: [-x, -z, 0] };
  }
  const wall = s.half - OFF;
  if (p.on === 'far' || p.on === 'entry') {
    const k = p.on === 'far' ? 1 : -1;
    return { mid: [p.at, k * wall, p.h], across: [1, 0, 0], toward: [0, -k, 0] };
  }
  const k = p.on === 'right' ? 1 : -1;
  return { mid: [k * (s.nave ? s.nave - OFF : wall), p.at, p.h], across: [0, 1, 0], toward: [-k, 0, 0] }; // (a nave's are over its aisles)
}

/** Every window of a roof, and its eye: their glass and the members about it. */
export function panesOf(vault: HallVault, s: VaultShape): { glass: Glass[]; ribs: Rib[] } {
  const [glass, ribs]: [Glass[], Rib[]] = [[], []];
  for (const p of vault.panes ?? []) {
    const { mid, across, toward } = seat(p, s);
    const at = ([x, y]: readonly [number, number], out = 0): P3 => [mid[0] + across[0] * x + toward[0] * out, mid[1] + across[1] * x + toward[1] * out, mid[2] + y];
    const line = outline(p);
    const back: P3 = [-toward[0], -toward[1], -toward[2]];
    glass.push({ pts: line.map((q) => at(q)), toward, tone: p.glass });
    const of = p.form === 'lancet' || p.on === 'drum' ? 'stone' : 'timber';
    const grown = line.map(([x, y]): [number, number] => [x * (1 + 0.24 / p.wide), y * (1 + 0.24 / p.tall)]);
    ribs.push({ pts: [...grown, grown[0]!].map((q) => at(q, -SET)), wide: 0.34, deep: 0.3 + SET, of, over: back }); // its frame, from the wall itself
    ribs.push({ pts: [at([-p.wide / 2 - 0.4, -p.tall / 2 - 0.2], -SET), at([p.wide / 2 + 0.4, -p.tall / 2 - 0.2], -SET)], wide: 0.24, deep: 0.46 + SET, of, over: back }); // its sill
    if (p.form === 'louvre') {
      const n = Math.round(p.tall / 0.5);
      for (let i = 0; i < n; i++) {
        const y = -p.tall / 2 + ((i + 0.5) * p.tall) / n;
        ribs.push({ pts: [at([-p.wide / 2, y], 0.06), at([p.wide / 2, y], 0.06)], wide: 0.34, deep: 0.05, of: 'timber', over: [back[0] * 0.8, back[1] * 0.8, -0.6], k: 0.8 });
      }
      continue;
    }
    const reach = (x: number, y: number): boolean => (p.form === 'round' ? Math.hypot((2 * x) / p.wide, (2 * y) / p.tall) <= 1.001 : true);
    const top = (x: number): number => (p.form === 'round' ? (p.tall / 2) * Math.sqrt(Math.max(0, 1 - ((2 * x) / p.wide) ** 2)) : p.form === 'lancet' ? p.tall / 2 - p.wide * 0.75 * (1 - Math.sqrt(Math.max(0, 1 - ((2 * x) / p.wide) ** 2))) : p.tall / 2);
    const up = p.wide > 2.4 ? [-p.wide / 4, 0, p.wide / 4] : [0];
    for (const x of up) ribs.push({ pts: [at([x, p.form === 'round' ? -top(x) : -p.tall / 2]), at([x, top(x)])], wide: 0.09, deep: 0.1, of: 'iron', over: back });
    for (let y = -p.tall / 2 + 0.8; y < p.tall / 2 - (p.form === 'lancet' ? p.wide * 0.75 : 0.4); y += 0.8) {
      const w = p.form === 'round' ? (p.wide / 2) * Math.sqrt(Math.max(0, 1 - ((2 * y) / p.tall) ** 2)) : p.wide / 2;
      if (reach(w, y)) ribs.push({ pts: [at([-w, y]), at([w, y])], wide: 0.07, deep: 0.08, of: 'iron', over: back });
    }
  }
  if (vault.eye) {
    const { wide, glass: tone, rag } = vault.eye;
    const throat = s.drum > 0 && vault.form !== 'bottle' ? vault.crown + (vault.form === 'hive' ? 3.9 : 1.3) : vault.crown - 0.06;
    const r = wide * (rag ? 1.6 : 1) + 0.05;
    const disc = Array.from({ length: 24 }, (_, i): P3 => [Math.sin((i / 24) * Math.PI * 2) * r, Math.cos((i / 24) * Math.PI * 2) * r, throat]);
    glass.push({ pts: disc, toward: [0, 0, -1], tone });
    if (!rag) for (const x of [-0.5, 0, 0.5]) { // its bars
      const w = r * Math.sqrt(1 - x * x);
      ribs.push({ pts: [[x * r, -w, throat - 0.04], [x * r, w, throat - 0.04]], wide: 0.1, deep: 0.12, of: 'iron' }, { pts: [[-w, x * r, throat - 0.04], [w, x * r, throat - 0.04]], wide: 0.1, deep: 0.1, of: 'iron' });
    }
    if (!s.drum) ribs.push({ pts: Array.from({ length: 25 }, (_, i): P3 => [Math.sin((i / 24) * Math.PI * 2) * (r + 0.1), Math.cos((i / 24) * Math.PI * 2) * (r + 0.1), throat + 0.1]), wide: 0.5, deep: 0.5, of: 'stone' });
  }
  return { glass, ribs };
}

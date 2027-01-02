/**
 * Where every sculpture of the Stairs of Slumber stands, hangs or drifts (2027-01-02, asked: "anything crude in the cavern or stairs can be replaced by generating fitting tripo models ... and invent awesome
 * looking things where the tale gives no information"; docs/SLUMBER.md). From the head of the stair down: two sphinxes asleep in the priests' temple; before one on the seventy steps the front of their
 * cavern-temple, and over it the head of Hypnos, "young with the youth that is outside time, with beauteous bearded face ... and dense locks waving and poppy-crowned"; the kerb of the flame, the priests; those
 * who hold the lamps, and fall asleep; the titans who hold up the stair in their sleep, and the hands that hold its turns; the terrace of the sleepers; and, adrift in the gulf, some of "the dreamers of all
 * the worlds" in their beds. Pure: no drawing.
 */

import type { V3 } from '../../core/geom';
import { hash2 } from '../../core/rng';
import { GALLERY } from '../../data/gallery';
import { GULF } from '../../data/gulf';
import { roomPoint, type DungeonLayout, type RoomLayout } from '../../world/dungeonKit';
import { roomSetProps } from '../../world/hallSet';
import { dungeonParts, standing, type Part } from '../../world/dungeonParts';
import { SLUMBER } from '../../data/tuning';
import { pillarFormOf } from '../dungeonLook';
import { carried, type Move } from '../motion';
import { BEARER } from '../pillarForms';
import { newelsOf } from '../stairNewels';
import type { SculptId } from '../wonders/sculpts';
import type { GalleryPlan, LaidStone } from './galleryPlan';
import { offLine, type GulfPlan } from './places';

export interface Statue extends V3 {
  id: SculptId;
  yaw: number;
  /** Across, up and along, of the sculpture's own size. */
  size: readonly [number, number, number];
  /** How light its stone is made (they came of very different darkness); less than nothing: as much, and it stands under a roof, where nothing of the gulf lights it. */
  lift: number;
  /** Metres from its foot up in which it comes out of the dark. */
  foot?: number;
  /** A fire that lights it and is not among the game's lamps, or is too far off for them: where, and how strong. */
  fire?: V3 & { power: number };
  /** What is behind this z is cut away (a front let into a wall), and the doorway through it. */
  cut?: number;
  /** What holds a body off where it stands, from its foot up: half its breadth, its height and half its depth. Its stone stands there uncut while the sculpture has not been read, or cannot be (2027-01-02): nobody is to walk into nothing. */
  block?: readonly [half: number, high: number, deep: number];
  /** Of two that are one stone, back to back: which (1, -1), and how far each stands out from the middle that both turn about. */
  twin?: readonly [side: 1 | -1, out: number];
  /** It hangs in the gulf and turns; it swings on its chain; it goes with a stone of the vault. */
  moves?: { as: 'adrift'; seed: number } | { as: 'swings'; by: Move } | { as: 'stone'; of: LaidStone; hall: number };
}

const TAU = Math.PI * 2;
const one = (k: number): readonly [number, number, number] => [k, k, k];

/** What stands of a room's set, as its sculptures. */
function setOf(r: RoomLayout, parts: readonly Part[], flame: V3 & { power: number }): Statue[] {
  const biers: readonly SculptId[] = ['dreamer_king', 'dreamer_lady', 'dreamer_clerk'];
  const count: Record<string, number> = {};
  const all: Statue[] = [];
  for (const p of roomSetProps(`slumber/${r.def.id}`, r, parts)) {
    const id = p.set?.id ?? '';
    const k = (count[id] = (count[id] ?? -1) + 1);
    const at = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
    if (id === 'cleft') all.push({ ...at, id: 'flame_kerb', size: [0.98, 0.72, 0.98], lift: 0.9, fire: flame });
    else if (id === 'vent') all.push({ ...at, yaw: p.yaw + Math.PI / 2, id: 'fire_rift', size: [0.92, 0.72, 0.74], lift: 0.9, fire: { x: p.x, y: p.y + 0.9, z: p.z, power: 1.6 } });
    else if (id === 'priest') all.push({ ...at, y: p.y + 0.34, id: k ? 'slumber_priest_kaman' : 'slumber_priest_nasht', size: one((p.h - 0.34) / 14), lift: 0.9, fire: flame, block: [p.w, p.h - 0.34, p.d] });
    else if (id === 'dream_sphinx') all.push({ ...at, y: p.y + 0.16, id: 'slumber_sphinx', size: one((p.h - 0.16) / 2.6), lift: 0.9, block: [p.w, p.h - 0.16, p.d] });
    else if (id === 'bier') all.push({ ...at, y: p.y + 0.1, id: biers[k % 3]!, size: one(0.95), lift: 0.75, block: [p.w, p.h - 0.1, p.d] });
  }
  return all;
}

export function statuesPlan(d: DungeonLayout, plan: GulfPlan, galleries: readonly GalleryPlan[]): Statue[] {
  const room = (id: string): RoomLayout => d.rooms.find((r) => r.def.id === id)!;
  const { cavern, line } = plan;
  const flame = { x: cavern.x, y: cavern.level + 5, z: cavern.z, power: 10 };
  const all: Statue[] = [];
  const { parts } = dungeonParts(d);
  for (const id of ['threshold', 'cavern', 'landing_1']) all.push(...setOf(room(id), parts, flame));

  // the priests' censers, going by the motion their fire goes by
  for (const id of ['threshold', 'cavern'] as const) for (const c of SLUMBER.censers[id]) {
    const [r, p] = [room(id), roomPoint(room(id), c.u, c.v)];
    const ahead = roomPoint(r, 0, 1);
    const yaw = Math.atan2(ahead.x - r.x, ahead.z - r.z);
    const by = carried({ pivot: [c.u, c.from, c.v], axis: [1, 0, 0], swing: c.swing, rate: c.rate, phase: c.phase }, yaw, r.x, r.level, r.z);
    all.push({ id: 'sleep_censer', x: p.x, y: r.level + c.y, z: p.z, yaw: yaw + c.phase, size: one(c.size), lift: 0.9, fire: { x: p.x, y: r.level + c.y + (SLUMBER.censers.coals + 0.25) * c.size, z: p.z, power: 1.3 }, moves: { as: 'swings', by } });
  }

  // the front of the cavern-temple, at the foot of the seventy steps, and the god's head over it
  const door = roomPoint(room('light_2'), 0, room('light_2').half);
  const fireUnder = { x: door.x, y: cavern.level + 7, z: door.z - 9.5, power: 6.5 };
  all.push({ id: 'temple_front', x: door.x, y: cavern.level - 0.02, z: door.z - 0.3, yaw: Math.PI, size: [1.17, 0.85, 1], lift: 1, cut: door.z + 0.2, fire: { ...fireUnder, y: cavern.level + 2.6, z: door.z - 6, power: 4.5 } });
  all.push({ id: 'hypnos_head', x: door.x, y: cavern.level + 10.9, z: door.z - 1.1, yaw: Math.PI, size: one(0.8), lift: 0.9, fire: fireUnder });

  // four of them, grown to the height of columns, stand about each terrace of the first limb with an empty bowl over their heads
  for (const p of parts) if (p.shape === 'cyl' && p.look === 'pillar') {
    const r = d.rooms[p.room]!;
    if (pillarFormOf(d, r) === 'bearer') all.push({ id: 'fire_bearer', x: p.x, y: p.y0 + BEARER.plinth, z: p.z, yaw: Math.atan2(r.x - p.x, r.z - p.z), size: one((p.y1 - p.y0 - BEARER.plinth) / 2.75), lift: 0.8, block: [p.radius * 0.85, p.y1 - p.y0 - BEARER.plinth, p.radius * 0.85] });
  }

  // those who hold the lamps
  for (const r of d.rooms) if (r.def.kind === 'stair') for (const o of newelsOf(d, r)) {
    const [id, high]: [SculptId, number] = o.kind === 'bearer' ? ['fire_bearer', 2.75] : o.kind === 'awake' ? ['lamp_bearer', 1.15] : ['lamp_sleeper', 0.66];
    all.push({ id, x: o.x, y: o.y - 0.01, z: o.z, yaw: o.yaw, size: one((o.tall / high) * (0.96 + 0.08 * o.seed)), lift: 0.8 });
  }

  // who holds the stair up: a titan under the terrace, two more under the flights below it, and at each turn two hands
  const across = Math.sign(plan.gate.x - plan.head.x) || 1; // (toward the other limb of the stair, from which one sees them)
  const held = (x: number, z: number, top: number, k: number): void => void all.push({ id: 'stair_titan', x, y: top - 48 * k, z, yaw: (across * Math.PI) / 2, size: one(k), lift: 1, foot: 20 * k });
  const terrace = room('landing_1');
  held(terrace.x, terrace.z, terrace.level - 0.88, 1.02);
  for (const id of ['deep_5', 'deep_6']) {
    const r = room(id);
    held(r.x, r.z + r.half, r.level + r.rise - 2, 0.62);
  }
  const hand = (r: RoomLayout, u: number, v: number, yaw: number, mirror: number): void => void all.push({ id: 'great_hand', x: r.x + u, y: r.level + 5.4 - 21, z: r.z + v, yaw, size: [mirror, 1, 1], lift: 1, foot: 9 });
  const [turn1, turn2] = [room('turn_1'), room('turn_2')];
  for (const s of [-1, 1]) {
    hand(turn1, s * 5.6, 10.1, Math.PI, s);
    hand(turn2, across * 10.1, s * 5.6, (-across * Math.PI) / 2, s);
  }

  // the wood has its two oldest oaks grown together over the gate
  const gate = plan.gate;
  const spot = standing(gate)[3];
  if (spot) {
    const p = roomPoint(gate, spot[0], spot[1]);
    const to = roomPoint(gate, spot[0], spot[1] - 1);
    all.push({ id: 'gate_oaks', x: p.x, y: gate.level - 0.35, z: p.z, yaw: Math.atan2(to.x - p.x, to.z - p.z), size: one(1), lift: 0.85 });
  }

  // some of the dreamers of all the worlds, asleep in their beds out there
  const { beds } = GULF;
  for (let i = 0, k = 0; i < 400 && k < beds.of; i++) {
    const own = (n: number): number => hash2(i, n, 7331);
    const by = line[Math.floor((beds.along[0] + (beds.along[1] - beds.along[0]) * ((k + 0.7 * own(1)) / beds.of)) * (line.length - 1))]!;
    const [a, out] = [own(2) * TAU, beds.out[0] + (beds.out[1] - beds.out[0]) * own(3) ** 1.3];
    const p = { x: by.x + Math.cos(a) * out, y: by.y + (own(4) - 0.45) * 15, z: by.z + Math.sin(a) * out };
    if (offLine(line, p) < beds.out[0] || Math.hypot(p.x - cavern.x, p.z - cavern.z) < cavern.half + 20 || p.z < plan.head.z + 20) continue;
    if (all.some((o) => o.moves?.as === 'adrift' && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < 15)) continue;
    k++;
    all.push({ ...p, id: k % 3 === 2 ? 'adrift_fourposter' : 'adrift_bed', yaw: own(5) * TAU, size: one(1.05), lift: -0.85, moves: { as: 'adrift', seed: own(6) } });
  }

  // and on the keystone of each rib of the roofed stairs his face again, twice, back to back: one looks up at whoever comes down, one after them (alone, it had no back but hair); it goes with its stone
  galleries.forEach((g, hall) => {
    const top = GALLERY.spring + GALLERY.inner - GALLERY.rib.proud;
    for (const of of g.stones) if (of.kind === 'rib' && Math.abs(of.roll - Math.PI / 2) < 0.02) {
      for (const side of [1, -1] as const) all.push({ id: 'hypnos_head', x: of.x, y: g.y + g.slope * (of.z - g.z) + top - 0.06, z: of.z, yaw: side > 0 ? Math.PI : 0, size: one(0.088), lift: 0.8, twin: [side, of.size[2] / 2 - 0.06], moves: { as: 'stone', of, hall } });
    }
  });
  return all;
}

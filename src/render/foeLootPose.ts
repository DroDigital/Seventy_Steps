/**
 * How what a foe leaves flies, falls and lies (2026-12-28, docs/LOOT.md), as functions of the seconds since it left the body and of nothing
 * else, so that it cannot drift with the frame rate and holds still while the game does: glass tumbles once, hops twice and rolls to rest;
 * cartridges and coins leave the hand together and come down apart, each on its own beat; a paper of salts drops flat and bursts open; a leaf
 * sways down; a stone falls like one; a shard is let down and hangs. Then the life each keeps on the ground: the Reagent's beat, a catch of
 * light on glass and gold, a leaf's edge that will not lie, the star-stone's dots waking one after another. The parts are
 * foeLootFigures.ts's, by name. Render only.
 */
import * as THREE from 'three';
import type { LootId } from '../data/foeLoot';
import { MATTER_OF, TOSS } from '../data/foeLootTuning';
import type { Figure } from './figures';
import type { Bit, Lie } from './foeLootFigures';
import { heave } from './lootPose';
import { heartbeat } from './lootVial';

const HZ = 60;
const clamp = (u: number): number => Math.min(1, Math.max(0, u));
const smooth = (u: number): number => clamp(u) ** 2 * (3 - 2 * clamp(u));

export interface TossPose {
  along: number; // the share of the way from the body to where it will lie
  drop: number; // the share of the height between them it has come down
  up: number; // metres over that line, or over the ground once it has landed
  side: number; // metres off the line, to its right
  still: number; // 0 in the hand, 1 at rest: how far its tumbling has run down
  tilt: number; // radians a leaf leans as it sways
  air: boolean; // it has not touched the ground yet
}

/** The seconds, from its leaving the body, at which a thing touches the ground, each with how hard (1: as it lands). A shard never does. */
export function touches(id: LootId): readonly { at: number; hard: number }[] {
  const { flight, hops } = TOSS[MATTER_OF[id]];
  if (MATTER_OF[id] === 'shard') return [];
  let at = flight / HZ;
  const out = [{ at, hard: 1 }];
  for (const [seconds, metres] of hops) out.push({ at: (at += seconds), hard: Math.min(0.7, Math.sqrt(metres) * 1.7) });
  return out;
}

/** The seconds until a thing lies still. */
export const stillAt = (id: LootId): number => TOSS[MATTER_OF[id]].flight / HZ + TOSS[MATTER_OF[id]].hops.reduce((sum, [s]) => sum + s, 0) + (MATTER_OF[id] === 'glass' || MATTER_OF[id] === 'gem' ? 0.35 : 0);

/** Where a thing is `s` seconds after it left the body. */
export function tossAt(id: LootId, s: number): TossPose {
  const matter = MATTER_OF[id];
  const { flight, rise, hops, slide } = TOSS[matter];
  const land = flight / HZ;
  const u = clamp(s / land);
  if (matter === 'leaf') {
    const sway = Math.sin(u * Math.PI * 4.5) * Math.min(1, u * 3) * (1 - smooth((u - 0.82) / 0.18));
    return { along: 1 - (1 - u) ** 2, drop: u ** 1.7, up: rise * Math.sin(Math.PI * Math.min(1, u ** 0.85)) - 0.05 * Math.abs(sway), side: 0.34 * sway, still: u, tilt: 0.75 * Math.cos(u * Math.PI * 4.5) * (1 - smooth((u - 0.8) / 0.2)), air: u < 1 };
  }
  if (matter === 'shard') return { along: smooth(u), drop: smooth(u), up: rise * Math.sin(Math.PI * u) ** 1.3, side: 0, still: smooth(u), tilt: 0, air: u < 1 };
  const rest = Math.max(1e-3, stillAt(id) - land);
  if (u < 1) return { along: (1 - slide) * u, drop: u, up: rise * 4 * u * (1 - u), side: 0, still: (1 - slide) * u, tilt: 0, air: true };
  const after = clamp((s - land) / rest);
  const roll = 1 - slide * (1 - after) ** 2; // it goes on along the ground, slower and slower
  let [t, up] = [s - land, 0];
  for (const [seconds, metres] of hops) {
    if (t < seconds) {
      up = metres * 4 * (t / seconds) * (1 - t / seconds);
      break;
    }
    t -= seconds;
  }
  return { along: roll, drop: 1, up, side: 0, still: roll, tilt: 0, air: false };
}

interface Parts { [name: string]: THREE.Object3D | undefined }
const NAMES = ['loot-lie', 'loot-heart', 'loot-gleam', 'loot-shut', 'loot-open', 'loot-half-0', 'loot-half-1', 'loot-figure', 'loot-dots', 'loot-stone', 'loot-chips', 'loot-bead-0', 'loot-bead-1', 'loot-bead-2', ...[0, 1, 2, 3, 4, 5].map((i) => `loot-bit-${i}`)];
function partsOf(f: Figure): Parts {
  return (f.root.userData.lootParts ??= Object.fromEntries(NAMES.map((n) => [n, f.root.getObjectByName(n)]))) as Parts;
}

const HIDDEN = 1e-3;
const axis = new THREE.Vector3();

/**
 * Poses a thing's parts `s` seconds after it left the body (however long ago), `t` the game's seconds with the thing's own phase in them.
 * `heading`: the way it was thrown, in its own frame (radians, 0 its +z): it tumbles over its front.
 */
export function poseFoeLoot(f: Figure, s: number, t: number, heading = 0): void {
  const id = f.root.userData.foeLoot as LootId;
  const toss = TOSS[MATTER_OF[id]];
  const p = partsOf(f);
  const pose = tossAt(id, s);
  const lie = f.body.userData.lie as Lie | undefined;
  if (lie) { // one body: it tumbles over its front, and what is left of the turn is rolled out on the ground
    f.body.quaternion.setFromAxisAngle(axis.set(Math.cos(heading), 0, -Math.sin(heading)), -(1 - pose.still) * toss.turns * Math.PI * 2);
    f.body.position.y = pose.air ? THREE.MathUtils.lerp(0.11, lie.y, clamp((s * HZ) / toss.flight)) : lie.y;
  }
  bits(p, s, id);
  paper(p, s, toss.flight / HZ);
  leaf(f, p, pose, t, heading);
  life(p, t);
}

/** What scatters: together as it leaves the body, apart as it lands, each hopping a little after the last and turning its own way until it lies. */
function bits(p: Parts, s: number, id: LootId): void {
  if (!p['loot-bit-0']) return;
  const { flight, turns } = TOSS[MATTER_OF[id]];
  const [land, still] = [flight / HZ, stillAt(id)];
  for (let i = 0; i < 6; i++) {
    const o = p[`loot-bit-${i}`];
    if (!o) continue;
    const b = o.userData.bit as Bit;
    const own = clamp((s - i * 0.03) / still); // each a little behind the one before
    const apart = own <= 0 ? 0 : 0.18 + 0.82 * (1 - (1 - own) ** 2);
    const left = (1 - smooth(own)) * turns * Math.PI * 2;
    const hop = s > land && own < 1 ? 0.05 * Math.abs(Math.sin((s - land) * (15 + i * 2.3))) * (1 - own) * 2 : 0;
    o.position.set(b.x * apart, b.y + hop + (s < land ? 0.05 * Math.sin(i * 2.1) * (1 - s / land) : 0), b.z * apart);
    o.rotation.set(b.rx + left * (i % 2 ? 1 : -1.3), b.ry + left * 0.6, b.rz + left * (i % 3 ? 0.4 : -0.7));
  }
}

/** The packet of salts: shut in the air, and as it lands it springs open, over the ground and back. */
function paper(p: Parts, s: number, land: number): void {
  const [shut, open] = [p['loot-shut'], p['loot-open']];
  if (!shut || !open) return;
  const u = clamp((s - land) / 0.26);
  shut.visible = u < 0.35;
  shut.rotation.set((1 - clamp(s / land)) * 2.6, 0, (1 - clamp(s / land)) * -1.4);
  shut.scale.setScalar(1 + 0.5 * u);
  open.visible = u > 0.12;
  const k = u >= 1 ? 1 : 1 - Math.exp(-6.5 * u) * Math.cos(u * 9);
  open.scale.set(Math.max(HIDDEN, k), Math.max(HIDDEN, u >= 1 ? 1 : k * (1 + 0.8 * (1 - u))), Math.max(HIDDEN, k));
}

/** The leaf leans as it sways down, its halves folding and opening on their crease; on the ground its edge lifts to an air nobody feels. */
function leaf(f: Figure, p: Parts, pose: TossPose, t: number, heading: number): void {
  const [a, b] = [p['loot-half-0'], p['loot-half-1']];
  if (!a || !b) return;
  f.body.rotation.set(0, 0, 0);
  if (pose.air) f.body.quaternion.setFromAxisAngle(axis.set(Math.sin(heading), 0, Math.cos(heading)), pose.tilt);
  f.body.position.y = 0.016;
  const lift = heave(t, 0.62, 6);
  const fold = pose.air ? 0.35 + 0.4 * Math.sin(t * 9) * (1 - pose.still) : 0.05 + 0.03 * Math.sin(t * 1.7);
  a.rotation.z = -(fold + (pose.air ? 0 : 0.42 * lift + 0.05 * lift * Math.sin(t * 23)));
  b.rotation.z = pose.air ? fold : 0.03;
  const drawn = p['loot-figure'];
  if (drawn) {
    drawn.rotation.y = t * 0.35; // what is drawn on it is not still
    drawn.scale.setScalar(0.92 + 0.08 * Math.sin(t * 2.1));
  }
}

/** The life each keeps, in the air and on the ground. */
function life(p: Parts, t: number): void {
  const heart = p['loot-heart'];
  if (heart) {
    const k = heartbeat(t);
    heart.scale.set(1 + 0.55 * k, 1 + 0.22 * k, 1 + 0.55 * k);
  }
  for (let i = 0; i < 3; i++) {
    const o = p[`loot-bead-${i}`];
    if (!o) continue;
    const u = (t * 0.32 + i / 3) % 1; // a bubble makes its way along the glass
    o.position.set(-0.016, -0.1 + u * 0.16, 0.012 * Math.sin(i * 2.4 + t));
    o.scale.setScalar(Math.max(HIDDEN, Math.sin(Math.PI * u) * (0.7 + 0.3 * i)));
  }
  const glint = p['loot-gleam'];
  if (glint) {
    glint.scale.setScalar(Math.max(HIDDEN, 1.15 * heave(t, 1.05, 12) + 0.7 * heave(t + 1.1, 0.7, 20)));
    glint.rotation.y = t * 1.6;
  }
  const dots = p['loot-dots'];
  if (dots) {
    dots.position.y = 0.006 * Math.sin(t * 1.4); // now in the stone, now over it
    dots.rotation.y = 0.05 * Math.sin(t * 0.7);
  }
  const [stone, chips] = [p['loot-stone'], p['loot-chips']];
  if (stone) {
    stone.rotation.set(0.18 * Math.sin(t * 0.7), t * 0.75, 0.14 * Math.sin(t * 0.9));
    stone.position.y = (stone.userData.y ??= stone.position.y) + 0.035 * Math.sin(t * 1.35);
  }
  if (chips) {
    chips.rotation.set(0.3 * Math.sin(t * 0.5), -t * 1.1, 0.25 * Math.cos(t * 0.6));
    chips.position.y = (chips.userData.y ??= chips.position.y) + 0.035 * Math.sin(t * 1.35 + 0.5);
  }
}

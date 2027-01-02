/**
 * The butterflies (2027-01-01; data/wondersFaunaWing.ts CLOAKS and WHITES; docs/FAUNA_REALMS.md): one form, two lives (butterflyLife.ts). On the blasted heath the mourning-cloaks of "The Colour Out of
 * Space", "great, overgrown", sit on the sick growth round the well and open and shut all together. On the Dreamlands' flowers white ones sleep, and go up about whoever walks through them. Each sits on
 * a point of a leaf or a blossom that is really there (planting/seats.ts) and goes with it in the wind. All of a kind are one draw. Render only.
 */

import * as THREE from 'three';
import { createRng, hash2 } from '../../core/rng';
import { CLOAKS, WHITES } from '../../data/wondersFaunaWing';
import { roadShare } from '../../world/regionPlan';
import { chunkContent } from '../../world/chunks';
import { worldLayout } from '../../world/placements';
import { inDungeon, surface } from '../../world/terrain';
import { chunkOf, regionAt } from '../../world/worldMap';
import { seatsAbout, type Liked, type Seat } from '../planting/seats';
import { butterflyFrag, BUTTERFLY_VERT, type Plumage } from '../shaders/butterfly';
import { worldUniforms } from '../worldMaterial';
import { butterflyForm, CUTS } from './butterflyForm';
import { between, cloaks, flier, whites, type Company, type Flier } from './butterflyLife';
import type { Wonder, WonderFrame } from './wonder';

const MOST = 1500;

/** What both of them are drawn with: one mesh, as many of it as there are. */
function swarmOf(scene: THREE.Object3D, kind: Plumage): { begin(): void; put(f: Flier, seen: number): void; end(): void } {
  const geo = butterflyForm(CUTS[kind]);
  const own = (name: string, n: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * n), n).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const all = [own('aAt', 4), own('aWay', 4), own('aWing', 4), own('aRide', 2), own('aWind', 4)] as const;
  const [at, way, wing, ride, wind] = all;
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uPale: { value: (kind === 'white' ? WHITES : CLOAKS).pale } }, vertexShader: BUTTERFLY_VERT, fragmentShader: butterflyFrag(kind), side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let n = 0;
  return {
    begin() {
      n = 0;
    },
    put(f, seen) {
      if (n >= MOST || seen <= 0.01) return;
      at.setXYZW(n, f.x, f.y + 0.012, f.z, f.size);
      way.setXYZW(n, Math.sin(f.yaw), Math.cos(f.yaw), f.pitch, f.bank);
      wing.setXYZW(n, f.fore, f.hind, f.flex, f.seed);
      // what sits goes with its leaf; what has only just left it, or is nearly there, a little still
      const s = f.seat;
      const sits = f.act === 'rest' || (f.act === 'up' && f.t < 0) ? 1 : f.act === 'home' ? Math.max(0, 1 - 2.5 * Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z)) : Math.max(0, 1 - f.t * 4);
      ride.setXY(n, s.sway * sits, seen);
      wind.setXYZW(n, s.wind[0], s.wind[1] * sits, 0, s.wind[3]);
      n++;
    },
    end() {
      mesh.visible = n > 0;
      geo.instanceCount = n;
      for (const a of all) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n * a.itemSize);
        a.needsUpdate = n > 0;
      }
    },
  };
}

interface Way { region: string; every: number; share: number; about: number; near: number; rises: number; apart: number; tries: number; salt: number; of: readonly [number, number] }
/** What a company of them is, and where: the same squares for both kinds. */
interface Kind {
  way: Way;
  like: Liked;
  /** Whether the place will do; for the mourning-cloaks, the bearing of the well from it, and how far that is. */
  place(x: number, z: number): { to: number; off: number } | null;
  size(rng: () => number): number;
  live(c: Company, f: WonderFrame, going: { way: number; pace: number }, rng: () => number): void;
}

/** Of many places to sit the highest, no two nearer than `apart`: on what stands over the rest, where it is seen, and not down among the stalks. */
function crowns(seats: readonly Seat[], apart: number, most: number): Seat[] {
  const high = new Map(seats.map((s) => [s, s.y - surface(s.x, s.z)]));
  const out: Seat[] = [];
  for (const s of [...seats].sort((a, b) => high.get(b)! - high.get(a)!)) {
    if (out.length >= most) break;
    if (!out.some((o) => Math.hypot(o.x - s.x, o.z - s.z) < apart)) out.push(s);
  }
  return out;
}

function createButterflies(scene: THREE.Object3D, name: string, plumage: Plumage, k: Kind): Wonder {
  const rng = createRng(k.way.salt * 977);
  const swarm = swarmOf(scene, plumage);
  const companies = new Map<string, Company | null>();
  const { way } = k;
  let wait = 0;
  let was: { x: number; z: number } | null = null;
  const going = { way: 0, pace: 0 };

  /** The company of a square, once what it sits on has been laid; undefined: not yet. */
  const sought = (i: number, j: number): Company | null | undefined => {
    if (hash2(i, j, way.salt) > way.share) return null;
    const [x, z] = [(i + 0.2 + 0.6 * hash2(i, j, way.salt + 1)) * way.every, (j + 0.2 + 0.6 * hash2(i, j, way.salt + 2)) * way.every];
    const spot = regionAt(x, z)?.id === way.region && !inDungeon(x, z) ? k.place(x, z) : null;
    if (!spot) return null;
    const of = Math.round(between(rng, way.of));
    const all = seatsAbout(x, z, way.about, Math.ceil(of * way.tries), way.apart * 0.4, k.like, rng);
    if (!all) return undefined;
    const roads = chunkContent(chunkOf(x), chunkOf(z)).roads;
    const seats = crowns(all.filter((s) => roadShare(roads, s.x, s.z) < 0.3), way.apart, Math.ceil(of * 1.6));
    if (seats.length < 8) return null;
    const c: Company = { at: { x, y: surface(x, z), z }, fliers: [], seats, ...spot, up: 0 };
    for (let n = 0; n < Math.min(of, Math.floor(seats.length * 0.7)); n++) c.fliers.push(flier(seats[n]!, spot.off ? spot.to + (rng() - 0.5) * 0.5 : rng() * Math.PI * 2, k.size(rng), rng));
    return c;
  };

  return {
    names: [name],
    regions: [way.region],
    reach: way.near,
    places: () => [...companies.values()].flatMap((c) => (c && c.fliers.length ? [{ ...c.fliers[0]!.seat }] : [])),
    call() {
      for (const c of companies.values()) for (const f of c?.fliers ?? []) f.wait = Math.min(f.wait, 3 * f.seed);
    },
    update(f, here) {
      if (!here) {
        if (!companies.size) return;
        companies.clear();
        swarm.begin();
        swarm.end();
        return;
      }
      const { me } = f.seen;
      if (was && f.dt > 0) {
        const [dx, dz] = [me.x - was.x, me.z - was.z];
        const pace = Math.hypot(dx, dz) / f.dt;
        going.pace += (Math.min(9, pace) - going.pace) * Math.min(1, f.dt * 8);
        if (pace > 0.4) going.way = Math.atan2(dx, dz);
      }
      was = { x: me.x, z: me.z };
      if (--wait <= 0) {
        wait = 6;
        const reach = way.near + way.about;
        const keep = new Set<string>();
        let looked = false; // (one to a look: each goes over what grows there)
        for (let i = Math.floor((f.eye.x - reach) / way.every); i <= Math.floor((f.eye.x + reach) / way.every); i++) for (let j = Math.floor((f.eye.z - reach) / way.every); j <= Math.floor((f.eye.z + reach) / way.every); j++) {
          const key = `${i}:${j}`;
          keep.add(key);
          if (looked || companies.has(key)) continue;
          const c = sought(i, j);
          if (c !== undefined) companies.set(key, c);
          looked = !!c;
        }
        for (const key of companies.keys()) if (!keep.has(key)) companies.delete(key);
      }
      swarm.begin();
      for (const c of companies.values()) {
        if (!c) continue;
        const d = Math.hypot(c.at.x - f.eye.x, c.at.z - f.eye.z);
        if (d > way.near + way.about) continue;
        k.live(c, f, going, rng);
        for (const b of c.fliers) {
          const away = Math.hypot(b.x - f.eye.x, b.y - f.eye.y, b.z - f.eye.z);
          swarm.put(b, b.seen * Math.min(1, Math.max(0, (way.near - away) / way.rises)) * Math.min(1, Math.max(0, (away - 0.5) / 0.8)));
        }
      }
      swarm.end();
    },
  };
}

export const createCloaks = (scene: THREE.Object3D): Wonder => {
  const C = CLOAKS;
  return createButterflies(scene, 'cloaks', 'cloak', {
    way: { ...C, salt: 9101 },
    like: (tall, up) => tall > C.tall && up > C.up,
    place(x, z) {
      const well = worldLayout().arenas.find((a) => a.region === C.region && a.bosses.includes(C.boss));
      const off = well ? Math.hypot(well.x - x, well.z - z) : 0;
      return well && off > C.ring[0] && off < C.ring[1] ? { to: Math.atan2(well.x - x, well.z - z), off } : null;
    },
    size: (rng) => C.size * (1 + C.spread * (2 * rng() - 1)),
    live: (c, f, _going, rng) => cloaks(c, f.dt, f.time, f.seen.me, f.seen.peace, Math.max(f.rain, f.storm), rng),
  });
};

export const createWhites = (scene: THREE.Object3D): Wonder => {
  const W = WHITES;
  return createButterflies(scene, 'whites', 'white', {
    way: { ...W, salt: 9201 },
    like: (_tall, _up, heart) => heart > W.heart,
    place: () => ({ to: 0, off: 0 }),
    size: (rng) => W.size * (1 + W.spread * (2 * rng() - 1)),
    live: (c, f, going, rng) => whites(c, f.dt, f.time, f.seen.me, going.way, going.pace, f.seen.peace, Math.max(f.rain, f.storm), rng),
  });
};

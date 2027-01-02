/**
 * The small lives drawn (playtest round 18; data/fauna.ts places them by world/haunts.ts, and
 * critterLife.ts lives them): the critters of the chunks about the investigator live each frame and
 * are drawn, each in its own body (2026-12-31: models/lifeBodies.ts; as sprites, critterSprites.ts,
 * where there is none); fireflies are glows alone. With them live those a scene has in it (world/
 * sceneLives.ts), and those of a dungeon's rooms (roomLives.ts), which are all that is drawn under a
 * dungeon's roof. A shot, or a blow struck near, sends the birds and beasts off, and the first of a
 * startled flock cries as it goes. They know of whoever goes about there, in a game for two of both (walkers.ts);
 * and they are looked for and peopled a little at a time as he comes from one chunk into the next (2027-01-02: it
 * was done at once, and with the finding of Innsmouth's herds in it that held the picture). Read-only on the simulation.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import { CRITTERS, type CritterId } from '../data/fauna';
import { HERDS } from '../data/herds';
import { DRINK_LIFE, FAUNA, HERD_LIFE, ROUND_LIFE, ROW_LIFE } from '../data/tuning';
import type { VoiceId } from '../data/voices';
import { isBroken } from '../systems/breakables';
import { companionStanding } from '../systems/coop';
import type { Game } from '../systems/components';
import { calmOf } from '../systems/omens';
import { propKey } from '../world/breakables';
import { nestsOf, type Nest } from '../world/haunts';
import { herdsIn, herdsJob, waterOver, type Herd } from '../world/herds';
import { drinkPlacesJob, type DrinkPlace } from '../world/drinkPlaces';
import { roundsJob, type Round } from '../world/rounds';
import { surface } from '../world/terrain';
import type { Prop } from '../world/props';
import { chunkContent } from '../world/chunks';
import { sceneLivesOf } from '../world/sceneLives';
import { chunkKey, chunkOf } from '../world/worldMap';
import { seatOf } from './beds';
import { warmPlace } from './warmStones';
import { birth, crier, live, passing, startle, type Life } from './critterLife';
import { companyOf, forebode, scare, type Company } from './herdLife';
import { omenBy } from './forebodings';
import { affright, comersTo } from './drinkLife';
import { bolt, roverOf } from './roundLife';
import { createCritterSprites } from './critterSprites';
import { createHalos } from './halos';
import { hunterBy } from './hunters';
import { noteOf } from './models/lifeActs';
import { lanternReach } from './lanternReach';
import { createLifeBodies } from './models/lifeBodies';
import { lifeShown } from './models/lifeLoad';
import { roomLives } from './roomLives';
import { addRipple } from './seaRipples';
import { follow, minds, type Walker } from './walkers';
import { worldUniforms } from './worldMaterial';

const ROOMS = 45; // metres from the lens a room's own are drawn
const GLOWS = 120;
const FIREFLY = [0.9, 0.86, 0.52] as const;
const FAR_CHUNKS = 2; // chunks about the investigator's own whose companies live, where they are of a kind that is seen a long way off
const FAR_REALMS: ReadonlySet<string> = new Set(Object.entries(HERDS).filter(([, rules]) => rules.some((r) => (CRITTERS[r.critter].far ?? 0) > FAUNA.draw)).map(([id]) => id));
const ROUNDS_KEY = Infinity; // those that keep a round, of no chunk
const WATER_KEY = -Infinity; // those that come out of a wood to drink, of no chunk either
const GATHER_MS = 1.5; // ms a frame given to finding out who lives about the investigator, as he comes into another chunk
const SEAT_MS = 2; // ms a frame given to carrying perched critters onto their drawn props (render/beds.ts)

export interface Fauna {
  /** Lives them and draws those near the lens; `hidden` (under a dungeon's roof): none drawn. */
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
  /** Those living now (for the debug console). */
  readonly lives: () => Life[];
  /** A flock of `kind` crossing the sky from `at`, heading `yaw` at `speed` m/s for `seconds`. */
  flock(kind: CritterId, count: number, at: V3, yaw: number, speed: number, seconds: number): void;
  /** Whose voices those that are about have. */
  voices(): Set<CritterId>;
}

export function createFauna(scene: THREE.Scene, g: Game, cry: (voice: VoiceId, at: V3, who: CritterId, going: boolean, gain?: number) => void, plop: (at: V3, size: number) => void = () => {}): Fauna {
  const fog = { value: 1 }; // their own share of the world's fog
  const sprites = createCritterSprites(scene, fog);
  const bodies = createLifeBodies(scene, fog, (x, z, hard) => { // (only one that wades has feet in the water)
    if (waterOver(x, z) > 0.02) addRipple(x, z, worldUniforms.uTime.value, FAUNA.ring * hard);
  });
  const glows = createHalos(GLOWS, 0.5);
  scene.add(glows.mesh);

  const lives = new Map<number, Life[]>(); // by chunk
  lives.set(NaN, []); // flocks crossing the sky, of no chunk
  lives.set(ROUNDS_KEY, []);
  lives.set(WATER_KEY, []);
  const me: Walker = { x: 0, y: 0, z: 0, pace: 0 };
  const mate: Walker = { x: 0, y: 0, z: 0, pace: 0 }; // whoever came with him...
  let other: Walker | undefined; // ...while they stand in the open world
  let [here, last, now, lastCry, lastNote] = [NaN, -1, 0, -Infinity, -Infinity];
  /** One moment of one of them, as it finds whoever is about. */
  const moment = (l: Life, dt: number, time: number): boolean => {
    const who = minds(l, me, other);
    return live(l, dt, time, who, who.pace, who === me ? other : me);
  };
  const heard = (l: Life): void => {
    if (!l.def.cry || (l.def.goes === 'dives' && l.mode === 'flee') || now - lastCry < FAUNA.cryGap) return; // (what goes to the water is heard as it goes in)
    lastCry = now;
    bodies.cried(l);
    cry(l.def.cry, { x: l.x, y: l.y, z: l.z }, l.def.says ?? l.nest.critter, l.mode === 'flee');
  };
  /** Whether it is about, near the investigator, and one that cries now and then of itself. */
  const idles = (l: Life): boolean => !!l.def.idle && !l.waiting && l.act !== 'sleep' && l.seen > 0.5 && (l.x - me.x) ** 2 + (l.z - me.z) ** 2 < (l.def.carries ?? FAUNA.idle) ** 2;
  const notes = new WeakMap<Life, number>(); // of those that sing: how far through its note each was as it was last looked at
  /** Those whose throats begin to fill this moment are heard: not all of a shore, but enough of it. */
  const sing = (list: readonly Life[], time: number): void => {
    for (const l of list) {
      if (!l.def.sings || !l.def.cry || l.waiting || l.act !== 'pipe' || l.mode !== 'rest' || (l.x - me.x) ** 2 + (l.z - me.z) ** 2 > FAUNA.sings.far ** 2) continue;
      const note = noteOf(l, time);
      const before = notes.get(l);
      notes.set(l, note ?? 1);
      if (note === undefined || before === undefined || note >= before || now - lastNote < FAUNA.sings.apart) continue;
      lastNote = now;
      cry(l.def.cry, { x: l.x, y: l.y, z: l.z }, l.def.says ?? l.nest.critter, false, l.def.sings);
    }
  };
  const disturb = (at: V3, reach: number): void => {
    for (const list of lives.values()) for (const l of list) if (!l.waiting && Math.hypot(l.x - at.x, l.z - at.z) < reach && startle(l, at, now)) heard(l.company?.first ?? l);
  };
  g.events.on('Shot', ({ from }) => disturb(from, FAUNA.shot));
  g.events.on('Hit', ({ target, outcome }) => {
    const at = outcome === 'dodged' ? undefined : g.ecs.c.transform.get(target)?.pos;
    if (at) disturb(at, FAUNA.blow);
  });
  g.events.on('Broke', ({ prop, at }) => { // 2026-12-28: a crow does not sit on a fence that is not there, and does not come back to it
    unseated = unseated.filter((u) => !u.base.on || propKey(u.base.on) !== prop);
    for (const list of lives.values()) for (const l of list) if (l.nest.on && propKey(l.nest.on) === prop) {
      l.homeless = true;
      if (l.waiting) [l.waiting, l.mode] = [false, 'gone'];
      else if (startle(l, at)) heard(l);
    }
    disturb(at, FAUNA.blow);
  });

  const seated = new WeakMap<Nest, Nest | null>(); // a nest as it sits on what is drawn (render/beds.ts), by the nest the haunts or a scene gave; none, if nothing bears it
  const sitting = new WeakMap<Prop, Nest[]>(); // who sits on a prop already: no two sit in one place (2027-01-01: a stone's gulls stood in one another)
  let unseated: { life: Life; base: Nest; region: string | undefined; key: number }[] = []; // lives on a prop not yet carried onto it
  /** Carries waiting lives onto their props for at most `budget` ms (a prop's pieces are built to find its top), those nearest the investigator first. */
  const seat = (budget: number): void => {
    const until = performance.now() + budget;
    while (unseated.length && performance.now() < until) {
      let k = 0;
      for (let i = 1; i < unseated.length; i++) {
        const [l, m] = [unseated[i].life, unseated[k].life];
        if ((l.x - me.x) ** 2 + (l.z - me.z) ** 2 < (m.x - me.x) ** 2 + (m.z - me.z) ** 2) k = i;
      }
      const { life, base, region } = unseated.splice(k, 1)[0];
      if (!seated.has(base)) {
        const others = (base.on && sitting.get(base.on)) ?? [];
        const sits = life.def.habit === 'bask' ? warmPlace(base, region, others, worldUniforms.uLightDir.value as THREE.Vector3) : seatOf(base, region, others);
        seated.set(base, sits);
        if (sits && base.on) sitting.set(base.on, [...others, sits]);
      }
      const to = seated.get(base);
      if (!to) continue; // (it goes on waiting, and is never seen)
      const { high, face } = birth(to);
      Object.assign(life, { nest: to, x: to.x, y: to.y, z: to.z, high, face, seen: 0, waiting: false });
    }
  };
  const companies = new Map<Herd, Company>(); // those living now
  let sentry = 0;
  /** Those of a piece of ground, feeding on it (world/herds.ts): none, if their bodies were not read. */
  const ranging = (herd: Herd): Life[] => {
    if (!herd.nests.every((n) => lifeShown(n.critter))) return [];
    const company = companyOf(herd);
    companies.set(herd, company);
    company.all.push(...herd.nests.map((n) => ({ ...birth(n), company, high: false })));
    return [...company.all];
  };
  const seconds = new WeakMap<Nest, Nest>();
  /** Another of the same kind at the same haunt, which finds a place of its own there. */
  const second = (n: Nest): Nest => seconds.get(n) ?? (seconds.set(n, { ...n, seed: n.seed + 7919 }), seconds.get(n)!);
  /** A chunk's small lives: its nests', and, where the horrors of the region are gone, more (round 26: life comes back as they fall). */
  const lived = (cx: number, cz: number): Life[] => {
    const here = chunkContent(cx, cz);
    const region = (here.region ?? here.coast)?.id;
    const bases = nestsOf(cx, cz).filter((n) => !n.on || !isBroken(g, propKey(n.on)));
    const more = Math.round(bases.length * 0.7 * calmOf(g, g.overworld?.region ?? null));
    const own = sceneLivesOf(cx, cz).filter((n) => lifeShown(n.critter)); // (as sprites are, a scene's are its own still shapes: render/propMeshes.ts)
    const twins = bases.slice(0, more).map(second);
    return [...herdsIn(cx, cz).filter((h) => !seenFar(h)).flatMap(ranging), ...[...bases, ...twins, ...own].map((base) => {
      const life = birth(seated.get(base) ?? base);
      if (base.on && !seated.has(base)) [life.waiting, life.seen] = [true, 0], unseated.push({ life, base, region, key: chunkKey(cx, cz) }); // unseen till it sits where it is drawn
      else if (base.on && !seated.get(base)) [life.waiting, life.seen] = [true, 0];
      return life;
    })];
  };

  const rovers = new Map<Round, Life>();
  /** Those that keep a round: about while the investigator is near some of it. */
  const rove = (about: readonly Round[]): void => {
    for (const [round, l] of rovers) if (round.stops.every((s) => Math.hypot(s.x - me.x, s.z - me.z) > ROUND_LIFE.far) && Math.hypot(l.x - me.x, l.z - me.z) > FAUNA.draw) rovers.delete(round);
    for (const round of about) if (!rovers.has(round) && lifeShown(round.rule.critter)) {
      const born = birth({ critter: round.rule.critter, x: round.stops[0]!.x, y: round.stops[0]!.y, z: round.stops[0]!.z, seed: round.seed });
      const rover = roverOf(round, born.rng);
      rovers.set(round, Object.assign(born, { rover, high: false, mode: 'gone' as const, wait: 0, seen: 0 })); // (it comes into it where it is not seen to: roundLife.ts)
    }
    lives.set(ROUNDS_KEY, [...rovers.values()]);
  };

  const drinkers = new Map<DrinkPlace, Life[]>();
  /** Those that come out of a wood to drink: about while the investigator is near their water. */
  const water = (about: readonly DrinkPlace[]): void => {
    for (const [place, all] of drinkers) if (Math.hypot(place.x - me.x, place.z - me.z) > DRINK_LIFE.far && all.every((l) => Math.hypot(l.x - me.x, l.z - me.z) > (l.def.far ?? FAUNA.draw))) drinkers.delete(place);
    for (const place of about) {
      const { critter, young } = place.rule;
      if (drinkers.has(place) || !lifeShown(critter) || !lifeShown(young)) continue;
      const nest = (who: CritterId, seed: number): Nest => ({ critter: who, x: place.brink.x, y: place.brink.y, z: place.brink.z, seed });
      drinkers.set(place, comersTo(place, birth(nest(critter, place.seed)), place.beside ? birth(nest(young, place.seed + 1)) : undefined));
    }
    lives.set(WATER_KEY, [...drinkers.values()].flat());
  };

  /** Whether a company is drawn from so far off that the nine chunks about the investigator do not hold all of it that is to be seen. */
  const seenFar = (h: Herd): boolean => (CRITTERS[h.rule.critter].far ?? 0) > FAUNA.draw;
  /** The chunks so far about (cx, cz), the nearest first. */
  const around = (cx: number, cz: number, far: number): [cx: number, cz: number][] => {
    const all: [number, number][] = [];
    for (let dx = -far; dx <= far; dx++) for (let dz = -far; dz <= far; dz++) all.push([dx, dz]);
    return all.sort((a, b) => a[0] ** 2 + a[1] ** 2 - b[0] ** 2 - b[1] ** 2).map(([dx, dz]) => [cx + dx, cz + dz]);
  };
  const farKey = (cx: number, cz: number): number => chunkKey(cx, cz) + 0.5; // (beside the chunk's own, a key that no chunk has)
  /** What is left behind, as the investigator comes into chunk (cx, cz), is emptied. */
  const leave = (cx: number, cz: number): void => {
    const keep = new Set([...around(cx, cz, FAUNA.near).map((c) => chunkKey(...c)), ...around(cx, cz, FAR_CHUNKS).map((c) => farKey(...c))]);
    for (const key of [...lives.keys()]) if (!keep.has(key) && !Number.isNaN(key) && key !== ROUNDS_KEY && key !== WATER_KEY) {
      for (const l of lives.get(key)!) if (l.company) companies.delete(l.company.herd);
      lives.delete(key);
    }
    unseated = unseated.filter((u) => keep.has(u.key)); // a chunk left behind is not seated for nothing
  };
  /** They come to live in a chunk: where one would be there before the investigator's eyes, it shows over a moment. */
  const settle = (key: number, all: Life[]): void => {
    for (const l of all) if (Math.hypot(l.x - me.x, l.z - me.z) < (l.def.far ?? FAUNA.draw)) l.seen = 0;
    lives.set(key, all);
  };
  /** ...and what comes about him is found and peopled, the nearest first. A sliced job. */
  function* gather(cx: number, cz: number): Generator<void, void> {
    for (const [x, z] of around(cx, cz, FAUNA.near)) {
      const key = chunkKey(x, z);
      if (lives.has(key)) continue;
      yield* herdsJob(x, z);
      nestsOf(x, z);
      yield;
      settle(key, lived(x, z));
      yield;
    }
    for (const [x, z] of around(cx, cz, FAR_CHUNKS)) {
      const c = chunkContent(x, z);
      yield;
      if (lives.has(farKey(x, z)) || !FAR_REALMS.has((c.region ?? c.coast)?.id ?? '')) continue;
      settle(farKey(x, z), (yield* herdsJob(x, z)).filter(seenFar).flatMap(ranging));
    }
    rove(yield* roundsJob(me.x, me.z, ROUND_LIFE.near));
    water(yield* drinkPlacesJob(me.x, me.z, DRINK_LIFE.near));
  }
  let gathering: Generator<void, void> | null = null;
  /** Goes on with it for so many milliseconds. */
  const gathers = (budget: number): void => {
    const until = performance.now() + budget;
    while (gathering && performance.now() < until) if (gathering.next().done) gathering = null;
  };

  const housed = new WeakMap<readonly Nest[], Life[]>(); // those of a room, by its list of them: a room built again has new ones
  /** Lives those of the dungeons' rooms that are near the lens, and gives each to `draw`. */
  const inRooms = (eye: V3, time: number, dt: number, draw: (l: Life) => void): void => {
    for (const nests of roomLives().values()) {
      const [first] = nests;
      if (!first || (first.x - eye.x) ** 2 + (first.z - eye.z) ** 2 > (ROOMS * 2) ** 2) continue;
      let list = housed.get(nests);
      if (!list || list.length !== nests.length) housed.set(nests, (list = nests.map(birth)));
      for (const l of list) {
        if ((l.x - eye.x) ** 2 + (l.y - eye.y) ** 2 + (l.z - eye.z) ** 2 > ROOMS ** 2) continue;
        if (dt > 0) moment(l, dt, time);
        draw(l);
      }
    }
  };

  return {
    voices: () => new Set([...lives.values()].flat().map((l) => l.def.says ?? l.nest.critter)),
    lives: () => [...lives.values()].flat(),
    flock(kind, count, at, yaw, speed, seconds) {
      const [dx, dz] = [Math.sin(yaw), Math.cos(yaw)];
      const flying = lives.get(NaN)!;
      for (let i = 0; i < count; i++) {
        const [side, back] = [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.7, Math.ceil(i / 2) * 1.5]; // a loose V
        const x = at.x - dx * back + dz * side;
        const z = at.z - dz * back - dx * side;
        flying.push(passing({ critter: kind, x, y: at.y + (Math.random() - 0.5) * 1.6, z, seed: (Math.random() * 1e9) | 0 }, dx * speed, dz * speed, seconds));
      }
    },
    update(camera, time, hidden) {
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, time - last));
      [last, now] = [time, time];
      const p = g.overworld ? g.ecs.c.transform.get(g.player.id)?.pos : undefined; // the open world's alone: none in the arena
      const beside = p && companionStanding(g) ? g.ecs.c.transform.get(g.coop!.seat.id)?.pos : undefined;
      if (beside) follow(mate, beside, dt);
      other = beside && mate;
      if (p) {
        follow(me, p, dt);
        const key = chunkKey(chunkOf(p.x), chunkOf(p.z));
        if (key !== here) {
          here = key;
          leave(chunkOf(p.x), chunkOf(p.z));
          gathering = gather(chunkOf(p.x), chunkOf(p.z));
        }
      }
      seat(SEAT_MS);
      gathers(GATHER_MS);
      if ((sentry += dt) > 0.4) { // what hunts sends them off before it is seen: they are worth watching
        sentry = 0;
        for (const c of companies.values()) {
          const foe = hunterBy(g, c.herd, HERD_LIFE.foe + c.herd.rule.spread);
          if (foe && scare(c, foe, time) && c.first) heard(c.first);
          const omen = !foe && c.herd.rule.knows && omenBy(c.herd.x, c.herd.z, c.herd.rule.knows, time);
          if (omen && forebode(c, omen.at, omen.off < omen.flees, time) && c.first) heard(c.first);
        }
        for (const l of rovers.values()) {
          const foe = l.mode === 'gone' || l.mode === 'flee' ? undefined : hunterBy(g, l, HERD_LIFE.foe);
          if (foe && bolt(l, foe, time)) heard(l);
        }
        for (const all of drinkers.values()) {
          const foe = all.some((l) => l.mode !== 'gone' && l.mode !== 'flee') ? hunterBy(g, all[0]!, HERD_LIFE.foe) : undefined;
          if (foe) for (const l of all) if (affright(l, foe) && l === all[0]) heard(l);
        }
      }
      for (const c of companies.values()) if (c.herd.line) c.light = lanternReach(ROW_LIFE.bears, ROW_LIFE.foot); // (what has no eyes feels his light)
      if (dt > 0) for (const list of lives.values()) for (const l of list) {
        if (!l.waiting && moment(l, dt, time)) heard(crier(l));
        if (!l.splash) continue;
        l.splash = false;
        if (hidden) continue;
        if (l.def.cry) cry(l.def.cry, { x: l.x, y: l.y, z: l.z }, l.def.says ?? l.nest.critter, true);
        plop({ x: l.leap?.to.x ?? l.x, y: Math.max(l.y, surface(l.x, l.z) + waterOver(l.x, l.z)), z: l.leap?.to.z ?? l.z }, l.def.size);
      }
      if (dt > 0 && p && !hidden) for (const list of lives.values()) for (const l of list) if (idles(l) && Math.random() < dt / l.def.idle!) heard(l);
      if (dt > 0 && p && !hidden) for (const list of lives.values()) sing(list, time);
      const flying = lives.get(NaN)!;
      if (flying.some((l) => l.mode === 'gone')) lives.set(NaN, flying.filter((l) => l.mode !== 'gone')); // a flock over, gone for good
      fog.value = worldUniforms.uFogAmount.value * FAUNA.fog;
      const eye = camera.position;
      glows.begin();
      sprites.begin(camera);
      bodies.begin(eye);
      const draw = (l: Life): void => {
        if (l.waiting || l.seen <= 0.02 || (l.x - eye.x) ** 2 + (l.y - eye.y) ** 2 + (l.z - eye.z) ** 2 > (l.def.far ?? FAUNA.draw) ** 2) return;
        if (l.def.glow) glows.put(l.x, l.y, l.z, 0.42, FIREFLY, 1.3 * l.seen);
        else if (bodies.has(l)) bodies.draw(l, dt, time, minds(l, me, other));
        else sprites.draw(l, time);
      };
      if (!hidden) for (const list of lives.values()) list.forEach(draw);
      inRooms(eye, time, dt, draw);
      glows.end();
      sprites.finish();
      bodies.finish();
    },
  };
}

/**
 * What glows about a creature's picture (split from creatureViews.ts, round 83): the faint halo about the eyes (and the
 * marks that glow) of a sprite, which comes out of the dark as the investigator nears and out of a mist once the creature
 * has seen them; a failing mind sees them swell and burn; and a horror's voice and its phase make them flare. The atlas
 * knows where the eyes are in each frame of the generated sprites, `REVIEWED_EYES` in each reviewed form's front view.
 * 2027-01-01 (docs/EYES.md): they are lights laid over the mist (eyeLights.ts), each dimmed by what lies before it and scattered in it; and a model's are
 * of the two kinds its tale gives it (data/eyeLights.ts): those that burn of themselves are seen from further off than the body, and those that
 * shine throw the lantern's own light back, while it burns and they look at it. Render only.
 */

import * as THREE from 'three';
import type { Entity } from '../core/ecs';
import { BOSS_PRESENCE } from '../data/fxTuning';
import { REVIEWED_EYES } from '../data/reviewedLook';
import { EYE_LIGHT, type EyeLight, thrownBack } from '../data/eyeLights';
import { FOG_EYES, LANTERN, LIGHT } from '../data/tuning';
import type { Game } from '../systems/components';
import { sight } from '../systems/perception';
import type { Look } from './creatureLook';
import { createEyeLights } from './eyeLights';
import { createHalos } from './halos';
import { CELL, type SpriteAtlas } from './sprites/atlas';
import { MIST } from './volumetricFog';
import { worldUniforms } from './worldMaterial';

const EYES_MIND = { swell: 0.7, gain: 0.8 } as const; // how much more a failing mind (0..1) sees of their glow: wider, and brighter

/** What a model says of an eye of its own as it stands now: its kind, and where it looks (a unit way on the ground, and how open it is). */
export interface EyeNow {
  def: EyeLight;
  open: number; // 0 shut .. 1 open
  scale: number; // how many times its own size it is drawn
  ahead: { x: number; z: number };
}

export interface CreatureGlow {
  readonly mesh: THREE.Mesh;
  /** The eyes' lights, laid over the mist. */
  readonly lights: THREE.Mesh;
  begin(): void;
  end(): void;
  /** A halo about a horror's body at (x, y, z), `radius` metres, in `rgb` at `gain`. */
  halo(x: number, y: number, z: number, radius: number, rgb: ArrayLike<number>, gain: number): void;
  /** An eye (or a lit mark) of a creature's model at (x, y, z), `spread` metres wide: it looks out of the dark as the investigator nears, and out of a mist once it has seen them, as a drawn one's do. */
  spot(x: number, y: number, z: number, spread: number, rgb: ArrayLike<number>, look: Look, eye: THREE.Vector3, out: number, reach?: number, now?: EyeNow): void;
  /** A faint glow about the eyes of a generated sprite drawn at (x, y, z), `size` metres, in atlas cell `cell`. */
  eyes(cell: number, x: number, y: number, z: number, size: number, flip: boolean, look: Look, eye: THREE.Vector3, out?: number): void;
  /** The eyes of a reviewed form seen from the front (the art holds them only there), where `REVIEWED_EYES` has them; `flare` (0..1): its voice. */
  reviewedEyes(key: string, size: { width: number; height: number; groundOffset: number }, x: number, y: number, z: number, look: Look, eye: THREE.Vector3, out: number, flare: number): void;
  /** 0..1: how far this creature's eyes have come out of the mist (it sees the investigator, in a mist: they come out of it, not on), dimmed in a blink now and then (round 35). */
  mistLook(id: Entity, time: number): number;
  forget(live: ReadonlySet<Entity>): void;
}

export function createCreatureGlow(g: Game, atlas: SpriteAtlas, flat: THREE.Vector3, capacity: number): CreatureGlow {
  const glows = createHalos(capacity, 0.55);
  const lights = createEyeLights(capacity * 4); // (a shoggoth alone has thirty)
  const looking = new Map<Entity, number>(); // 0..1: how far a creature's eyes have come out of the mist (round 35)
  const rgbOf = new Float32Array(3);
  const smooth = THREE.MathUtils.smoothstep;
  /** What its look leaves of any light of its own. */
  const there = (look: Look): number => look.opacity * (1 - look.sink) * (1 - (look.dissolve ?? 0)) * (look.appear ?? 1);
  /** A faint glow at (px, py, pz), `spread` metres wide, in colour `rgb`: eyes, or a mark that glows, that look out of the dark as the investigator nears, or out of a mist once they have seen them. */
  const glow = (px: number, py: number, pz: number, spread: number, rgb: ArrayLike<number>, look: Look, eye: THREE.Vector3, out = 0, flare = 0, reach = 0, core = true): void => {
    const [lo, hi] = reach > 0 ? [reach * 0.6, reach] : LIGHT.eyes; // (a model's lights that carry further: data/creatureFx.ts FAR_READ)
    const d = Math.hypot(px - eye.x, py - eye.y, pz - eye.z);
    const near = Math.max(1 - smooth(d, lo, hi), out * (1 - smooth(d, hi, hi + FOG_EYES.reach))); // in a mist, one that has seen the investigator looks out of it from far off
    const mind = worldUniforms.uMind.value; // a failing mind sees them swell and burn
    const gain = (LIGHT.eyeGlow.gain * (1 + EYES_MIND.gain * mind) * (1 + BOSS_PRESENCE.eyes * flare) + FOG_EYES.boost * out) * near * there(look);
    const wide = LIGHT.eyeGlow.radius * (1 + FOG_EYES.swell * out + EYES_MIND.swell * mind + 0.5 * flare) + spread;
    if (gain > 0.01) lights.put(px, py, pz, wide * 0.1, rgb, gain * (core ? 1.6 : 0.6), wide, gain);
  };
  /** A lit eye of a model, as its tale has it: it burns, or it throws the lantern back. */
  const lit = (px: number, py: number, pz: number, rgb: ArrayLike<number>, look: Look, eye: THREE.Vector3, out: number, { def, open, scale, ahead }: EyeNow): void => {
    const [dx, dy, dz] = [eye.x - px, eye.y - py, eye.z - pz];
    const d = Math.hypot(dx, dy, dz) || 1;
    const level = Math.hypot(dx, dz) || 1;
    const faces = smooth((ahead.x * dx + ahead.z * dz) / level, -0.3, 0.2); // (the head itself hides one that looks away, by its depth; this lets it go out as it turns and not at a line)
    const whole = there(look) * open * faces * (def.power ?? 1);
    if (whole <= 0.004) return;
    const mind = worldUniforms.uMind.value;
    const swell = 1 + EYES_MIND.swell * 0.5 * mind;
    const [near0, near1] = LIGHT.eyes;
    const sees = Math.max(1 - smooth(d, near0, near1), out * (1 - smooth(d, near1, near1 + FOG_EYES.reach)));
    let power: number;
    if (def.kind === 'burn') {
      const [from, far] = [EYE_LIGHT.reach[0], def.reach ?? EYE_LIGHT.reach[1]];
      const reached = Math.max(1 - smooth(d, far * from, far), out * (1 - smooth(d, far, far * 1.4)));
      power = EYE_LIGHT.burn * (0.72 + 0.28 * out) * reached;
    } else {
      const { uLanternPos, uLanternColor } = worldUniforms;
      const [lx, ly, lz] = [uLanternPos.value.x - px, uLanternPos.value.y - py, uLanternPos.value.z - pz];
      const away = Math.hypot(lx, ly, lz) || 1;
      const flame = Math.min(1.4, Math.max(uLanternColor.value.x, uLanternColor.value.y, uLanternColor.value.z) / (LANTERN.intensity * Math.max(...LANTERN.color)));
      const turned = (ahead.x * lx + ahead.z * lz) / (Math.hypot(lx, lz) || 1);
      const aside = Math.acos(Math.min(1, Math.max(-1, (lx * dx + ly * dy + lz * dz) / (away * d))));
      power = EYE_LIGHT.shine * flame * thrownBack(away, turned, aside) + EYE_LIGHT.burn * 0.3 * (def.own ?? 0) * sees;
    }
    power *= whole * (1 + EYES_MIND.gain * mind);
    const gain = Math.min(1, power) * LIGHT.eyeGlow.gain * 0.5;
    const proud = Math.min(0.5, ((def.proud ?? 0) * scale) / d);
    if (power > 0.01) lights.put(px + dx * proud, py + dy * proud, pz + dz * proud, def.size * scale * swell, rgb, power, LIGHT.eyeGlow.radius * 0.6 + def.size * scale * 3, gain, open * (def.slit ?? 1));
  };
  return {
    mesh: glows.mesh,
    lights: lights.mesh,
    begin() {
      glows.begin();
      lights.begin();
    },
    end() {
      glows.end();
      lights.end();
    },
    halo: (x, y, z, radius, rgb, gain) => void glows.put(x, y, z, radius, rgb, gain),
    spot: (x, y, z, spread, rgb, look, eye, out, reach, now) => (now ? lit(x, y, z, rgb, look, eye, out, now) : glow(x, y, z, spread, rgb, look, eye, out, 0, reach, false)),
    eyes(cell, x, y, z, size, flip, look, eye, out = 0) {
      const k = cell * 4;
      if (!atlas.eyes[k + 3]) return;
      const [ex, ey] = [atlas.eyes[k] / CELL, atlas.eyes[k + 1] / CELL];
      const along = (flip ? 0.5 - ex : ex - 0.5) * size;
      glow(x + flat.x * along, y + (1 - ey) * size, z + flat.z * along, (atlas.eyes[k + 2] / CELL) * size, atlas.eyeColors.subarray(cell * 3, cell * 3 + 3), look, eye, out);
    },
    reviewedEyes(key, size, x, y, z, look, eye, out, flare) {
      const found = REVIEWED_EYES[key];
      if (!found) return;
      const [ex, ey, spread, r, gr, b] = found;
      rgbOf.set([r, gr, b]);
      const along = (ex - 0.5) * size.width;
      glow(x + flat.x * along, y - size.groundOffset - look.sink * size.height * 0.3 + (1 - ey) * size.height, z + flat.z * along, spread * size.width, rgbOf, look, eye, out, flare);
    },
    mistLook(id, time) {
      const br = g.ecs.c.brain.get(id);
      const foggy = Math.min(1, Math.max(0, (MIST.thickness + MIST.bank - FOG_EYES.from) / FOG_EYES.span));
      const sees = foggy > 0 && !!br && br.state !== 'hidden' && br.state !== 'return' && br.state !== 'follow' && sight(g, id, g.player.id, br.def.params) >= FOG_EYES.sees;
      const was = looking.get(id) ?? 0;
      const amt = was + ((sees ? foggy : 0) - was) * Math.min(1, (sees ? FOG_EYES.rise : FOG_EYES.fall) / 60);
      looking.set(id, amt);
      return amt * (Math.sin(time * 0.9 + id * 7.3) > 0.985 ? 0.15 : 1);
    },
    forget(live) {
      for (const id of looking.keys()) if (!live.has(id)) looking.delete(id);
    },
  };
}

/**
 * The phenomena of the points of interest (round 61; data/pois.ts `fx`): what is wrong about a place, drawn where it stands in one of
 * the anomaly hues (nothing else is saturated; bone is the one pale form) and seen from POI.see metres, fading as it is left. A column
 * is a shaft of light with threads wound about it; a ring a wheel of dashes and thin rays turning on the ground under a low veil; motes a
 * drift of sparks rising and falling about it; a sheet two curtains of rays hung round it like an aurora: each follows the rise and fall of the
 * land it is on, and lights it (the shaders: poiFxShaders.ts). It stands where its scene says (world/sceneKit.ts `fx`), else at its secret's
 * middle. They sit over the ground and the mist, as the beacons do. Render only.
 */

import * as THREE from 'three';
import { POI } from '../data/tuning';
import type { PoiFx as Fx } from '../data/pois';
import type { Game } from '../systems/components';
import { poiSitesOf, type PoiSite } from '../world/poiSites';
import { ground } from '../world/terrain';
import { ADDED } from './blend';
import { ANOMALY, BASE, type Rgb } from './palette';
import { CURTAIN_VERT, FORMS, MOTE_FRAG, MOTE_VERT, PHENOMENON_VERT } from './poiFxShaders';
import { drawnSoftly } from './softParticles';

const HUES: Record<Fx['hue'], Rgb> = { magenta: ANOMALY.magenta, purple: ANOMALY.purple, green: ANOMALY.green, bone: BASE.bone };
const COLUMN = { wide: 8, high: 46, fore: 1.1, pool: 4.6 }; // metres: its card, how much nearer the eye than its middle it is drawn, and how far it lights what it stands on
const VEIL = 1.7; // metres a ring's veil stands
const CURTAIN = [{ out: 1, high: 24, shift: 0 }, { out: 1.2, high: 31, shift: 4.7 }] as const; // its two sheets, by the reach of it
const MOTES = { n: 200, high: 14, size: 0.5 };

/** How much of a phenomenon shows at `distance` metres: full within a third of POI.see, none beyond it. */
export const poiFxAlpha = (distance: number): number => Math.min(1, Math.max(0, (POI.see - distance) / (POI.see * 0.65)));

interface Shown {
  group: THREE.Group;
  alpha: { value: number };
  site: PoiSite;
  billboard: boolean;
}

export interface PoiFx {
  update(camera: THREE.Camera, time: number, hidden: boolean): void;
}

/**
 * A ring of radius `R` laid on the ground, `over(x, z)` the ground's height about its middle (2026-12-23: it was a level sheet, half of it in the hillside and half hung over
 * the slope): the band its lines and rays are in, in steps of a metre or less, `RING_LIFT` over the land.
 */
const RING_LIFT = 0.15;
function ringOn(R: number, over: (x: number, z: number) => number): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(R * 0.58, R * 0.94, Math.ceil(R * 6.3), Math.ceil(R * 0.4)).rotateX(-Math.PI / 2);
  const [at, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)];
    at.setY(i, over(x, z) + RING_LIFT);
    uv.setXY(i, (x / R + 1) / 2, (1 - z / R) / 2);
  }
  return geo;
}

/** A disc of radius `R` laid on the ground as the ring is, for the light it sheds there. */
function discOn(R: number, over: (x: number, z: number) => number): THREE.BufferGeometry {
  const geo = new THREE.RingGeometry(0.02, R, Math.max(16, Math.ceil(R * 5)), Math.max(3, Math.ceil(R))).rotateX(-Math.PI / 2);
  const [at, uv] = [geo.getAttribute('position'), geo.getAttribute('uv')];
  for (let i = 0; i < at.count; i++) {
    const [x, z] = [at.getX(i), at.getZ(i)];
    at.setY(i, over(x, z) + RING_LIFT * 0.6);
    uv.setXY(i, (x / R + 1) / 2, (1 - z / R) / 2);
  }
  return geo;
}

/** A wall `high` metres tall standing on the ground at radius `R`. */
function wallOn(R: number, high: number, round: number, up: number, over: (x: number, z: number) => number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(R, R, high, round, up, true).translate(0, high / 2, 0);
  const at = geo.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) + over(at.getX(i), at.getZ(i)));
  return geo;
}

/** The sparks of a drift: `n` of them spread over `R` metres of the ground. */
function sparksOn(R: number, n: number, over: (x: number, z: number) => number): THREE.BufferGeometry {
  const pos = new Float32Array(n * 3);
  const seed = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const [a, d] = [(k * 2.399963) % 6.2832, Math.sqrt((k + 0.5) / n) * R];
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], seed[k]] = [x, over(x, z), z, ((k * 0.618034) % 1)];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  return geo;
}

/** A phenomenon about the origin, `R` its reach, `over(x, z)` the height of the ground about it, its foot `up` metres over that; `billboard`: it is to be kept turned to the eye. */
export function phenomenon(fx: Fx, R: number, alpha: { value: number }, uTime: { value: number }, over: (x: number, z: number) => number, up = 0): { group: THREE.Group; billboard: boolean } {
  const group = new THREE.Group();
  const uniforms = { uColor: { value: new THREE.Vector3(...HUES[fx.hue]) }, uAlpha: alpha, uTime };
  const drawn = { transparent: true, depthWrite: false, ...ADDED } as const;
  const lay = (geo: THREE.BufferGeometry, form: keyof typeof FORMS, own: { fore?: number; shift?: number } = {}): void => {
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uFore: { value: own.fore ?? 0 }, uShift: { value: own.shift ?? 0 }, uSoftDepth: { value: null }, uSoft: { value: 0 } },
      vertexShader: form === 'curtain' ? CURTAIN_VERT : PHENOMENON_VERT, fragmentShader: FORMS[form], side: THREE.DoubleSide, ...drawn,
    }));
    group.add(form === 'ring' || form === 'pool' ? mesh : drawnSoftly(mesh)); // (what lies on the ground has it right behind it)
  };
  const motes = (r: number, n: number, high: number, size: number): void => {
    group.add(new THREE.Points(sparksOn(r, n, (x, z) => over(x, z) + up), new THREE.ShaderMaterial({ uniforms: { ...uniforms, uHeight: { value: high }, uSize: { value: size } }, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, ...drawn })));
  };
  if (fx.form === 'column') {
    lay(new THREE.PlaneGeometry(COLUMN.wide, COLUMN.high).translate(0, COLUMN.high / 2 + up, 0), 'column', { fore: COLUMN.fore });
    if (up < 0.6) lay(discOn(COLUMN.pool, over), 'pool');
    motes(2.2, 40, 20, MOTES.size * 0.7);
  } else if (fx.form === 'ring') {
    lay(ringOn(R, over), 'ring');
    lay(wallOn(R * 0.9, VEIL, Math.ceil(R * 9), 2, over), 'veil');
  } else if (fx.form === 'sheet') {
    for (const c of CURTAIN) lay(wallOn(R * c.out, c.high, 96, 8, over), 'curtain', { shift: c.shift });
    lay(discOn(R * 0.95, over), 'pool');
  } else {
    motes(R, MOTES.n, MOTES.high, MOTES.size);
    lay(discOn(R * 0.8, over), 'pool');
  }
  for (const c of group.children) c.frustumCulled = false;
  return { group, billboard: fx.form === 'column' };
}

function build(site: PoiSite, fx: Fx, uTime: { value: number }): Shown {
  const alpha = { value: 0 };
  const at = site.fx ?? site;
  const y = ground(at.x, at.z, 'y' in at ? at.y : undefined);
  const R = site.fx?.r ?? Math.max(5, Math.min(site.r * 0.7, 16));
  const { group, billboard } = phenomenon(fx, R, alpha, uTime, (x, z) => ground(at.x + x, at.z + z) - y, Math.max(0, (site.fx?.y ?? y) - y));
  group.position.set(at.x, y, at.z);
  group.visible = false;
  return { group, alpha, site, billboard };
}

export function createPoiFx(scene: THREE.Scene, g: Game): PoiFx {
  const uTime = { value: 0 };
  const made = new Map<string, Shown>(); // by place, made the first time its region is stood in
  const seen = new Set<string>();
  let last = -1;
  return {
    update(camera, time, hidden) {
      const dt = last < 0 ? 1 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      uTime.value = time;
      const region = g.overworld?.region;
      if (region && !seen.has(region)) {
        seen.add(region);
        for (const s of poiSitesOf(region)) {
          if (!s.def.fx) continue;
          const shown = build(s, s.def.fx, uTime);
          scene.add(shown.group);
          made.set(s.def.id, shown);
        }
      }
      for (const m of made.values()) {
        const at = m.group.position;
        const d = Math.hypot(at.x - camera.position.x, at.z - camera.position.z);
        const want = hidden || !g.overworld || g.overworld.region !== m.site.def.region ? 0 : poiFxAlpha(d);
        m.alpha.value += (want - m.alpha.value) * Math.min(1, dt / 1.5);
        m.group.visible = m.alpha.value > 0.01;
        if (m.group.visible && m.billboard) m.group.children[0]!.rotation.y = Math.atan2(camera.position.x - at.x, camera.position.z - at.z); // (its card alone: what it lights lies as the land does)
      }
    },
  };
}

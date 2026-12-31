/**
 * A stance broken, and the opening to a riposte (docs/FX_FIDELITY.md, "The other moments"; render only; data/stanceTuning.ts): one sign for
 * each, the same for every creature. As a guard or a poise breaks, slivers fly from where it was struck, and a horror's own matter with
 * them. While a foe stands open (its move is `parried`: a parry has thrown it back, or a bullet has broken its wind-up) slivers hang round
 * the spot to strike and drop one by one, by the opening's own clock: a blow while any hangs is the riposte, and it strikes away what is
 * left. A blow met by a guard, or turned aside, throws a few off the edge.
 */

import * as THREE from 'three';
import type { V3 } from '../core/geom';
import type { Entity } from '../core/ecs';
import { STANCE } from '../data/stanceTuning';
import { moveDef } from '../systems/actions';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';
import { isPilot } from '../systems/seats';
import { attackLook } from './attackLook';
import { flashLight } from './flashLights';
import { horrorOf } from './fromBody';
import { chipBody, type FxChips } from './fxChips';
import { groundTone, rand, stuffOf, surfaceAt, waterTone, type MatterForms } from './matterForms';
import type { BodyPoints } from './models/bodyPoints';
import { MATTER_FRAG_GLSL, MATTER_VERT_GLSL } from './shaders/fxMatter';
import { woundPoint } from './wound';
import { worldUniforms } from './worldMaterial';

export interface StanceFx {
  update(alpha: number, time: number): void;
}

const tau = Math.PI * 2;
const MOST = 8; // openings drawn at once
const { broken: B, open: O, met: M } = STANCE;

/** How many of the pieces still hang `k` (0..1) through an opening. */
export const hanging = (k: number): number => Math.max(0, Math.min(O.pieces, Math.ceil(O.pieces * (1 - k / O.spare))));

/** Where on a body `height` metres tall, `radius` broad, at `p`, one at `from` is to strike it: at its breast, or where a blade reaches. */
export function spotOn(p: V3, height: number, radius: number, from: V3): V3 {
  const [dx, dz] = [from.x - p.x, from.z - p.z];
  const d = Math.hypot(dx, dz) || 1;
  const out = Math.min(radius + O.off, d * 0.7); // (never past who would strike it)
  return { x: p.x + (dx / d) * out, y: p.y + Math.min(height * O.at, O.highest), z: p.z + (dz / d) * out };
}

const VERT = /* glsl */ `
${MATTER_VERT_GLSL}
varying vec3 vLight;
varying vec3 vWorld;
varying float vFog;
void main() {
  vec3 wp = (instanceMatrix * vec4(position, 1.0)).xyz;
  vWorld = wp;
  vLight = matterLight(wp);
  vec4 vp = viewMatrix * vec4(displace(wp), 1.0);
  vFog = matterFog(vp);
  gl_Position = snap(projectionMatrix * vp);
}
`;

const FRAG = /* glsl */ `
${MATTER_FRAG_GLSL}
uniform vec3 uBody;
uniform float uGlow;
varying vec3 vLight;
varying vec3 vWorld;
varying float vFog;
void main() {
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  if (dot(n, cameraPosition - vWorld) < 0.0) n = -n;
  float lit = 0.62 + 0.38 * dot(n, normalize(vec3(0.4, 0.8, 0.5)));
  gl_FragColor = vec4(mix(uBody * (vLight * 0.3 + uGlow) * lit, uFogColor, vFog * uFogAmount), 1.0);
}
`;

export function createStanceFx(scene: THREE.Scene, g: Game, points: BodyPoints, chips: FxChips, forms: MatterForms): StanceFx {
  const c = g.ecs.c;
  const mesh = new THREE.InstancedMesh(chipBody('sliver'), new THREE.ShaderMaterial({ uniforms: { ...worldUniforms, uBody: { value: new THREE.Vector3(...STANCE.body) }, uGlow: { value: STANCE.glow } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), MOST * O.pieces);
  mesh.name = 'fx:stance';
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  /** An opening: since when, how many pieces still hang, where, whether they are struck away, and the bone of a tall body they hang by ('': its front). */
  interface Opening { from: number; hung: number; places: V3[]; round: number; away: boolean; by?: string }
  const openings = new Map<Entity, Opening>();
  const [m, q, up, right, way, at, size] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let clock = 0;

  const fling = (from: V3, go: V3, long: number, life: number, falls: number, drag: number): void =>
    chips.throw({ shape: 'sliver', at: from, go, size: long, life, falls, drag, floor: surfaceAt(g, from.x, from.z, from.y).y, body: STANCE.body, glow: STANCE.glow });
  /** `n` slivers off `from`, back along (dx, dz) and all about. */
  const flies = (from: V3, dx: number, dz: number, n: number, long: number, [slow, fast]: readonly [number, number], life: number, falls: number, drag: number): void => {
    for (let i = 0; i < n; i++) {
      const [a, tilt, v] = [(i / n) * tau + rand(-0.3, 0.3), rand(-0.2, 0.5), rand(slow, fast)];
      const [side, high] = [Math.sin(a) * v, Math.cos(a) * v * 0.8 + 1]; // out all round the way of the blow, and a little back along it
      fling(from, { x: -dz * side - dx * v * tilt, y: high, z: dx * side - dz * v * tilt }, long * rand(0.6, 1.2), life * rand(0.8, 1.2), falls, drag);
    }
  };

  g.events.on('Hit', (e) => {
    if (e.lingering) return;
    const met = e.outcome === 'blocked' ? M.blocked : e.outcome === 'parried' ? M.parried : 0;
    const breaks = e.outcome === 'guardBreak' || (e.outcome === 'stagger' && !isPilot(g, e.target));
    if (e.outcome === 'riposte' || e.outcome === 'kill') {
      const opening = openings.get(e.target);
      if (opening) opening.away = true;
    }
    const wound = met || breaks ? woundPoint(g, e.target, e.attacker, 0.25) : undefined;
    const p = c.transform.get(e.target)?.pos;
    if (!wound || !p) return;
    if (met) return flies(wound.at, wound.dx, wound.dz, met, M.size, [M.speed * 0.5, M.speed], M.life, 6, 2);
    const height = c.body.get(e.target)?.height ?? 1.8;
    const horror = !!horrorOf(g, e.target);
    const long = Math.min(B.most, B.size[0] + B.size[1] * height);
    flies(wound.at, wound.dx, wound.dz, B.pieces[horror ? 1 : 0], long, B.speed, B.life, B.falls, B.drag);
    const look = attackLook(g, e.target);
    const { y, wet } = surfaceAt(g, p.x, p.z, p.y);
    forms.stand(wet ? waterTone(look) : groundTone(g, p.x, y, p.z).tone, { at: { x: p.x, y: y + 0.02, z: p.z }, from: B.dust.to * height * 0.4, to: B.dust.to * height, up: B.dust.up * height, life: B.dust.life, lean: 1.2 });
    if (horror) forms.splash(wound.at, { x: wound.dx, y: 0, z: wound.dz }, Math.min(1.6, 0.25 + height * 0.05), stuffOf(creatureOf(g, e.target)?.id, look), 'body', B.loud, clock);
  });

  /** The spot to strike on a tall body whose breast is over a blade's reach: `front`, if there is anything of it there, or else what of it is nearest to who would strike it. */
  function lowOn(id: Entity, o: Opening, front: V3, floor: number, radius: number, me: V3): V3 {
    const near = (to: V3): string | undefined => points.nearest(id, to, floor + 0.4, floor + O.low);
    const at = (name: string | undefined): V3 | undefined => (name ? points.point(id, name) : undefined);
    const gap = (p: V3 | undefined): number => (p ? Math.hypot(p.x - front.x, p.z - front.z) : Infinity);
    if (o.by === undefined) o.by = gap(at(near(front))) < radius + O.off * 2 ? '' : near({ x: me.x, y: front.y, z: me.z });
    let p = at(o.by);
    if (p && p.y > floor + O.low * 1.4) p = at((o.by = near({ x: me.x, y: front.y, z: me.z }))); // (it has lifted that foot: another)
    if (!p) return front;
    const d = Math.hypot(me.x - p.x, me.z - p.z) || 1;
    const out = Math.min(O.off * 4, d * 0.5);
    return { x: p.x + ((me.x - p.x) / d) * out, y: Math.max(floor + O.highest * 0.7, p.y), z: p.z + ((me.z - p.z) / d) * out };
  }

  /** Where the pieces round foe `id`'s spot are, `since` seconds after it was opened, and the way each points: in to the spot. */
  function lay(id: Entity, o: Opening, alpha: number, since: number): V3 | undefined {
    const [tr, body, me] = [c.transform.get(id), c.body.get(id), c.transform.get(g.player.id)?.pos];
    if (!tr || !body || !me) return undefined;
    const p = { x: tr.prev.x + (tr.pos.x - tr.prev.x) * alpha, y: tr.prev.y + (tr.pos.y - tr.prev.y) * alpha, z: tr.prev.z + (tr.pos.z - tr.prev.z) * alpha };
    const d = Math.hypot(me.x - p.x, me.z - p.z) || 1;
    const front = spotOn(p, body.height, body.radius, me);
    const spot = body.height >= O.tall ? lowOn(id, o, front, p.y, body.radius, me) : front;
    right.set((me.z - p.z) / d, 0, -(me.x - p.x) / d);
    const come = Math.min(1, since / O.comes);
    const whole = Math.max(Math.min(O.widest, O.round[0] + O.round[1] * body.height), O.far * Math.hypot(me.x - spot.x, me.z - spot.z));
    o.round = whole * (1 - (1 - come) ** 2);
    o.places = Array.from({ length: O.pieces }, (_, i) => {
      const a = (i / O.pieces) * tau + since * O.turns;
      return { x: spot.x + right.x * Math.sin(a) * o.round, y: spot.y + Math.cos(a) * o.round, z: spot.z + right.z * Math.sin(a) * o.round };
    });
    return spot;
  }

  /** The pieces from `least` on leave their places: struck away, or let drop. */
  function lets(o: Opening, least: number, spot: V3 | undefined): void {
    for (let i = least; i < o.hung; i++) {
      const p = o.places[i];
      if (!p) continue;
      const [x, y, z] = spot && o.away ? [p.x - spot.x, p.y - spot.y, p.z - spot.z].map((v) => v * 16) : [0, 0, 0];
      fling(p, { x, y: y + (o.away ? 1.5 : 0), z }, O.size * o.round, o.away ? 0.6 : 0.9, O.falls, o.away ? 0.8 : 0);
    }
    o.hung = least;
  }

  return {
    update(alpha, time) {
      clock = time;
      for (const [id, a] of c.actor) {
        if (a.move === 'parried' && !openings.has(id) && openings.size < MOST && !isPilot(g, id) && !c.dead.has(id)) openings.set(id, { from: time, hung: O.pieces, places: [], round: 0, away: false });
      }
      let n = 0;
      for (const [id, o] of openings) {
        const a = c.actor.get(id);
        const frames = a && moveDef(a)?.frames;
        const spot = lay(id, o, alpha, time - o.from);
        if (a?.move !== 'parried' || !frames || !spot || c.dead.has(id)) {
          lets(o, 0, spot);
          openings.delete(id);
          continue;
        }
        lets(o, Math.min(o.hung, hanging((a.frame + alpha) / frames)), spot);
        for (let i = 0; i < o.hung; i++) {
          const p = o.places[i];
          way.set(spot.x - p.x, spot.y - p.y, spot.z - p.z).normalize();
          q.setFromUnitVectors(up, way.lengthSq() > 0 ? way : up);
          mesh.setMatrixAt(n++, m.compose(at.set(p.x, p.y, p.z), q, size.setScalar(O.size * o.round)));
        }
        if (o.hung) flashLight(spot, STANCE.body, (O.light * o.hung) / O.pieces, 1.2 + o.round * 2, 0.08, id);
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

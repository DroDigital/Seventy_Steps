/**
 * Whoever walks into a gate is seen through its window from the first of them that is in it (2026-12-29; docs/PORTALS.md). The window is a pane, and hides what lies behind it: so it hid what had gone
 * through, and the investigator lost their face to it, then the whole of the body, until a boot went in by itself (a white light burnt there till then, and nobody saw it). They are cut by the pane now. What is this side of
 * it stands in the world as ever. What is past it is pictured by itself, as the same eye sees it, before the world is drawn, and the window lays that into the land beyond, under its skin and before its mist
 * (shaders/portal.ts): so they are seen to walk on into that land, whole, and a rig goes in bit by bit. Their lantern lights it: through the opening as they come near, and all about them once they are in.
 * Read-only on the simulation.
 */

import * as THREE from 'three';
import { STEP_THROUGH } from '../data/portalTuning';
import { gatePlace } from '../systems/checkpoints';
import type { Game } from '../systems/components';
import { aboutGate, GATE_WALK } from '../systems/gateWalk';
import { worldLayout, type GatePlace } from '../world/placements';
import { yawOfDir } from '../world/worldMap';

/** What a gate's window is told of them (shaders/portal.ts has these names): its own, and the picture and the ways to it that all of them read. */
export interface Through {
  readonly uThem: { value: number };
  readonly uWick: { value: THREE.Vector4 };
  readonly uSoles: { value: THREE.Vector4 };
  readonly tThem: { value: THREE.Texture | null };
  readonly tThemDepth: { value: THREE.Texture | null };
  readonly uThemTo: { value: THREE.Matrix4 };
  readonly uThemFrom: { value: THREE.Matrix4 };
}

export interface StepThrough {
  /** What the window of gate `id` is told. */
  through(id: string): Through;
  /** Where they are about a gate by now, once they are posed, and before the windows are told anything else: `eye` the camera, `flame` their lantern's (null: it is out), `gain` how much of its light it gives. */
  update(eye: THREE.Vector3, flame: THREE.Vector3 | null, gain: number): void;
  /** Pictures what of them is past the pane, as `camera` sees it, in a picture of `w` x `h`: before the world is drawn. */
  draw(renderer: THREE.WebGLRenderer, camera: THREE.Camera, w: number, h: number): void;
  /** Has `look` see them whole, wherever they are about a pane (walkSheet.ts): what is drawn of them, but for what cannot be cut. */
  whole(look: (roots: readonly THREE.Object3D[]) => void): void;
}

/** The side of a gate they come from: 1 before its face, -1 behind it. */
export type Side = 1 | -1;

/** The gate that stands before `at` (or that they walk into: `pass`), and the side of it they are on: null where none is within the lantern's reach. `cut`: they are in its opening, and so near that something of them (it reaches so many metres before them) may be past its pane. */
export function gateBefore(at: { x: number; z: number }, pass: { gate: string; from: { x: number; z: number } } | null, reach: number): { gate: GatePlace; side: Side; cut: boolean } | null {
  if (pass) {
    const gate = gatePlace(pass.gate);
    return gate ? { gate, side: aboutGate(gate, pass.from).ahead < 0 ? -1 : 1, cut: true } : null;
  }
  let best: { gate: GatePlace; side: Side; cut: boolean } | null = null;
  let near: number = STEP_THROUGH.light;
  for (const gate of worldLayout().gates) {
    const d = Math.hypot(gate.x - at.x, gate.z - at.z);
    if (d >= near) continue;
    const { ahead, across } = aboutGate(gate, at);
    [near, best] = [d, { gate, side: ahead < 0 ? -1 : 1, cut: Math.abs(across) <= GATE_WALK.opening && Math.abs(ahead) <= reach }];
  }
  return best;
}

/** The pane of a gate that is come to from `side`: which way lies the land beyond it, and how far off it is that way. */
export function paneOf(gate: Pick<GatePlace, 'x' | 'z' | 'face'>, side: Side): readonly [x: number, z: number, w: number] {
  const yaw = yawOfDir(gate.face);
  const [x, z] = [-side * Math.sin(yaw), -side * Math.cos(yaw)];
  return [x, z, x * gate.x + z * gate.z];
}

/** Where a place this side of a gate is in the room beyond it: metres across from the middle of the threshold, up, and out from the pane (below 0: it is on this side still). */
export function beyondPane(gate: Pick<GatePlace, 'x' | 'y' | 'z' | 'face'>, side: Side, p: { x: number; y: number; z: number }): readonly [across: number, up: number, out: number] {
  const { ahead, across } = aboutGate(gate, p);
  return [-side * across, p.y - gate.y, -side * ahead];
}

const NEVER = new THREE.Vector4(0, 0, 0, 1);
const gone = { value: NEVER.clone() }; // the plane that the investigator's own materials, and those of what carries them, are cut by (worldMaterial.ts `uGone`)

/** Whether a place on them is past the pane they walk through: a light there is no light of this land's. */
export const goneThrough = (p: { x: number; y: number; z: number }): boolean => gone.value.x * p.x + gone.value.y * p.y + gone.value.z * p.z > gone.value.w;

/** `who`: what of them is drawn (the investigator; what carries them, and who rides along), as it stands this frame; `rides`: whether something does. */
export function createStepThrough(g: Game, who: () => readonly THREE.Object3D[], rides: () => boolean): StepThrough {
  const shared = { tThem: { value: null as THREE.Texture | null }, tThemDepth: { value: null as THREE.Texture | null }, uThemTo: { value: new THREE.Matrix4() }, uThemFrom: { value: new THREE.Matrix4() } };
  const windows = new Map<string, Through>();
  const room = new THREE.Matrix4();
  const was = new THREE.Color();
  let picture: THREE.WebGLRenderTarget | null = null;
  let idle = 0; // frames that nobody has been in a gate
  let now: { gate: GatePlace; side: Side } | null = null; // the one they are in

  const through = (id: string): Through => {
    let t = windows.get(id);
    if (!t) windows.set(id, (t = { uThem: { value: 0 }, uWick: { value: new THREE.Vector4() }, uSoles: { value: new THREE.Vector4() }, ...shared }));
    return t;
  };

  /** Has all of theirs cut by the plane; gives back what cannot be (a beam of light, a halo). */
  function dress(roots: readonly THREE.Object3D[]): THREE.Object3D[] {
    const bare: THREE.Object3D[] = [];
    for (const root of roots) {
      root.traverse((o) => {
        if (!(o as Partial<THREE.Mesh>).isMesh) return;
        for (const m of [(o as THREE.Mesh).material].flat() as Partial<THREE.ShaderMaterial>[]) {
          if (!m.uniforms?.uGone) bare.push(o);
          else if (m.uniforms.uGone !== gone) m.uniforms.uGone = gone;
        }
      });
    }
    return bare;
  }

  return {
    through,
    update(eye, flame, gain) {
      for (const t of windows.values()) [t.uThem.value, t.uWick.value.w, t.uSoles.value.w] = [0, 0, 0];
      gone.value.copy(NEVER);
      now = null;
      const at = g.ecs.c.transform.get(g.player.id)?.pos;
      const by = at && g.overworld ? gateBefore(at, g.player.gatePass ?? null, STEP_THROUGH.reach[rides() ? 'rides' : 'walks']) : null;
      if (!at || !by) return;
      const { gate, side } = by;
      if (by.cut) {
        const [x, z, w] = paneOf(gate, side);
        gone.value.set(x, 0, z, w);
      }
      if (Math.sign(aboutGate(gate, eye).ahead || side) !== side) return; // (seen from behind it: they come up at the back of a window that looks another way, and are gone where they meet it)
      const t = through(gate.id);
      if (flame) t.uWick.value.set(...beyondPane(gate, side, flame), Math.min(1, gain));
      const root = who()[0];
      t.uSoles.value.set(...beyondPane(gate, side, root?.position ?? at), rides() ? STEP_THROUGH.dark.rides : STEP_THROUGH.dark.walks);
      if (by.cut) now = { gate, side };
    },
    draw(renderer, camera, w, h) {
      const roots = now ? who().filter((o) => o.visible) : [];
      if (!now || !roots.length) {
        if (picture && ++idle > STEP_THROUGH.keeps) {
          picture.dispose();
          picture.depthTexture!.dispose();
          picture = shared.tThem.value = shared.tThemDepth.value = null;
        }
        return;
      }
      idle = 0;
      picture ??= new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h) });
      picture.setSize(w, h);
      [shared.tThem.value, shared.tThemDepth.value] = [picture.texture, picture.depthTexture];
      const { gate } = now;
      room.makeRotationY(yawOfDir(gate.face)).setPosition(gate.x, gate.y, gate.z);
      shared.uThemTo.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(room);
      shared.uThemFrom.value.copy(shared.uThemTo.value).invert();

      const bare = dress(roots).filter((o) => o.visible);
      for (const o of bare) o.visible = false;
      const [target, alpha, auto] = [renderer.getRenderTarget(), renderer.getClearAlpha(), renderer.autoClear];
      renderer.getClearColor(was);
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(picture);
      renderer.clear();
      renderer.autoClear = false;
      gone.value.negate(); // what is past the pane, and that alone
      for (const root of roots) renderer.render(root, camera);
      gone.value.negate();
      renderer.autoClear = auto;
      renderer.setClearColor(was, alpha);
      renderer.setRenderTarget(target);
      for (const o of bare) o.visible = true;
      through(gate.id).uThem.value = 1;
    },
    whole(look) {
      const roots = who().filter((o) => o.visible);
      const bare = dress(roots).filter((o) => o.visible);
      const cut = gone.value.clone();
      for (const o of bare) o.visible = false;
      gone.value.copy(NEVER);
      look(roots);
      gone.value.copy(cut);
      for (const o of bare) o.visible = true;
    },
  };
}

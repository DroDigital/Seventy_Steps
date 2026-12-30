/** WebGL fixture for portalWebGL.test.ts: a gate's veil as render/portalViews.ts makes it, and the skies of the Outer Dark's two that are lines and glass (render/shaders/skyCosmos.ts). */
import * as THREE from 'three';
import { ANOMALY } from '../src/render/palette';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { outlineField, outlineTexture } from '../src/render/portalOutline';
import { PORTAL_FRAG, PORTAL_VERT } from '../src/render/shaders/portal';
import { createSky } from '../src/render/sky';
import { worldUniforms } from '../src/render/worldMaterial';

const [W, H] = [160, 120];
export type Rgb = [number, number, number];
export interface Shot { at: Rgb[]; bad: number; mean: number; rough: number }

/** `rim`: the last three pixels of the window before its stone, on the right, over thirty rows about its middle. */
export interface Veil { middle: Rgb; rim: Rgb; outside: Rgb; bad: number }

export function renderPortal(): { veil: Record<'asleep' | 'awake' | 'seen' | 'flare', Veil>; sky: Record<'bare' | 'lattice' | 'staff', Shot> } {
  THREE.ColorManagement.enabled = false;
  [worldUniforms.uFogNear.value, worldUniforms.uFogFar.value] = [40, 120];
  const renderer = new THREE.WebGLRenderer();
  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const raw = new Uint16Array(4 * W * H);
  const read = (scene: THREE.Scene, camera: THREE.Camera): { px: (x: number, y: number) => Rgb; bad: number } => {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, W, H, raw);
    const v = Float32Array.from(raw, (h) => THREE.DataUtils.fromHalfFloat(h));
    const px = (x: number, y: number): Rgb => { const i = 4 * (y * W + x); return [v[i]!, v[i + 1]!, v[i + 2]!]; };
    return { px, bad: v.reduce((n, x) => n + (Number.isFinite(x) && x >= 0 ? 0 : 1), 0) };
  };

  const f = outlineField(GATE_OPENING.miskatonic);
  const land = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 0, 230, 0, 255, 0, 230, 0, 255]), 1, 3); // far off everywhere, and green
  land.needsUpdate = true;
  const veil = (wake: number, flare: number, seen: number): Veil => {
    const v = (x: number, y = x, z = x) => ({ value: new THREE.Vector3(x, y, z) });
    const nobody = { uThem: { value: 0 }, uWick: { value: new THREE.Vector4() }, uSoles: { value: new THREE.Vector4() }, tThem: { value: null }, tThemDepth: { value: null }, uThemTo: { value: new THREE.Matrix4() }, uThemFrom: { value: new THREE.Matrix4() } }; // (render/stepThrough.ts)
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        ...worldUniforms, ...nobody, uTime: { value: 3 }, uTurn: { value: 0 }, uTouch: { value: 0 }, uWake: { value: wake }, uFlare: { value: flare }, uBurst: { value: 0 }, uSeen: { value: seen }, uSky: v(0.1, 0.12, 0.5), uLamp: v(0.8, 0.7, 0.5), uMist: v(0.2, 0.2, 0.4),
        uEdge: v(...ANOMALY.purple), uBody: v(0), uOutline: { value: new THREE.Vector4(f.x0, f.y0, 1 / f.w, 1 / f.h) }, tOutline: { value: outlineTexture(f) }, tView: { value: land },
      },
      vertexShader: PORTAL_VERT, fragmentShader: PORTAL_FRAG, side: THREE.DoubleSide,
    });
    const scene = new THREE.Scene().add(new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h).translate(f.x0 + f.w / 2, f.y0 + f.h / 2, 0), mat));
    const camera = new THREE.PerspectiveCamera(50, W / H, 0.05, 60);
    camera.position.set(0, 2.2, 6);
    camera.updateMatrixWorld();
    const { px, bad } = read(scene, camera);
    const at = new THREE.Vector3(1.55, 4.6, 0).project(camera); // within the pane, in the spandrel of the arch
    const rim: Rgb = [0, 0, 0];
    for (let y = H / 2 - 15; y < H / 2 + 15; y++) {
      let x = W - 1;
      while (x > W / 2 && px(x, y).every((c) => c === 0)) x--; // (nothing is drawn beside it)
      for (let i = 0; i < 3; i++) px(x - i, y).forEach((c, n) => void (rim[n]! += c / 90));
    }
    return { middle: px(W / 2, H / 2), rim, outside: px(Math.round((at.x * 0.5 + 0.5) * W), Math.round((at.y * 0.5 + 0.5) * H)), bad };
  };

  const sky = (name: 'uLattice' | 'uStaff' | null): Shot => {
    const s = createSky({ now: { horizon: [0.1, 0.1, 0.12], zenith: [0.03, 0.03, 0.05], moonColor: [0.7, 0.7, 0.8] } } as never);
    const u = (s.mesh.material as THREE.ShaderMaterial).uniforms;
    for (const quiet of ['uStars', 'uClouds', 'uMilky', 'uAurora', 'uMeteors', 'uMoon', 'uHaze']) u[quiet]!.value = 0;
    u.uTime!.value = 12;
    if (name) u[name]!.value = 1;
    const at: Rgb[] = [];
    let [bad, sum, rough] = [0, 0, 0];
    for (const [yaw, up] of [[0, 0.6], [Math.PI / 2, 0.6], [Math.PI, 0.6], [-Math.PI / 2, 0.6], [0, 1.3]] as const) {
      const camera = new THREE.PerspectiveCamera(80, W / H, 0.05, 400);
      camera.lookAt(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up));
      camera.updateMatrixWorld();
      const p = read(new THREE.Scene().add(s.mesh), camera);
      bad += p.bad;
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W - 1; x += 2) {
        const [a, b] = [p.px(x, y), p.px(x + 1, y)];
        const l = (c: Rgb): number => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1;
        sum += l(a);
        rough += Math.abs(l(a) - l(b));
      }
      at.push(p.px(W / 2, H / 2));
    }
    const n = 5 * (H / 2) * (W / 2);
    return { at, bad, mean: sum / n, rough: rough / n };
  };
  return {
    veil: { asleep: veil(0, 0, 0), awake: veil(1, 0, 0), seen: veil(1, 0, 1), flare: veil(1, 1.3, 1) },
    sky: { bare: sky(null), lattice: sky('uLattice'), staff: sky('uStaff') },
  };
}

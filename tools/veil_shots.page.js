/**
 * The bench of tools/veil_shots.mjs: kept pictures of the world, with their depth and their camera, taken apart and put together by the game's own
 * code (src/render/passage.ts), with the deep under them (src/render/deep), at any instant of a journey that is asked for.
 */

import * as THREE from 'three';
import { CLOSES, gateLight, LIGHTS_BEFORE, OPENS } from '../src/data/passage';
import { createBetween } from '../src/render/deep/between';
import { createPicture } from '../src/render/deep/picture';
import { GATE_FRAME } from '../src/data/gateFrames';
import { PORTAL } from '../src/data/portalTuning';
import { GATE_OPENING } from '../src/render/gateOpenings';
import { openingOf } from '../src/render/portalOutline';
import { seenBeyond } from '../src/render/portalViews';
import { createPassage } from '../src/render/passage';
import { createPresent } from '../src/render/present';
import { gridOf } from '../src/ui/deep';

export async function startLab() {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ antialias: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  const canvas = renderer.domElement;
  canvas.id = 'world';
  document.body.prepend(canvas);
  const under = document.createElement('canvas');
  under.id = 'under';
  document.body.prepend(under);
  const grid = gridOf(innerWidth, innerHeight, 1);
  const deep = createPicture(under);
  deep.size(grid.w, grid.h);
  const between = createBetween();
  between.size(grid.w, grid.h);
  const seen = { uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() } };
  const [picture, depth] = [new THREE.DataTexture(new Uint8Array(4), 1, 1), new THREE.DataTexture(new Float32Array(1), 1, 1, THREE.RedFormat, THREE.FloatType)];
  const passage = createPassage(picture, depth, seen, 640, 360);
  const present = createPresent(picture);
  const frames = new Map();
  let frame = null;
  const project = (f, p) => {
    const v = new THREE.Vector4(p[0], p[1], p[2], 1).applyMatrix4(f.viewM).applyMatrix4(f.projM);
    return [(v.x / v.w) * 0.5 + 0.5, (v.y / v.w) * 0.5 + 0.5, v.w];
  };
  function show(f) {
    if (frame === f) return;
    frame = f;
    picture.image = { data: f.rgba, width: f.w, height: f.h };
    depth.image = { data: f.far, width: f.w, height: f.h };
    picture.needsUpdate = depth.needsUpdate = true;
    seen.uProjInv.value.fromArray(f.projInv);
    seen.uCamWorld.value.fromArray(f.camWorld);
    renderer.setSize(f.w, f.h, false);
    passage.setSize(f.w, f.h);
    present.set(new THREE.Vector2(f.w, f.h), new THREE.Vector2(f.w, f.h), false);
  }
  async function load(name) {
    if (frames.has(name)) return frames.get(name);
    const j = await (await fetch(`/frames/${name}.json`)).json();
    const bitmap = await createImageBitmap(await (await fetch(`/frames/${name}.png`)).blob());
    const c = new OffscreenCanvas(j.w, j.h).getContext('2d');
    c.translate(0, j.h);
    c.scale(1, -1);
    c.drawImage(bitmap, 0, 0);
    const pairs = new Float32Array(await (await fetch(`/frames/${name}.depth`)).arrayBuffer());
    const f = { ...j, rgba: new Uint8Array(c.getImageData(0, 0, j.w, j.h).data.buffer), far: pairs.filter((_, i) => i % 2 === 0), viewM: new THREE.Matrix4().fromArray(j.view), projM: new THREE.Matrix4().fromArray(j.proj) };
    frames.set(name, f);
    return f;
  }
  /** The world at a moment of its coming apart (`go` 1) or together (-1); `at` undefined: whole. */
  function world(f, o) {
    show(f);
    const base = o.go === -1 ? OPENS : CLOSES[o.way ?? 'travel'];
    const heart = o.heart ?? (o.way === 'gate' && f.gate ? heartOf(f) : f.flame);
    passage.stand = o.at === undefined ? null : {
      look: { ...base, ...o.look }, go: o.go ?? 1, at: o.at, long: o.long ?? 1, seed: o.seed ?? 7, calm: o.calm,
      heart: { x: heart[0], y: heart[1], z: heart[2] }, eye: o.eye ?? [0.56, 0.74], light: o.light,
      who: o.way !== 'death' && f.feet ? { x: f.feet[0], y: f.feet[1], z: f.feet[2], around: 0.8, tall: 2.05 } : null,
      pane: o.go !== -1 && o.way === 'gate' && f.gate ? { x: Math.sin(f.gate[3] ?? 0), z: Math.cos(f.gate[3] ?? 0) } : undefined,
    };
    present.scene.children[0].material.uniforms.tPicture.value = passage.render(renderer);
    renderer.setRenderTarget(null);
    renderer.render(present.scene, present.camera);
    return renderer.info.programs?.map((p) => p.diagnostics).filter(Boolean).map((d) => `${d.programLog}\n${d.fragmentShader?.log}\n${d.vertexShader?.log}`).join('\n');
  }
  const heartOf = (f) => [f.gate[0], f.gate[1] + 2.2, f.gate[2]];
  /** The camera of a kept frame in the room of the gate it was taken by (src/render/sight.ts); one taken by none stands before it. */
  const eyeOf = (f) => {
    const focal = f.projM.elements[5] / 2;
    if (!f.gate) return { at: [0.4, 2.7, 4.6], turn: 0.08, tilt: -0.16, roll: 0, focal };
    const room = new THREE.Matrix4().makeRotationY(f.gate[3] ?? 0).setPosition(f.gate[0], f.gate[1], f.gate[2]).invert().multiply(new THREE.Matrix4().fromArray(f.camWorld));
    const turn = new THREE.Euler().setFromRotationMatrix(room, 'YXZ');
    return { at: [room.elements[12], room.elements[13], room.elements[14]], turn: turn.y, tilt: turn.x, roll: turn.z, focal };
  };
  /** The gate's window as it is `t` seconds into a walk of `walk` (src/render/portalViews.ts). */
  const paneAt = (t, walk) => ({ time: (t) + 40, turn: 3 + 0.26 * t + (1.4 * 0.7 * t * t) / walk, wake: 1, flare: Math.min(1.4, (t / walk) * 1.4), touch: t * PORTAL.touch, seen: 1, body: [0, 1.1, 0.6] });
  const pixels = (f, p) => {
    const [x, y] = project(f, p);
    return [x * grid.w, (1 - y) * grid.h];
  };
  for (let i = 0; i < 90; i++) { // (its later programs are asked for behind its first picture)
    deep.draw(between.now);
    await new Promise(requestAnimationFrame);
  }
  return {
    load: async (name) => ({ flame: project(await load(name), (await load(name)).flame) }),
    async draw(name, o) {
      under.style.visibility = 'hidden';
      return world(await load(name), o);
    },
    /**
     * `t` seconds into a whole journey from `name` to `o.to`: it closes in `o.closes`, the other place is made in `o.waits`, and comes in `o.opens`,
     * begun `o.after` seconds after the deep's end began.
     */
    async journey(name, o, t) {
      const [from, to] = [await load(name), await load(o.to ?? name)];
      if (o.way === 'gate') o.light ??= gateLight(to.region);
      const { closes = 1, waits = 1.6, opens = 1.1, after = 0.18, way = 'travel' } = o;
      const at_ = way === 'gate' && from.gate ? project(from, heartOf(from)) : null;
      const eye = at_ ? [at_[0], at_[1]] : (o.eye ?? [0.56, 0.74]);
      const lifts = closes + waits;
      const frameOf = GATE_FRAME[o.gate ?? 'hub_antarctic'];
      if (way === 'gate') {
        deep.gate({ ...openingOf(frameOf), corners: GATE_OPENING[frameOf] }, seenBeyond(o.gate ?? 'hub_antarctic'));
        const picture = o.blind ? null : await createImageBitmap(await (await fetch(`/gates/${o.gate ?? 'hub_antarctic'}.webp`)).blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
        deep.land(picture);
        for (let i = 0; i < 12; i++) deep.draw(between.now);
      }
      const begun = { way, eye: [eye[0] - 0.5, eye[1] - 0.5], flame: pixels(from, way === 'gate' && from.gate ? heartOf(from) : from.flame), light: o.light, stress: o.stress ?? 0.2, gate: way === 'gate' ? { corners: GATE_OPENING[frameOf], eye: eyeOf(from), pane: paneAt(0, o.walk ?? 1.2) } : undefined };
      between.calm(!!o.calm);
      between.begin(begun);
      between.now.t = o.since ?? 40;
      if (o.words) between.place([0.5, 0.36, 0.13, 0.03], [0.5, 0.26, 0.2, 0.04]);
      for (let at = 0; at < t - 1e-6; at += 1 / 60) {
        if (way === 'gate' && at < closes) between.mouth(eyeOf(from), paneAt(at, o.walk ?? 1.2));
        if (way === 'gate' && at >= lifts && to.gate) between.mouth(eyeOf(to));
        if (way !== 'title' && at >= closes - LIGHTS_BEFORE) between.stir();
        if (at >= closes) between.shut();
        if (at >= closes) between.kindle(Math.min(1, (at - closes) / (waits - 0.35)));
        if (at >= lifts) between.lift(pixels(to, to.flame));
        between.pass(1 / 60);
      }
      deep.draw(between.now);
      under.style.visibility = 'visible';
      canvas.style.visibility = o.alone ? 'hidden' : 'visible';
      if (o.alone) return '';
      return t < lifts + after ? world(from, { ...o, way, eye, go: 1, at: Math.min(t, closes + 1), long: closes }) : t < lifts + after + opens ? world(to, { ...o, eye, look: o.lookOpen, heart: to.flame, go: -1, at: t - lifts - after, long: opens }) : world(to, {});
    },
  };
}

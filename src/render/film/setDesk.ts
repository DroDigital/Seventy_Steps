/**
 * Armitage's desk (2026-12-25; data/film.ts): the sign of the old towns drawn on a sheet of the library's paper stroke after stroke, and
 * a lamp pushed across and lit. Render only.
 */

import * as THREE from 'three';
import { STROKES } from '../signMeshes';
import type { Rgb } from '../palette';
import { armitage, createCast } from './filmCast';
import { alive } from './filmLife';
import { bend, lookAt, sit } from './filmPoses';
import { carry, hold, leanTo, spot, type V3 } from './filmReach';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { BRASS, chair, handLamp, openBook, readingTable, rod, tableLamp, turned, WALNUT } from './furnish';
import { agedPaper, drawnSheet } from './paper';
import { cases } from './shelves';
import { createKit, slab } from './setKit';

const TOP = 0.765;
const [BOX, REST] = [{ x: -0.32, z: 0.02, yaw: 0.5 }, { x: -0.21, z: -0.08 }]; // the matches by his right hand, and where that rests
const INK = { x: 0.33, y: TOP + 0.004, z: 0.3 }; // where the lantern is not set down on it
const smooth = (x: number): number => THREE.MathUtils.smoothstep(x, 0, 1);
const PAPER = { w: 0.27, h: 0.36, x: 0, z: 0.03, yaw: -0.07 };

/** The sign on its sheet: `k` of it drawn. Answers where the pen is, in the sheet's own metres. */
function signSheet(): { mesh: THREE.Mesh; draw(k: number): [number, number] } {
  const paper = drawnSheet(PAPER.w, PAPER.h, 2600, 0, 0.0025);
  const { ctx } = paper;
  const [w, h] = [ctx.canvas.width, ctx.canvas.height];
  const blank = document.createElement('canvas');
  [blank.width, blank.height] = [w, h];
  agedPaper(blank.getContext('2d')!, '#e6dabb', false);
  const size = 0.19; // metres for the stem's length
  const lengths = STROKES.map((s) => s[3]);
  const whole = lengths.reduce((a, b) => a + b, 0);
  let shown = -1;
  const place = (x: number, y: number): [number, number] => [(x / 1.35) * size, (y / 1.35 - 0.5) * size];
  return {
    mesh: paper.mesh,
    draw(k) {
      let left = k * whole;
      let tip = place(0, 0);
      const fresh = Math.abs(k - shown) > 0.002 || (k === 1 && shown !== 1);
      if (fresh) {
        ctx.drawImage(blank, 0, 0);
        ctx.strokeStyle = '#05070d';
        ctx.lineCap = 'round';
      }
      for (const [x, y, lean, long] of STROKES) {
        const run = Math.min(1, left / long);
        if (run <= 0) break;
        left -= long;
        const n = Math.ceil(run * 90);
        let was: [number, number] | null = null;
        for (let i = 0; i <= n; i++) {
          const s = (i / n) * run;
          const [px, py] = place(x + Math.sin(lean) * long * s + 0.012 * Math.sin(s * 9 + x * 5 + lean * 3), y + Math.cos(lean) * long * s);
          tip = [px, py];
          if (!fresh) continue;
          const r = w * (0.0085 + 0.0035 * Math.sin(s * 3.1) - 0.0045 * Math.max(0, s - 0.8) * 5 + 0.0005 * Math.sin(s * 61) + 0.0004 * Math.sin(s * 143)); // the nib: heavy where it begins, dry where it lifts
          const at: [number, number] = [w / 2 + (px / PAPER.w) * w, h / 2 - (py / PAPER.h) * h];
          ctx.lineWidth = 2 * Math.max(1, r);
          ctx.beginPath();
          ctx.moveTo(...(was ?? at));
          ctx.lineTo(at[0], at[1] + (was ? 0 : 0.01));
          ctx.stroke();
          was = at;
        }
      }
      if (fresh) {
        shown = k;
        paper.changed();
      }
      return tip;
    },
  };
}

export function desk(): FilmSet {
  const kit = createKit();
  kit.lay('parquet', slab(-7, 7, -0.2, 0, -3, 4, [0.4, 0.3, 0.22]));
  kit.lay('polish', slab(-7, 7, 0, 4, -2.75, -2.6, WALNUT));
  cases(kit, { z: -2.6 }, 5, 3.1, 60, WALNUT);
  readingTable(kit, {}, 1.9, 1.05, [0.42, 0.24, 0.14]);
  kit.lay('baize', slab(-0.42, 0.42, TOP, TOP + 0.004, -0.2, 0.42, [0.34, 0.46, 0.33])); // the blotter
  tableLamp(kit, { x: -0.62, y: TOP, z: -0.2 });
  chair(kit, { z: -0.96 });
  openBook(kit, { x: 0.68, y: TOP, z: 0.12, yaw: -0.4 }, 0.36);
  let y = TOP;
  for (const [c, h, yaw] of [[[0.34, 0.12, 0.1], 0.05, 0.1], [[0.16, 0.2, 0.28], 0.04, 0.35], [[0.36, 0.28, 0.14], 0.055, -0.1]] as [Rgb, number, number][]) {
    kit.put('leather', { x: -0.7, y, z: 0.22, yaw }, slab(-0.13, 0.13, 0, h, -0.09, 0.09, c), slab(-0.122, 0.134, 0.006, h - 0.006, -0.084, 0.084, [0.8, 0.74, 0.6]));
    y += h;
  }
  kit.put('glass', INK, turned([[0, 0], [0.032, 0], [0.034, 0.035], [0.02, 0.045], [0.022, 0.056]], [0.3, 0.32, 0.4], 14)); // the ink
  kit.put('metal', INK, turned([[0.018, 0.02], [0.02, 0.05]], [0.06, 0.05, 0.08], 14));
  const lamp = handLamp(kit);
  const pen = kit.thing('polish', turned([[0, 0.027], [0.0036, 0.027], [0.0042, 0.05], [0.0036, 0.12], [0.0024, 0.168], [0, 0.17]], [0.5, 0.2, 0.11], 14)); // a steel-nibbed pen in a turned holder
  kit.thing('metal', turned([[0.0003, 0], [0.0014, 0.007], [0.0026, 0.016], [0.0024, 0.021], [0.004, 0.022], [0.0043, 0.034], [0.0038, 0.035]], BRASS, 14), pen);
  const match = kit.thing('wood', rod([0, 0, 0], [0, 0.055, 0], 0.0014, [0.8, 0.66, 0.42], 4));
  const spent = kit.thing('wood', rod([0, 0, 0], [0, 0.04, 0], 0.0013, [0.16, 0.12, 0.1], 6));
  spent.position.set(-0.17, TOP + 0.0055, 0.0);
  spent.rotation.set(Math.PI / 2, 0, 0.9);
  kit.put('paper', { x: BOX.x, y: TOP + 0.004, z: BOX.z, yaw: BOX.yaw }, slab(-0.027, 0.027, 0, 0.0155, -0.018, 0.018, [0.44, 0.13, 0.09]), slab(-0.0255, 0.0255, 0.0155, 0.0159, -0.0165, 0.0165, [0.74, 0.64, 0.42]), slab(-0.031, 0.029, 0.0025, 0.013, -0.0165, 0.0165, [0.7, 0.62, 0.46]));
  const sheet = signSheet();
  const flat = new THREE.Group();
  flat.position.set(PAPER.x, TOP + 0.0055, PAPER.z);
  flat.rotation.set(-Math.PI / 2, 0, PAPER.yaw);
  flat.add(sheet.mesh);
  kit.root.add(flat);
  kit.build();
  const cast = createCast(kit.root);
  const lamps: FilmLamp[] = [
    { at: [-0.62, TOP + 0.3, -0.2], range: 3.4, tone: [1.05, 0.76, 0.44], power: 1, flicker: 0.03, shadow: true, halo: 0.3 },
    { at: [0, 0, 0], range: 3.2, tone: [1.1, 0.7, 0.34], power: 0, flicker: 0.14, shadow: true, flame: { tall: 0.055, form: 'wick' }, halo: 0.34 },
    { at: [0, 0, 0], range: 1.2, tone: [1.1, 0.75, 0.4], power: 0, flicker: 0.3, flame: { tall: 0.03, form: 'wick' } }, // the match
    { at: [2.2, 2.4, 1.6], range: 5, tone: [0.62, 0.68, 0.86], power: 0.26 },
  ];
  const light = newLight({
    air: [0.27, 0.245, 0.26],
    haze: { tone: [0.03, 0.026, 0.034], near: 4, far: 16, most: 1 },
    grade: [[0.016, 0.012, 0.016], [0.21, 0.16, 0.16], [0.68, 0.53, 0.38], [1, 0.94, 0.78]],
    graded: 0.32,
    bloom: 1.2,
    lamps,
  });
  const tip = new THREE.Vector3();
  return {
    root: kit.root,
    cast,
    light,
    tick(m) {
      cast.begin();
      const a = cast.on('armitage', () => armitage(TOP + 0.006));
      const writes = m.shot === 0;
      a.place.position.set(0.02, 0, writes ? -0.71 : -0.79); // (bent over the sheet he sits forward)
      const [draw, glow, give, hush] = ['draw', 'glow', 'give', 'hush'].map((k) => m.k(k));
      const [px, py] = sheet.draw(draw);
      (sheet.mesh.material as THREE.ShaderMaterial).uniforms.uEmissive.value = 0.3 * glow * (1 - 0.6 * give);
      flat.updateMatrixWorld(true);
      flat.localToWorld(tip.set(px, py, 0.002));
      lamp.root.visible = !writes;
      const strike = Math.min(1, m.k('lit') * 1.7); // the match brought to the wick, and what it leaves there
      const lit = Math.min(1, Math.max(0, m.k('lit') * 3 - 2));
      sit(a, m.time, { height: 0.48, lean: writes ? 0.42 : 0.3 + 0.1 * give * (1 - hush) - 0.1 * hush });
      bend(a.f.chest, [0.08]);
      if (writes) lookAt(a, tip.x, TOP, tip.z, 0.9);
      else lookAt(a, 0.2, TOP + 0.12 + 0.5 * hush, 0.05 + 0.8 * hush, 0.9);
      alive(a, m.time, 2, { hands: writes ? 0.25 : 0.6, head: writes ? 0.35 : 0.7 });

      if (writes) {
        // the pen lifted between one stroke and the next, in the hand as filmHands.ts lays it; the left hand keeps the sheet
        const nib = tip.clone();
        nib.y += 0.012 * Math.max(0, Math.sin(draw * Math.PI * 5)) ** 8 + 0.03 * m.k('leave');
        a.hands.R.shape('pen');
        a.hands.L.shape('flat');
        const sheeted: V3 = [0.15, TOP + 0.022, -0.1];
        leanTo(a, [['R', nib], ['L', sheeted]]);
        const { wrist, at, shaft } = a.hands.R;
        hold(a, 'R', { at: nib, by: 'nib', palm: [0.676, -0.63, -0.381], along: [0.276, -0.263, 0.924], elbow: [-0.9, -0.5, -0.3] }); // the side of the little finger on the sheet, the pen at half a right angle
        wrist.updateWorldMatrix(true, false);
        pen.position.copy(at('nib').applyMatrix4(wrist.matrixWorld)); // (where the hand has it, wherever that is)
        pen.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), shaft().transformDirection(wrist.matrixWorld));
        hold(a, 'L', { at: sheeted, palm: [0, -1, 0], along: [-0.55, 0, 0.85], elbow: [-1, -0.5, -0.1] });
      } else {
        pen.position.set(-0.24, TOP + 0.009, 0.12);
        pen.rotation.set(0, 0.5, 1.52);
        // the lamp comes from his left, lifted by its bail and set down before whoever sits opposite; then he puts a match to it
        const over = Math.sin(Math.PI * Math.min(1, give)) * 0.05;
        lamp.root.position.set(0.42 - 0.2 * give, TOP + over, -0.3 + 0.24 * give);
        lamp.root.rotation.set(0, 0.35, 0.05 * Math.sin(m.time * 5) * Math.sin(Math.PI * give));
        const let_go = Math.min(1, Math.max(0, m.t - 8.55) / 0.5); // (the hand off the bail once it stands)
        a.hands.L.shape('ring', 'rests', let_go);
        const bail = spot(lamp.root, 0, 0.336, 0);
        hold(a, 'L', { at: bail, by: 'palm', palm: [0.1, -1, 0.15], along: [-0.3, -0.2, 0.92], elbow: [-1, -0.3, -0.2] });
        const beside = spot(lamp.root, 0, 0, 0); // (it lies by the lamp then)
        hold(a, 'L', { at: [beside.x + 0.17, TOP + 0.03 + 0.12 * Math.sin(Math.PI * let_go), beside.z - 0.13], palm: [-0.12, -1, 0.05], along: [-0.55, -0.06, 0.8], elbow: [-0.9, -0.5, -0.4] }, let_go);
        const f = lamp.flame();
        // his right hand lies on the blotter where it laid the pen; it takes a match from the box by it, and lies there again when that has burned
        const [takes, laid] = [m.k('takes'), m.k('laid')];
        const [toBox, toWick] = [smooth(takes / 0.45), smooth((takes - 0.55) / 0.45) * (1 - smooth(laid / 0.8))];
        const away = smooth(laid / 0.4);
        a.hands.R.shape('rests', 'pinch', Math.max(Math.min(1, toBox * 1.6) * (1 - smooth(laid * 1.6 - 0.6)), 0));
        hold(a, 'R', { at: [REST.x + 0.02 * laid, TOP + 0.03, REST.z - 0.11 * smooth(laid)], palm: [0.1, -1, 0.05], along: [0.42, -0.06, 0.9], elbow: [-0.9, -0.5, -0.4] });
        hold(a, 'R', { at: [BOX.x + 0.01, TOP + 0.03, BOX.z], by: 'pinch', palm: [0.3, -0.9, 0.2], along: [0.3, -0.35, 0.88], elbow: [-0.9, -0.45, -0.4] }, toBox * (1 - smooth(laid / 0.5)));
        const to: V3 = [f.x - 0.055 - 0.13 * (1 - strike) - 0.12 * away, f.y + 0.012 + 0.09 * (1 - strike) + 0.02 * away, f.z - 0.03 - 0.06 * (1 - strike) - 0.06 * away];
        hold(a, 'R', { at: to, by: 'pinch', palm: [0.35, -0.75, 0.3], along: [0.85, -0.12, 0.5], elbow: [-0.95, -0.35, -0.2] }, toWick);
        carry(a, 'R', match, 'pinch', new THREE.Euler(0, 0, 0));
        match.lookAt(f.x, f.y + 0.012, f.z);
        match.rotateX(Math.PI / 2);
      }
      const f = lamp.flame();
      lamps[1].at = [f.x, f.y + 0.035, f.z];
      lamps[1].flame!.at = [f.x, f.y, f.z];
      lamps[1].power = lit * (1 + 0.25 * hush);
      const burning = !writes && m.k('lit') > 0 && m.k('lit') < 0.97;
      match.visible = !writes && m.k('takes') > 0.45 && m.k('laid') < 0.55; // (and then it lies there, burnt)
      spent.visible = !writes && m.k('laid') >= 0.55;
      const end = spot(match, 0, 0.055, 0);
      lamps[2].at = [end.x, end.y + 0.01, end.z];
      lamps[2].flame!.at = [end.x, end.y, end.z];
      lamps[2].power = burning ? 0.8 : 0;
      lamps[0].at = writes ? [-0.64, TOP + 0.46, 0.08] : [-0.62, TOP + 0.3, -0.2]; // (over his writing it is drawn nearer, or his own sleeve would lie across the page)
      lamps[0].power = 1 - 0.55 * hush;
    },
    dispose: () => kit.dispose(),
  };
}

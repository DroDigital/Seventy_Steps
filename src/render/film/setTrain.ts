/**
 * The Boston train at night (2026-12-25; data/film.ts): a compartment with its lamp swaying, the country going by under the moon (nightCountry.ts), the lamps of small stations wheeling their light
 * through the window, and the telegram. All of it is in the glass too, pale over the country (filmPane.ts; 2026-12-26). Then the line goes into a tunnel, and what the black glass has in it is
 * somebody in the seat opposite, where nobody is. Render only.
 */

import * as THREE from 'three';
import { sentencesOf, type FilmScene, type V3 } from '../../data/film';
import { createRng } from '../../core/rng';
import { carriage, HIGH, LEFT, PANE } from './carriage';
import { createCast, emptyHanded, type Actor } from './filmCast';
import { alive } from './filmLife';
import { bend, lean, lids, lookAt, sit } from './filmPoses';
import { sheetHold } from './filmHands';
import { hold, spot, way } from './filmReach';
import { newLight, type FilmLamp } from './filmLight';
import type { FilmSet } from './filmSet';
import { filmPane, inGlassAlone } from './filmPane';
import { BRASS, rod, turned } from './furnish';
import { agedPaper, drawnOn, wrapped } from './paper';
import { nightCountry } from './nightCountry';
import { casts, createKit } from './setKit';

const SPEED = 21; // metres a second
const MOON: V3 = [-1, 0.21, -0.36]; // over the levels, where it is seen (what falls into the compartment comes from nearer by: `light.sun`)
const WALL = 2.5; // where a tunnel's stands beyond the glass

const TYPED = '"Special Elite", "Courier New", Courier, monospace';

interface Telegram {
  mesh: THREE.Mesh;
  write(scene: FilmScene): void;
}

const [FORM_W, FORM_H] = [0.24, 0.165];
/** How far off its own plane the sheet stands: held by its lower corners it bellies a little between them, and its free end falls back. */
const curl = (x: number, y: number): number => -0.32 * (0.0112 - x * x) - 1.05 * Math.max(0, y + 0.045) ** 2 + 0.0012 * Math.sin(x * 46 + 1) * Math.sin(y * 38);

/** The form, and its message on the strips of tape the machine struck it on, pasted down line by line. */
function telegram(root: THREE.Object3D): Telegram {
  const geo = new THREE.PlaneGeometry(FORM_W, FORM_H, 32, 22);
  const pos = geo.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setZ(i, curl(pos.getX(i), pos.getY(i)));
  geo.computeVertexNormals();
  const paper = drawnOn(geo, FORM_W * 7000, FORM_H * 7000, FORM_W, { grain: ['fibre', 1, 0.6], gloss: [0.05, 5] });
  casts(paper.mesh);
  root.add(paper.mesh);
  const { ctx } = paper;
  const [w, h] = [ctx.canvas.width, ctx.canvas.height];
  let shown = '';
  const form = (): void => {
    agedPaper(ctx, '#d9bf7c');
    ctx.strokeStyle = ctx.fillStyle = 'rgba(46,30,18,.84)';
    ctx.textAlign = 'center';
    ctx.font = `700 ${h * 0.088}px "IM Fell English", Georgia, serif`;
    ctx.fillText('T E L E G R A M', w / 2, h * 0.128);
    ctx.lineWidth = h * 0.005;
    ctx.strokeRect(w * 0.03, h * 0.04, w * 0.94, h * 0.92);
    ctx.lineWidth = h * 0.0016;
    ctx.strokeRect(w * 0.037, h * 0.05, w * 0.926, h * 0.9);
    for (const y of [0.16, 0.168, 0.262]) {
      ctx.beginPath();
      ctx.moveTo(w * 0.05, h * y);
      ctx.lineTo(w * 0.95, h * y);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(46,30,18,.5)'; // the company's terms, too small to be read by anyone
    const rng = createRng(1928);
    for (const [x0, x1] of [[0.06, 0.3], [0.7, 0.94]]) for (let k = 0; k < 5; k++) for (let x = w * x0; x < w * x1; ) {
      const long = w * (0.004 + 0.012 * rng());
      ctx.fillRect(x, h * (0.074 + 0.0155 * k), long, h * 0.0052);
      x += long + w * 0.004;
    }
  };
  /** The office's stamp: a ring, the town, and the day. */
  const stamp = (x: number, y: number, r: number): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.24);
    ctx.globalCompositeOperation = 'multiply';
    ctx.strokeStyle = ctx.fillStyle = 'rgba(94,34,60,.62)';
    for (const [k, wide] of [[1, 0.05], [0.66, 0.025]]) {
      ctx.lineWidth = r * wide;
      ctx.beginPath();
      ctx.arc(0, 0, r * k, 0, 7);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.font = `700 ${r * 0.27}px Georgia, serif`;
    [...'ARKHAM · MASS'].forEach((c, i, all) => {
      ctx.save();
      ctx.rotate((i - (all.length - 1) / 2) * 0.32);
      ctx.fillText(c, 0, -r * 0.735);
      ctx.restore();
    });
    ctx.font = `700 ${r * 0.36}px Georgia, serif`;
    ctx.fillText('OCT 3', 0, -r * 0.02);
    ctx.fillText('1928', 0, r * 0.38);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  };
  return {
    mesh: paper.mesh,
    write(scene) {
      const now = `${scene.date}|${scene.text}`;
      if (now === shown) return;
      shown = now;
      form();
      const typed = (text: string, x: number, y: number, size: number, step: number, seed: number): void => {
        ctx.font = `${size}px ${TYPED}`;
        ctx.textAlign = 'left';
        for (const [j, c] of [...text].entries()) { // each struck a hair off the line, some harder than others
          ctx.fillStyle = `rgba(36,24,44,${0.8 + 0.18 * Math.sin(seed * 5 + j * 2.9)})`;
          ctx.fillText(c, x + j * step, y + size * 0.045 * Math.sin(seed * 7 + j * 13));
        }
      };
      const head = (scene.date ?? '').toLocaleUpperCase();
      typed(head, w * 0.055, h * 0.236, h * 0.05, Math.min(h * 0.031, (w * 0.89) / Math.max(1, head.length)), 3);
      const all = sentencesOf(scene.text ?? '');
      const [size, step] = [h * 0.072, h * 0.0405];
      ctx.font = `${size}px ${TYPED}`;
      const lines = [...wrapped(ctx, all.slice(0, -1).join(' ').toLocaleUpperCase(), w * 0.84), ...all.slice(-1).map((x) => `\t${x.toLocaleUpperCase()}`)];
      const tall = Math.min(h * 0.108, (h * 0.6) / lines.length);
      lines.forEach((raw, i) => {
        const line = raw.trim();
        const last = raw.startsWith('\t');
        const [long, y] = [line.length * step + w * 0.03, h * 0.335 + (i + (last ? 0.35 : 0)) * tall];
        const x = last ? w * 0.93 - long : w * 0.055 + w * 0.006 * Math.sin(i * 4.1);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.006 * Math.sin(i * 5.3 + 1));
        ctx.shadowColor = 'rgba(40,24,6,.5)'; // the strip stands off the form by its own thickness
        [ctx.shadowBlur, ctx.shadowOffsetX, ctx.shadowOffsetY] = [h * 0.008, h * 0.002, h * 0.004];
        ctx.fillStyle = '#e6d6a8';
        ctx.fillRect(0, -size * 0.86, long, size * 1.16);
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = 'rgba(120,86,40,.16)';
        ctx.fillRect(0, size * 0.22, long, size * 0.08);
        ctx.restore();
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.006 * Math.sin(i * 5.3 + 1));
        typed(line, w * 0.014, 0, size, step, i);
        ctx.restore();
      });
      stamp(w * 0.5, h * 0.835, h * 0.108);
      paper.changed();
    },
  };
}

/** 0 before `from`, 1 after `to`, and gently between. */
const ease = (x: number, from: number, to: number): number => {
  const k = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

export function train(): FilmSet {
  const kit = createKit();
  carriage(kit);
  kit.build();
  const pane = filmPane([LEFT - 0.045, (PANE.head + PANE.sill) / 2, 0], PANE.wide, PANE.head - PANE.sill);
  kit.root.add(pane.mesh);

  const shade = new THREE.Group(); // the lamp in the roof, that swings
  shade.position.set(0.12, HIGH + 0.12, 0);
  kit.root.add(shade);
  kit.thing('metal', [rod([0, 0, 0], [0, -0.16, 0], 0.012, BRASS), turned([[0.02, -0.14], [0.06, -0.16], [0.065, -0.175], [0.02, -0.17]], BRASS)], shade);
  kit.thing('glow', turned([[0.05, -0.17], [0.095, -0.2], [0.1, -0.24], [0.07, -0.285], [0, -0.3]], [1.15, 0.88, 0.55], 16), shade);
  const country = nightCountry(SPEED, MOON, [1.1, 1.12, 1.05], WALL);
  kit.root.add(country.mesh);
  const wire = telegram(kit.root);
  const cast = createCast(kit.root);
  const light = newLight({
    sun: { to: [-1, 0.46, 0.34], tone: [0.7, 0.9, 1.5] },
    air: [0.3, 0.27, 0.29],
    mist: [0.012, 0.45, 0.6, 1.7], // (and none beyond the glass)
    haze: { tone: [0.02, 0.02, 0.03], near: 30, far: 130, most: 1 },
    grade: [[0.016, 0.012, 0.022], [0.2, 0.16, 0.2], [0.64, 0.52, 0.42], [1, 0.94, 0.8]],
    graded: 0.3,
    bloom: 1.1,
  });
  const lamps: FilmLamp[] = [
    { at: [0.12, 2.1, 0], range: 4.4, tone: [1.05, 0.74, 0.42], power: 1, flicker: 0.05, shadow: true, halo: 0.42, hood: [46, 74, 0.13] }, // (what is over its shade is dark)
    { at: [-2.6, 1.9, 0], range: 7, tone: [1.15, 0.9, 0.55], power: 0, shadow: true, aim: [1, -0.12, 0], air: 4 }, // the lamps beside the line, whose light goes through the compartment as they go by
    { at: [-0.86, 1.05, 0.42], range: 1.5, tone: [0.65, 0.78, 1.05], power: 0 }, // from under the window, on whoever sits by it
    { at: [-0.5, 1.02, -0.2], range: 1.15, tone: [1, 0.74, 0.46], power: 0 }, // what the telegram throws back up under the brim of his hat
  ];
  light.lamps = lamps;

  const seated = (a: Actor, side: 1 | -1, time: number, forward = 0): void => {
    a.place.position.set(-0.42, 0, side * (0.78 - 0.05 * forward));
    a.place.rotation.y = side < 0 ? 0 : Math.PI;
    sit(a, time, { height: 0.46, lean: 0.02 + 0.2 * forward, feet: [[-0.13, 0.37], [0.12, 0.27]] });
    const swing = 0.012 * Math.sin(time * 1.7 + 1) + 0.006 * Math.sin(time * 11.3) * Math.sin(time * 2.7); // the carriage's, taken up by the back and given back by the neck
    a.f.torso.rotation.z += swing;
    a.f.head.rotation.z -= swing * 0.8;
  };
  /** A lamp beside the line, `s` seconds after it has come by the window. */
  const goesBy = (s: number, power: number): boolean => {
    const z = s * SPEED;
    if (Math.abs(z) > 8) return false;
    lamps[1].at = [-2.7, 2.0, z];
    lamps[1].power = power * (1 - Math.abs(z) / 8);
    return true;
  };

  return {
    root: kit.root,
    cast,
    light,
    panes: [pane],
    tick(m) {
      cast.begin(m);
      const { t, time } = m;
      const jolt = 0.006 * Math.sin(time * 11.3) * Math.sin(time * 2.7) + 0.003 * Math.sin(time * 23);
      const into = m.since('tunnel'); // seconds since its mouth came by the window
      const deep = ease(into, 0, 1.5); // how far the eye has got used to the dark
      const open = 1 - ease(into, -0.06, 0.06); // the night is still there
      light.sun.tone = [1.05 * open, 1.4 * open, 2.35 * open];
      light.air = [0.095 + 0.045 * open, 0.078 + 0.05 * open, 0.082 + 0.08 * open];
      shade.rotation.set(0.05 * Math.sin(time * 2.2) + jolt * 3, 0, 0.07 * Math.sin(time * 1.7 + 1) + jolt * 4);
      lamps[0].at = [0.12 + 0.24 * shade.rotation.z, 2.08, -0.24 * shade.rotation.x];
      lamps[0].power = 0.95 - 0.16 * deep - 0.4 * Math.exp(-(((into - 0.16) / 0.07) ** 2)); // (it sinks for a moment as the line goes in)
      lamps[1].power = 0;
      if (open > 0) goesBy(((t + 1.1) % 3.7) - 1.5, 2.4);
      else goesBy(into - 2.35, 3);
      country.tick(time, time * SPEED, into * SPEED, 0.5 + 0.5 * deep, [...lamps[1].at, lamps[1].power * 0.6]);
      pane.share = 0.085 + 0.2 * deep;
      pane.looked = Math.max(m.k('glass'), ease(into, -0.5, 0.4));

      const me = cast.on('me', () => emptyHanded());
      const [fold, look] = [m.k('fold'), m.k('look')];
      seated(me, -1, time, look);
      const sheetAt: [number, number, number] = [-0.42, 0.85 - 0.143 * fold + jolt, -0.22 - 0.06 * fold];
      const tilt = 0.86 + 0.5 * fold;
      wire.mesh.position.set(...sheetAt);
      wire.mesh.rotation.set(tilt, Math.PI, 0);
      wire.write(m.scene);
      bend(me.f.torso, [0.05 + 0.07 * (1 - look), -0.17 * look, me.f.torso.rotation.z]);
      if (me.f.chest) me.f.chest.rotation.y -= 0.24 * look;
      lookAt(me, sheetAt[0], sheetAt[1], sheetAt[2], 0.8);
      lean(me.f.head, [0.02, -0.6 + 0.3 * deep, 0.04], look);
      lids(me, 0.35 * (1 - look));
      alive(me, time, 1, { head: 0.6 + 0.4 * look });
      for (const side of ['R', 'L'] as const) { // the sheet between the thumbs and the fingers, by its lower corners
        const out = side === 'R' ? 1 : -1; // (the form looks at him: its right is his right)
        me.hands[side].shape('paper');
        const [up, face] = [way(wire.mesh, 0, 1, 0), way(wire.mesh, 0, 0, 1)];
        const inward = way(wire.mesh, -out, 0, 0);
        hold(me, side, { at: spot(wire.mesh, out * 0.106, -0.045, curl(0.106, -0.045)), by: 'pinch', ...sheetHold(side, face, inward.multiplyScalar(0.8).addScaledVector(up, 0.6)), wrist: 1.1 });
      }

      const beside = m.k('beside');
      const man = cast.man();
      inGlassAlone(man.place);
      seated(man, 1, time, 0.55);
      bend(man.f.torso, [0.02]);
      lookAt(man, -0.42, 1.24, -0.6, 0.7); // at him; and then at whoever looks into the glass
      lean(man.f.head, [0.02, 0.62, 0], beside);
      alive(man, time, 4, { head: 0.35 });
      lamps[2].power = 1.2 * deep;
      lamps[3].power = 0.06 + 0.32 * look;
      lamps[3].at = [sheetAt[0] - 0.08 * look, sheetAt[1] + 0.2, sheetAt[2] + 0.02];
    },
    dispose() {
      kit.dispose();
      pane.dispose();
      country.dispose();
    },
  };
}

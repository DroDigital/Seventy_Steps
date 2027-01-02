/**
 * The telegram he has on the train (2026-12-25; 2027-01-01, asked for: a sheet that is truly folded and not a board that is put away): the form, its message on the strips of tape the machine struck it on, pasted
 * down line by line, and the paper of it, which is folded like a book: its left half comes over on the right one, round and springing at first, until a thumb has been along the crease. Render only.
 */

import * as THREE from 'three';
import { createRng } from '../../core/rng';
import { sentencesOf, type FilmScene } from '../../data/film';
import { spot, way } from './filmReach';
import { agedPaper, drawnOn, wrapped } from './paper';
import { casts } from './setKit';

const TYPED = '"Special Elite", "Courier New", Courier, monospace';

export const [FORM_W, FORM_H] = [0.24, 0.165];

/** How it is folded at a moment. */
export interface Fold {
  /** How far its left half has come over, 0 (open) to 1 (on the other). */
  over: number;
  /** How far what is furthest from the hand that brings it lags behind that: a share of `over`. */
  lag: number;
  /** How far down the crease the thumb has been, 0 to 1. */
  creased: number;
  /** How far it springs open again at its top, radians. */
  springs: number;
}
export const OPEN: Fold = { over: 0, lag: 0, creased: 0, springs: 0 };

/** A place on the sheet as it lies now, in the world: where it is, which way its face looks there, and the way from there to its middle. */
export interface Place {
  at: THREE.Vector3;
  face: THREE.Vector3;
  inward: THREE.Vector3;
}

export interface Telegram {
  /** Both its sides: what is laid and turned. */
  readonly root: THREE.Group;
  write(scene: FilmScene): void;
  fold(f: Fold): void;
  /** `x` from its middle to his right, `y` up, metres, as it lies open. */
  place(x: number, y: number): Place;
  /** What of it has gone in past the plane where `joint`, in its own frame, has `x` metres to his left, is in his coat: it is not drawn from there on. None: all of it is out. */
  tuck(joint: THREE.Object3D | null, x?: number): void;
}

const HELD = -0.045; // metres from its middle down: where his hands have it
/** How far off its own plane the open sheet stands: held by its lower corners it bellies a little between them, and its free end falls back. */
const curl = (x: number, y: number): number => -0.32 * (0.0112 - x * x) - 1.05 * Math.max(0, y - HELD) ** 2 + 0.0012 * Math.sin(x * 46 + 1) * Math.sin(y * 38);

const ROUND = { loose: 0.0125, pressed: 0.0013 }; // metres of the sheet that go round in the fold, before a thumb has been there and after it
const APART = 0.0011; // metres between the halves, where they are held together
const smooth = (x: number): number => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const STEPS = 40;
/** Where a point of the left half is, `s` metres from the crease and `y` up: [away from the crease, off the plane]. */
function turned(s: number, y: number, f: Fold): readonly [x: number, z: number] {
  if (f.over <= 0) return [-s, 0];
  const high = (y - HELD) / (FORM_H / 2 - HELD); // 0 by the hand, 1 at its top
  const pressed = smooth((y - (0.105 - 0.21 * f.creased)) / 0.03);
  const r = ROUND.loose + (ROUND.pressed - ROUND.loose) * pressed;
  const shut = Math.PI + Math.asin(Math.min(0.9, (0.6 * r - APART) / (FORM_W / 2 - r))); // (a round fold bows, where its free edge is held down)
  const angle = shut * Math.max(0, f.over - f.lag * Math.max(0, high)) - f.springs * Math.max(0, high) * (1 - 0.5 * pressed);
  const belly = 0.34 * Math.sin(Math.PI * Math.min(1, f.over)) * (1 - f.creased); // (its own weight, and the air it goes through)
  const [step, free] = [s / STEPS, FORM_W / 2];
  let [x, z] = [0, 0];
  for (let i = 0; i < STEPS; i++) {
    const at = (i + 0.5) * step;
    const goes = angle * smooth(at / r) + belly * Math.sin((Math.PI * 1.1 * at) / free) * Math.min(1, at / r);
    x -= Math.cos(goes) * step;
    z += Math.sin(goes) * step;
  }
  return [x, z];
}

/** The form, lying with its face up its own z. */
export function telegram(under: THREE.Object3D): Telegram {
  const root = new THREE.Group();
  under.add(root);
  const [cols, rows] = [56, 24];
  /** The columns of its corners: close together about the crease. */
  const column = (i: number): number => {
    const u = (2 * i) / cols - 1;
    return (FORM_W / 2) * Math.sign(u) * (0.12 * Math.abs(u) + 0.88 * Math.abs(u) ** 2.1);
  };
  const side = (turn: 1 | -1): THREE.BufferGeometry => {
    const g = new THREE.PlaneGeometry(FORM_W, FORM_H, cols, rows);
    const uv = g.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + (turn * column(i % (cols + 1))) / FORM_W);
    if (turn < 0) g.setIndex(Array.from(g.index!.array as Iterable<number>).reverse());
    (g.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    (g.getAttribute('normal') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    return g;
  };
  const [front, behind] = [side(1), side(-1)];
  const paper = drawnOn(front, FORM_W * 7000, FORM_H * 7000, FORM_W, { grain: ['fibre', 1, 0.6], gloss: [0.05, 5] });
  const back = drawnOn(behind, FORM_W * 2600, FORM_H * 2600, FORM_W, { grain: ['fibre', 1, 0.6], gloss: [0.05, 5] });
  for (const { mesh, material } of [paper, back]) {
    material.side = THREE.FrontSide;
    material.defines.THIN = '';
    mesh.frustumCulled = false;
    root.add(casts(mesh));
  }
  let now: Fold = OPEN;
  const at = (x: number, y: number): readonly [number, number, number] => {
    const flat = curl(x, y) * (1 - 0.85 * smooth(now.over * 1.3));
    if (x >= 0) return [x, y, flat];
    const [a, b] = turned(-x, y, now);
    return [a, y, flat * (1 - now.over) + b];
  };
  const [coat, tucked, p] = [new THREE.Plane(), new THREE.Matrix4(), new THREE.Vector3()];
  let within = false;
  /** How much of a half, from the crease on, is in his coat at the height `y`: the crease goes in first. */
  const gone = (half: 1 | -1, y: number): number => {
    if (!within) return 0;
    const [inner, outer] = [0, FORM_W / 2].map((x) => coat.distanceToPoint(p.set(...at(half * Math.max(x, 1e-6), y))));
    return inner <= 0 ? 0 : outer >= 0 ? FORM_W / 2 : ((FORM_W / 2) * inner) / (inner - outer);
  };
  const lay = (): void => {
    const pos = front.getAttribute('position') as THREE.BufferAttribute;
    for (let r = 0; r <= rows; r++) {
      const y = FORM_H * (0.5 - r / rows);
      const [left, right] = [gone(-1, y), gone(1, y)];
      for (let c = 0; c <= cols; c++) {
        const x = column(c);
        pos.setXYZ(r * (cols + 1) + c, ...at(x < 0 ? Math.min(x, -left) : Math.max(x, right), y));
      }
    }
    pos.needsUpdate = true;
    front.computeVertexNormals();
    const [n, other] = [front.getAttribute('normal') as THREE.BufferAttribute, behind.getAttribute('normal') as THREE.BufferAttribute];
    (behind.getAttribute('position') as THREE.BufferAttribute).copyArray(pos.array).needsUpdate = true;
    for (let i = 0; i < n.array.length; i++) other.array[i] = -n.array[i];
    other.needsUpdate = true;
  };
  lay();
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
  const write = (scene: FilmScene): void => {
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
    agedPaper(back.ctx, '#d2b874', false); // and its back, with what is struck on the other side just to be seen through it
    back.ctx.save();
    back.ctx.globalAlpha = 0.15;
    back.ctx.globalCompositeOperation = 'multiply';
    back.ctx.translate(back.ctx.canvas.width, 0);
    back.ctx.scale(-back.ctx.canvas.width / w, back.ctx.canvas.height / h);
    back.ctx.drawImage(ctx.canvas, 0, 0);
    back.ctx.restore();
    back.changed();
  };
  return {
    root,
    write,
    fold(f) {
      if (f.over === now.over && f.lag === now.lag && f.creased === now.creased && f.springs === now.springs) return;
      now = f;
      lay();
    },
    tuck(joint, x = 0) {
      if (!joint && !within) return;
      within = !!joint;
      if (joint) {
        root.updateWorldMatrix(true, false);
        tucked.copy(root.matrixWorld).invert().multiply(joint.matrixWorld);
        coat.setComponents(1, 0, 0, -x).applyMatrix4(tucked);
      }
      lay();
    },
    place(x, y) {
      const e = 0.002;
      const [p, a, b] = [at(x, y), at(x + e, y), at(x, y + e)].map((q) => new THREE.Vector3(...q));
      const along = a.sub(p).normalize();
      const face = along.clone().cross(b.sub(p)).normalize();
      const inward = along.multiplyScalar(-Math.sign(x || -1));
      return { at: spot(root, p.x, p.y, p.z), face: way(root, face.x, face.y, face.z), inward: way(root, inward.x, inward.y, inward.z) };
    },
  };
}

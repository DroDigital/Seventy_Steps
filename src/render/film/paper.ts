/**
 * What is written or drawn in a film (2026-12-25): a picture on a canvas, laid on a sheet, a dial or a blackboard as the texture of the
 * game's own material, so the lamps light it as they light the rest. Render only.
 */

import * as THREE from 'three';
import { createWorldMaterial } from '../worldMaterial';
import { filmed } from './fine';

export interface Drawn {
  readonly mesh: THREE.Mesh;
  readonly ctx: CanvasRenderingContext2D;
  /** The canvas has been drawn on. */
  changed(): void;
}

/** `geo` with a picture on it, `wide` by `high` pixels. `glow`: how much light of its own it gives. */
export function drawnOn(geo: THREE.BufferGeometry, wide: number, high: number, glow = 0): Drawn {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(wide), Math.round(high)];
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 8;
  const material = filmed(createWorldMaterial({ texture: 'cloth', neutralCloth: true, coat: false, vertexSnap: false, emissive: glow, vertexColors: false, grime: [0, 0], gloss: [0, 1, 0] }));
  material.defines.FINE_PAGE = '';
  material.uniforms.uMap.value = texture;
  material.uniforms.uUvScale.value.set(1, 1);
  material.side = THREE.DoubleSide;
  material.addEventListener('dispose', () => texture.dispose());
  return { mesh: new THREE.Mesh(geo, material), ctx, changed: () => void (texture.needsUpdate = true) };
}

/** A flat sheet `w` by `h` metres facing +z, its picture `px` pixels to the metre. */
export function drawnSheet(w: number, h: number, px: number, glow = 0, bent = 0): Drawn {
  const geo = new THREE.PlaneGeometry(w, h, bent ? 10 : 1, bent ? 10 : 1);
  if (bent) {
    const pos = geo.getAttribute('position');
    for (let i = 0; i < pos.count; i++) { // a sheet that was folded, and lies a little off the table at its corners
      const [x, y] = [pos.getX(i) / w, pos.getY(i) / h];
      pos.setZ(i, bent * (1.6 * Math.abs(x * y) + 0.35 * Math.abs(y) + 0.18 * Math.sin(x * 5 + y * 3)));
    }
    geo.computeVertexNormals();
  }
  return drawnOn(geo, w * px, h * px, glow);
}

/** Old paper: a tone, its foxing and its folds. */
export function agedPaper(ctx: CanvasRenderingContext2D, tone: string, folds = true): void {
  const { width: w, height: h } = ctx.canvas;
  ctx.fillStyle = tone;
  ctx.fillRect(0, 0, w, h);
  let seed = 7;
  const rand = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const r = rand() ** 3 * w * 0.09 + 1;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(92,60,22,${0.02 + 0.05 * rand()})`);
    g.addColorStop(1, 'rgba(92,60,22,0)');
    ctx.save();
    ctx.translate(rand() * w, rand() * h);
    ctx.fillStyle = g;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  }
  for (let i = 0; i < 5200; i++) { // its fibres, each a hair pressed into it
    const [x, y, way, long] = [rand() * w, rand() * h, rand() * 6.3, (0.004 + 0.012 * rand()) * w];
    ctx.strokeStyle = rand() < 0.55 ? `rgba(74,48,20,${0.03 + 0.07 * rand()})` : `rgba(255,250,232,${0.04 + 0.1 * rand()})`;
    ctx.lineWidth = 0.6 + 0.9 * rand();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(way) * long * 0.5 + (rand() - 0.5) * long * 0.4, y + Math.sin(way) * long * 0.5 + (rand() - 0.5) * long * 0.4, x + Math.cos(way) * long, y + Math.sin(way) * long);
    ctx.stroke();
  }
  const edge = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.55);
  edge.addColorStop(0, 'rgba(70,44,16,0)');
  edge.addColorStop(1, 'rgba(70,44,16,.34)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);
  if (!folds) return;
  for (const [x0, y0, x1, y1] of [[0, h / 2, w, h / 2], [w / 2, 0, w / 2, h]]) {
    ctx.strokeStyle = 'rgba(60,38,14,.28)';
    ctx.lineWidth = Math.max(1, w / 420);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,248,226,.3)';
    ctx.beginPath();
    ctx.moveTo(x0 + (x0 === x1 ? 2 : 0), y0 + (y0 === y1 ? 2 : 0));
    ctx.lineTo(x1 + (x0 === x1 ? 2 : 0), y1 + (y0 === y1 ? 2 : 0));
    ctx.stroke();
  }
}

/** Breaks words into lines no wider than `wide`. */
export function wrapped(ctx: CanvasRenderingContext2D, text: string, wide: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > wide) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

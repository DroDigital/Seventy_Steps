/**
 * The HUD's instrument painted on a plain canvas (docs/HUD.md "How it is drawn"; 2026-12-29), for where the graphics card gives no second context, and while it has lost the one it gave
 * (render/instrument/stage.ts is what is seen otherwise). It says all that the other says, to the pixel in the same place: the mind left on its ring, the blood, the breath, and what is lost, owed and
 * to be had. Only the eye is not there: a dark glass, which the gas lights. The companion's has its number in it, as that one's has.
 */

import { INSTRUMENT } from '../data/instrumentTuning';
import type { InstrumentFrame, Tint, Vessel } from '../render/instrument/frames';
import { band, BRASS, circle, darkBed, innerLine, lit, rgb, rimLine, TAU, type Ctx, type Rgb } from './caseArt';
import { canvasPeriod } from './hudKit';

export interface PlainInstrument {
  readonly canvas: HTMLCanvasElement;
  draw(f: InstrumentFrame, sharp: number): void;
}

const { dial, blood, breath, margin, below } = INSTRUMENT;
const FLOORS = [0.7, 0.4, 0.15];
const of = (c: Tint, a = 1): string => rgb([c[0] * 255, c[1] * 255, c[2] * 255], a);

/** One vessel: its glass, what `fill` paints between its two ends, and its brass. */
function vessel(ctx: Ctx, at: { y: number; from: number; glass: number; bore: number }, v: Vessel, fill: (px: (share: number) => number) => void): void {
  if (v.out <= 0.001) return;
  const long = v.length * v.out;
  ctx.save();
  ctx.translate(at.from, at.y);
  ctx.fillStyle = 'rgba(9,7,12,.88)';
  ctx.fillRect(-2, -at.glass, long + 2, at.glass * 2);
  ctx.beginPath();
  ctx.rect(0, -at.bore, long, at.bore * 2);
  ctx.save();
  ctx.clip();
  fill((share) => share * v.length);
  ctx.restore();
  ctx.fillStyle = 'rgba(240,246,255,.34)';
  ctx.fillRect(0, -at.glass * 0.68, long, 0.9);
  const metal = ctx.createLinearGradient(0, -at.glass - 1, 0, at.glass + 1);
  metal.addColorStop(0, rgb(BRASS.light));
  metal.addColorStop(0.5, rgb(BRASS.mid));
  metal.addColorStop(1, rgb(BRASS.dark));
  ctx.fillStyle = metal;
  ctx.fillRect(long, -at.glass - 1, 4.4, at.glass * 2 + 2);
  ctx.fillRect(-6, -at.glass - 1.6, 6, at.glass * 2 + 3.2);
  ctx.restore();
}

function tone(ctx: Ctx, half: number, stops: readonly Rgb[], a = 1): CanvasGradient {
  const g = ctx.createLinearGradient(0, -half, 0, half);
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), rgb(c, a)));
  return g;
}

export function createPlainInstrument(eyed: boolean): PlainInstrument {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  let key = '';
  return {
    canvas,
    draw(f, sharp) {
      const { mind: m, blood: b, breath: s } = f;
      const now = JSON.stringify([sharp, m.full, m.ghost, m.colour, Math.round(m.beat * 12), b, s], (_, v: unknown) => (typeof v === 'number' ? Math.round(v * 400) / 400 : v));
      if (now === key) return;
      key = now;
      const wide = Math.ceil(Math.max(blood.from + b.length, breath.from + s.length) + margin) + margin;
      const [cw, ch] = [Math.round(wide * sharp), Math.round((below + margin) * sharp)];
      if (canvas.width !== cw || canvas.height !== ch) {
        [canvas.width, canvas.height] = [cw, ch];
        canvas.style.width = `${(cw / sharp).toFixed(3)}px`;
        canvas.style.height = `${(ch / sharp).toFixed(3)}px`;
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.setTransform(sharp, 0, 0, sharp, margin * sharp, margin * sharp);

      vessel(ctx, breath, s, (px) => {
        ctx.fillStyle = tone(ctx, breath.bore, [[230, 216, 160], [185, 165, 98], [118, 101, 52]], s.winded > 0.5 ? 0.35 : 0.9);
        ctx.fillRect(0, -breath.bore, px(s.full), breath.bore * 2);
        ctx.fillStyle = 'rgba(178,44,34,.95)';
        ctx.fillRect(0, -breath.bore, px(s.debt), breath.bore * 2);
        ctx.fillStyle = s.winded > 0.5 ? '#a09c9a' : '#fff6d2';
        circle(ctx, breath.ball, Math.max(breath.ball * 0.6, px(s.full)), 0);
        ctx.fill();
        if (s.winded > 0.5) ctx.fillRect(px(s.again) - 0.8, -breath.bore, 1.6, breath.bore * 2);
      });
      vessel(ctx, blood, b, (px) => {
        ctx.fillStyle = 'rgba(214,176,150,.5)';
        ctx.fillRect(0, -blood.bore, px(b.was), blood.bore * 2);
        ctx.fillStyle = tone(ctx, blood.bore, [[196, 58, 46], [140, 24, 24], [60, 8, 14]]);
        ctx.fillRect(0, -blood.bore, px(b.full), blood.bore * 2);
        ctx.fillStyle = b.bleeds > 0.5 ? '#f08cc0' : '#ffc9ae';
        if (b.full > 0.002) ctx.fillRect(px(b.full) - 1.4, -blood.bore, 1.4, blood.bore * 2);
        ctx.fillStyle = 'rgba(8,3,5,.7)';
        for (let x = b.marks; x < b.length - 3; x += b.marks) ctx.fillRect(x - 0.6, -blood.bore, 1.2, blood.bore * 0.8);
        ctx.fillStyle = '#a8ecb8';
        if (b.would > 0) ctx.fillRect(px(b.would) - 0.8, -blood.bore, 1.6, blood.bore * 2);
      });

      ctx.translate(dial.x, dial.y);
      const [edge, tube, thick] = [dial.case[1], dial.tube, dial.thick * 2];
      darkBed(ctx, edge);
      band(ctx, (dial.case[0] + edge) / 2, edge - dial.case[0], lit(ctx, edge, rgb(BRASS.light), rgb(BRASS.mid), rgb(BRASS.dark)));
      rimLine(ctx, edge);
      band(ctx, tube, thick, 'rgba(33,28,40,.95)');
      const arc = (from: number, to: number, style: string): void => {
        ctx.lineWidth = thick - 1.4;
        ctx.strokeStyle = style;
        ctx.beginPath();
        ctx.arc(0, 0, tube, (from - 0.25) * TAU, (to - 0.25) * TAU);
        ctx.stroke();
      };
      if (m.ghost > m.full + 0.002) arc(m.full, m.ghost, 'rgba(196,74,132,.8)');
      if (m.full > 0.001) arc(0, m.full, of(m.colour));
      for (const at of [0, ...FLOORS]) {
        const a = (at - 0.25) * TAU;
        ctx.lineWidth = at ? 1.8 : 4;
        ctx.strokeStyle = rgb(BRASS.light, 0.95);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (tube - 3.2), Math.sin(a) * (tube - 3.2));
        ctx.lineTo(Math.cos(a) * (tube + 3.2), Math.sin(a) * (tube + 3.2));
        ctx.stroke();
      }
      innerLine(ctx, dial.line);
      const glass = ctx.createRadialGradient(-6, -8, 2, 0, 0, dial.well);
      glass.addColorStop(0, of([m.colour[0] * 0.3, m.colour[1] * 0.3, m.colour[2] * 0.34]));
      glass.addColorStop(1, 'rgb(8,6,11)');
      ctx.fillStyle = glass;
      circle(ctx, dial.well);
      ctx.fill();
      if (!eyed) {
        ctx.fillStyle = rgb(BRASS.light);
        ctx.font = `34px ${canvasPeriod()}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('II', 0, 1);
      }
      if (m.beat > 0.01) band(ctx, dial.well - 4, 8, `rgba(196,30,26,${(0.6 * m.beat).toFixed(2)})`);
    },
  };
}

/** The two pages a book of the films' rooms lies open at (2026-12-26): old print in one column, a letter begun large, a cut of stars, on foxed paper. Render only. */

import { agedPaper } from './paper';

/** (Ovid, Metamorphoses, I: what the reader of a story of changed shapes has open.) */
const OPENING = `In nova fert animus mutatas dicere formas corpora; di, coeptis (nam vos mutastis et illas) adspirate meis primaque ab origine mundi ad mea perpetuum deducite tempora carmen.
Ante mare et terras et quod tegit omnia caelum unus erat toto naturae vultus in orbe, quem dixere chaos: rudis indigestaque moles nec quicquam nisi pondus iners congestaque eodem non bene iunctarum discordia semina rerum.
Nullus adhuc mundo praebebat lumina Titan, nec nova crescendo reparabat cornua Phoebe, nec circumfuso pendebat in aere tellus ponderibus librata suis, nec bracchia longo margine terrarum porrexerat Amphitrite.
Utque erat et tellus illic et pontus et aer, sic erat instabilis tellus, innabilis unda, lucis egens aer; nulli sua forma manebat, obstabatque aliis aliud, quia corpore in uno frigida pugnabant calidis, umentia siccis.`;
const INK = 'rgba(38,27,20,.86)';

export function printed(ctx: CanvasRenderingContext2D): void {
  const { width: w, height: h } = ctx.canvas;
  agedPaper(ctx, '#d3c39c', false);
  const gutter = ctx.createLinearGradient(w * 0.4, 0, w * 0.6, 0);
  gutter.addColorStop(0, 'rgba(50,30,12,0)');
  gutter.addColorStop(0.5, 'rgba(50,30,12,.62)');
  gutter.addColorStop(1, 'rgba(50,30,12,0)');
  ctx.fillStyle = gutter;
  ctx.fillRect(w * 0.4, 0, w * 0.2, h);
  const words = OPENING.split(/\s+/);
  let at = 0;
  const size = h / 36;
  for (const page of [0, 1]) {
    const [x0, x1] = page ? [w * 0.555, w * 0.93] : [w * 0.07, w * 0.445];
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.font = `${size * 0.9}px "EB Garamond", serif`;
    ctx.fillText(page ? 'LIBER PRIMVS' : 'METAMORPHOSEON', (x0 + x1) / 2, h * 0.075);
    ctx.fillRect(x0, h * 0.09, x1 - x0, 1.6);
    let y = h * 0.135;
    if (page) y = starred(ctx, (x0 + x1) / 2, h * 0.27, h * 0.14) + size * 1.6;
    ctx.textAlign = 'left';
    ctx.font = `${size}px "EB Garamond", serif`;
    for (let line = 0; y < h * 0.93; line++, y += size * 1.24) {
      const from = !page && line < 3 ? x0 + size * 3.3 : x0;
      const row: string[] = [];
      let wide = 0;
      for (;;) {
        const word = words[at % words.length];
        const more = ctx.measureText(word).width + (row.length ? size * 0.2 : 0);
        if (wide + more > x1 - from) break;
        row.push(word);
        wide += more;
        at++;
      }
      let x = from;
      const gap = row.length > 1 ? (x1 - from - wide) / (row.length - 1) + size * 0.2 : 0;
      for (const word of row) {
        ctx.fillStyle = `rgba(38,27,20,${0.7 + 0.2 * Math.abs(Math.sin(at * 7.3 + x))})`; // (no page took the ink evenly)
        ctx.fillText(word, x, y);
        x += ctx.measureText(word).width + gap;
      }
    }
    if (!page) {
      ctx.fillStyle = 'rgba(116,28,18,.88)';
      ctx.font = `${size * 4.5}px "EB Garamond", serif`;
      ctx.fillText('I', x0 + size * 0.7, h * 0.135 + size * 2.5);
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, h * 0.135 - size * 0.85, size * 2.95, size * 3.5);
    }
  }
}

/** A wheel of the heavens cut in wood; gives where it ends. */
function starred(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): number {
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  for (const k of [1, 0.94, 0.7, 0.44, 0.16]) {
    ctx.beginPath();
    ctx.arc(x, y, r * k, 0, 7);
    ctx.stroke();
  }
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const inner = i % 6 ? 0.94 : 0.16;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * inner, y + Math.sin(a) * r * inner);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = INK;
  for (let i = 0; i < 60; i++) {
    const [a, d, s] = [i * 2.4, r * (0.2 + 0.7 * ((i * 0.618) % 1)), 1.5 + 4 * ((i * 0.37) % 1)];
    ctx.beginPath();
    for (let k = 0; k < 8; k++) ctx.lineTo(x + Math.cos(a) * d + Math.cos((k * Math.PI) / 4) * (k % 2 ? s * 0.35 : s), y + Math.sin(a) * d + Math.sin((k * Math.PI) / 4) * (k % 2 ? s * 0.35 : s));
    ctx.fill();
  }
  return y + r;
}

/**
 * The grimoire (2026-11-29, asked: "the tomes ... should get a cool looking animated tome-like background as well like the notes"): a
 * tome is read from an open book. A leather board with brass corners lies under a leaf of dark vellum, its other leaves stacked at the
 * fore-edge, a silk marker hanging from its foot. The page lives: a gilt rule about the words catches a light that walks round it, the
 * glyphs down its margins wake one after another, an Elder Sign breathes behind the text, and motes of the haunt's violet lift from
 * the gutter. It opens as a book does: the front board, tooled with the Sign, swings back on its spine and the words stand behind it.
 */

import type { Skin } from '../menuSkin';
import { easeOut, fbm, grain, lerp, noise, ragged, rng, say, sheet, smooth, trace, type Pt } from './skinKit';
import { board, elderSign, GILT, glyph, rounded, VIOLET } from './tomeArt';

const BLEED = 36;
const PAD = { top: 46, side: 56, bottom: 46 }; // where the words stand, inside the rule and the margins' glyphs
const BOARD = 24; // how far the leather shows past the panel
const LEAF = 8; // and the vellum
const RULE = 20; // the gilt rule, in from the panel's edge

export const tome: Skin = {
  id: 'tome',
  name: 'Grimoire',
  bleed: BLEED,
  pad: `${PAD.top}px ${PAD.side}px ${PAD.bottom}px`,
  openMs: 1500,
  build(w, h) {
    const seed = Math.round(w * 11 + h * 17);
    const [bx, by, bw, bh] = [-BOARD, -BOARD, w + BOARD * 2, h + BOARD * 2];
    const rim = ragged(w + LEAF * 2, h + LEAF * 2, 9, 2.2, seed).map(([x, y]): Pt => [x - LEAF, y - LEAF]);
    const whole = (paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement =>
      sheet(w + BLEED * 2, h + BLEED * 2, (g) => {
        g.translate(BLEED, BLEED);
        paint(g);
      });
    const book = whole((g) => {
      g.shadowColor = 'rgba(0,0,0,.7)';
      g.shadowBlur = 12;
      board(g, bx, by, bw, bh, seed);
      g.shadowBlur = 0;
      for (let i = 5; i >= 1; i--) { // the other leaves, stacked at the fore-edge and the foot
        g.strokeStyle = i % 2 ? 'rgba(92,80,62,.75)' : 'rgba(44,38,30,.9)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(w + LEAF + i * 1.6, -LEAF + i);
        g.lineTo(w + LEAF + i * 1.6, h + LEAF + i * 1.6);
        g.lineTo(-LEAF + i, h + LEAF + i * 1.6);
        g.stroke();
      }
      const vellum = g.createRadialGradient(w * 0.55, h * 0.4, 30, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      vellum.addColorStop(0, '#2c261e');
      vellum.addColorStop(0.7, '#201b15');
      vellum.addColorStop(1, '#15110d');
      trace(g, rim);
      g.fillStyle = vellum;
      g.fill();
      g.save();
      g.clip();
      const r = rng(seed + 3);
      for (let i = 0; i < 30; i++) { // stains and foxing
        const [x, y, rad] = [r() * w, r() * h, 8 + r() * 80];
        const s = g.createRadialGradient(x, y, 0, x, y, rad);
        s.addColorStop(0, r() < 0.55 ? 'rgba(86,62,36,.15)' : 'rgba(0,0,0,.16)');
        s.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = s;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      g.lineWidth = 1;
      for (let i = 0; i < 360; i++) { // the skin's hairs
        const [x, y, a] = [r() * w, r() * h, r() * Math.PI];
        g.strokeStyle = r() < 0.5 ? 'rgba(255,236,206,.04)' : 'rgba(0,0,0,.1)';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * (5 + r() * 14), y + Math.sin(a) * (5 + r() * 14));
        g.stroke();
      }
      const gutter = g.createLinearGradient(-LEAF, 0, 46, 0); // the fall of the leaf into the spine
      gutter.addColorStop(0, 'rgba(0,0,0,.62)');
      gutter.addColorStop(0.5, 'rgba(0,0,0,.18)');
      gutter.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gutter;
      g.fillRect(-LEAF, -LEAF, 46 + LEAF, h + LEAF * 2);
      const edge = g.createLinearGradient(w - 30, 0, w + LEAF, 0);
      edge.addColorStop(0, 'rgba(0,0,0,0)');
      edge.addColorStop(1, 'rgba(0,0,0,.34)');
      g.fillStyle = edge;
      g.fillRect(w - 30, -LEAF, 30 + LEAF, h + LEAF * 2);
      g.restore();
      g.strokeStyle = `rgba(${GILT},.2)`; // the rule about the words, dull until the light walks it
      g.strokeRect(RULE, RULE, w - RULE * 2, h - RULE * 2);
      g.strokeStyle = `rgba(${GILT},.1)`;
      g.strokeRect(RULE + 4, RULE + 4, w - RULE * 2 - 8, h - RULE * 2 - 8);
      g.setTransform(1, 0, 0, 1, 0, 0);
      grain(g, w + BLEED * 2, h + BLEED * 2, seed, 0.045); // (it leaves what is clear clear)
    });
    const front = whole((g) => { // the front board, shut: tooled with the Sign
      board(g, bx, by, bw, bh, seed + 29);
      const r = Math.min(w, h) * 0.2;
      for (const [wd, a] of [[5, 0.1], [1.6, 0.6]] as const) {
        elderSign(g, w / 2, h / 2, r);
        g.strokeStyle = `rgba(${GILT},${a})`;
        g.lineWidth = wd;
        g.lineJoin = 'round';
        g.stroke();
      }
      rounded(g, w - 4, h / 2 - 16, BOARD + 2, 32, 3); // the clasp
      g.fillStyle = '#5c4a2b';
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,.6)';
      g.stroke();
    });
    const r = rng(seed + 7);
    const motes = Array.from({ length: 30 }, () => ({ x: r() < 0.6 ? r() * 60 : r() * w, phase: r(), rate: 0.00005 + r() * 0.00008, sway: 8 + r() * 22, size: 1 + r() * 1.4, green: r() < 0.22 }));
    const rows = Math.max(3, Math.floor((h - RULE * 2 - 30) / 30));
    const runes = Array.from({ length: rows * 2 }, (_, i) => ({ x: i < rows ? RULE + 13 : w - RULE - 13, y: RULE + 26 + ((i % rows) + 0.5) * ((h - RULE * 2 - 52) / rows), seed: seed + i * 31, k: i % rows }));
    const round = (w - RULE * 2 + h - RULE * 2) * 2; // the rule's length, for the light that walks it
    const walk = (d: number): Pt => {
      const [a, b] = [w - RULE * 2, h - RULE * 2];
      const t = ((d % round) + round) % round;
      return t < a ? [RULE + t, RULE] : t < a + b ? [w - RULE, RULE + t - a] : t < a * 2 + b ? [w - RULE - (t - a - b), h - RULE] : [RULE, h - RULE - (t - a * 2 - b)];
    };
    return {
      draw(g, ms, open) {
        const turn = easeOut(smooth(0.18, 1, open)); // how far back the front board has swung
        const lit = smooth(0.55, 1, open); // and the page's own life coming up behind it
        g.globalAlpha = smooth(0, 0.14, open);
        g.drawImage(book, -BLEED, -BLEED);
        if (lit > 0) {
          g.save();
          trace(g, rim);
          g.clip();
          g.globalCompositeOperation = 'lighter';
          const candle = 0.035 + 0.02 * fbm(seed + 1, ms * 0.0011); // a candle somewhere to the right of the reader
          const glow = g.createRadialGradient(w * 0.72, h * 0.3, 10, w * 0.72, h * 0.3, Math.hypot(w, h) * 0.7);
          glow.addColorStop(0, `rgba(255,188,112,${candle * lit})`);
          glow.addColorStop(1, 'rgba(255,188,112,0)');
          g.fillStyle = glow;
          g.fillRect(-LEAF, -LEAF, w + LEAF * 2, h + LEAF * 2);
          const breath = 0.5 + 0.5 * Math.sin(ms * 0.0009); // the Sign behind the words, breathing
          const R = Math.min(w, h) * 0.3;
          g.lineJoin = 'round';
          for (const [wd, a] of [[7, 0.022 + 0.02 * breath], [1.4, 0.07 + 0.06 * breath]] as const) {
            elderSign(g, w / 2, h / 2, R, Math.sin(ms * 0.00012) * 0.05);
            g.strokeStyle = `rgba(${VIOLET},${a * lit})`;
            g.lineWidth = wd;
            g.stroke();
          }
          for (let i = 0; i < 24; i++) { // a ring of ticks about it, turning
            const a = (i / 24) * Math.PI * 2 + ms * 0.00006;
            const k = 0.5 + 0.5 * Math.sin(ms * 0.0015 + i * 1.7);
            g.strokeStyle = `rgba(${VIOLET},${(0.03 + 0.07 * k) * lit})`;
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(w / 2 + Math.cos(a) * R * 1.24, h / 2 + Math.sin(a) * R * 1.24);
            g.lineTo(w / 2 + Math.cos(a) * R * (1.3 + 0.05 * k), h / 2 + Math.sin(a) * R * (1.3 + 0.05 * k));
            g.stroke();
          }
          g.lineCap = 'round';
          for (const q of runes) { // the margins' glyphs wake one after another, down the leaf
            const wave = smooth(0.62, 1, 0.5 + 0.5 * Math.sin(ms * 0.0016 - q.k * 0.75)) + 0.25 * smooth(0.5, 1, noise(q.seed, ms * 0.0007));
            glyph(g, q.x, q.y, 3.6, q.seed);
            g.strokeStyle = `rgba(${GILT},${(0.1 + 0.1 * wave) * lit})`;
            g.lineWidth = 1.1;
            g.stroke();
            if (wave < 0.05) continue;
            g.strokeStyle = `rgba(${VIOLET},${0.5 * Math.min(1, wave) * lit})`;
            g.lineWidth = 3.2;
            g.stroke();
            g.strokeStyle = `rgba(236,222,255,${0.5 * Math.min(1, wave) * lit})`;
            g.lineWidth = 0.9;
            g.stroke();
          }
          const [lx, ly] = walk(ms * 0.07); // the light that walks the rule
          const shine = g.createRadialGradient(lx, ly, 0, lx, ly, 120);
          shine.addColorStop(0, `rgba(255,236,180,${0.85 * lit})`);
          shine.addColorStop(0.35, `rgba(${GILT},${0.4 * lit})`);
          shine.addColorStop(1, `rgba(${GILT},0)`);
          g.strokeStyle = shine;
          g.lineWidth = 1.4;
          g.strokeRect(RULE, RULE, w - RULE * 2, h - RULE * 2);
          for (const m of motes) { // motes lifting out of the gutter and off the leaf
            const life = (ms * m.rate + m.phase) % 1;
            const y = h + LEAF - life * (h + 40);
            const x = m.x + Math.sin(life * 9 + m.phase * 20) * m.sway;
            const a = Math.sin(life * Math.PI) * (0.25 + 0.35 * m.phase) * lit;
            g.fillStyle = m.green ? `rgba(96,255,186,${a * 0.7})` : `rgba(190,150,255,${a})`;
            g.fillRect(x, y, m.size, m.size);
          }
          g.restore();
        }
        g.globalAlpha = smooth(0, 0.14, open); // the marker, hanging from the foot and stirring
        const sway = Math.sin(ms * 0.0013) * 2.2 + Math.sin(ms * 0.0031) * 0.8;
        const [rx, top, len] = [w * 0.78, h + LEAF + 4, BLEED - LEAF - 9];
        g.beginPath();
        g.moveTo(rx - 6, top);
        g.lineTo(rx + 6, top);
        g.lineTo(rx + 6 + sway, top + len);
        g.lineTo(rx + sway, top + len - 6);
        g.lineTo(rx - 6 + sway, top + len);
        g.closePath();
        const silk = g.createLinearGradient(rx - 6, 0, rx + 6, 0);
        silk.addColorStop(0, '#4a0f1c');
        silk.addColorStop(0.5, '#7c1a2e');
        silk.addColorStop(1, '#3a0b16');
        g.fillStyle = silk;
        g.fill();
        g.globalAlpha = 1;
        if (turn < 1) { // the front board, swinging back on its spine: seen ever narrower, and darker as it turns from the light
          const k = 1 - turn;
          g.save();
          g.globalAlpha = smooth(0, 0.14, open);
          g.translate(bx, 0);
          g.scale(k, 1 + 0.03 * Math.sin(turn * Math.PI));
          g.translate(-bx, 0);
          g.drawImage(front, -BLEED, -BLEED);
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = `rgba(0,0,0,${0.55 * turn})`;
          g.fillRect(bx, by - 4, bw, bh + 8);
          g.restore();
          const x = bx + bw * k; // its fore-edge, catching the candle
          const line = g.createLinearGradient(x - 10, 0, x + 3, 0);
          line.addColorStop(0, `rgba(${GILT},0)`);
          line.addColorStop(1, `rgba(255,232,170,${0.7 * Math.sin(turn * Math.PI) * smooth(0, 0.14, open)})`);
          g.fillStyle = line;
          g.fillRect(x - 10, by + 3, 13, bh - 6);
        }
      },
      words(panel, open, base) {
        const turn = easeOut(smooth(0.18, 1, open));
        const hidden = Math.min(100, Math.max(0, ((BOARD + (w + BOARD * 2) * (1 - turn) - BOARD * 2) / w) * 100)); // the share of the words the board still covers, from the spine
        say(panel, base, open >= 1 ? {} : { clip: `inset(0 0 0 ${hidden}%)`, opacity: lerp(0, 1, smooth(0.45, 0.95, open)) });
      },
    };
  },
};

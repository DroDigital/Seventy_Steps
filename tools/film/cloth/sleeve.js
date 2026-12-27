/**
 * A sleeve by itself as cloth (2026-12-27; tools/film_lay.page.js): a tube, cut from its net (src/render/film/clothCut.ts) as long and as wide as a tailor would. And what every sleeve is cut to, those of a
 * whole coat too (coat.js).
 */

import * as THREE from 'three';
import { createCloth, STUFFS } from './solver';

/** What a sleeve's own circle is, as a radius, by metres over the elbow (under it: down to the wrist); more than that of what was drawn is taken in. */
export const WIDE = {
  coat: [[-0.28, 0.0475], [-0.14, 0.055], [0, 0.0615], [0.1, 0.066], [0.2, 0.09]],
  tweed: [[-0.28, 0.0405], [-0.14, 0.048], [0, 0.0565], [0.1, 0.061], [0.2, 0.072]],
  linen: [[-0.28, 0.049], [-0.14, 0.056], [0, 0.0615], [0.1, 0.066], [0.2, 0.09]],
};
export const HEMMED = { rows: 5, coat: 7, tweed: 6, linen: 2.5 }; // the rows at its mouth are turned in and lined: so much stiffer
/** A coat's sleeve is cut with a bend at the elbow, and longer than the arm that hangs in it: bent, it takes that up. From its mouth to `top`, where it is sewn in, it may be let out. */
export const CUT = { bend: (22 * Math.PI) / 180, more: 0.01, from: -0.06, to: 0.07, top: [0.16, 0.24] };
/** The threads of a sleeve that can be let out, as a tailor does it for somebody who reaches: `add` after each has been told, with how far it goes across the sleeve and along it, metres, how high over the elbow, and how
 *  much more the cut of the crook gives it, as a share; `fit`: all of them by such a share of their length. */
export const lettingOut = (cloth) => {
  const its = [];
  return {
    add: (across, along, y, crook) => its.push([cloth.wanted.length - 1, across, along, Math.min(1, Math.max(0, (CUT.top[1] - y) / (CUT.top[1] - CUT.top[0]))), 1 + crook]),
    fit(by) {
      for (const [t, across, along, share, long] of its) cloth.wanted[t] = Math.hypot(across, along * (long + by * share));
    },
  };
};

export const at = (table, x) => {
  const i = table.findIndex(([k]) => k >= x);
  if (i <= 0) return i ? table.at(-1)[1] : table[0][1];
  const [[a, u], [b, v]] = [table[i - 1], table[i]];
  return u + ((v - u) * (x - a)) / (b - a);
};

/** One net as cloth, and what lets it out. `elbow`: from the figure's frame into the elbow's own; `size`: how much bigger than their figure they are. */
export function sleeve(net, elbow, stuff, size) {
  const { cols, rows, rest } = net;
  const s = STUFFS[stuff];
  const cloth = createCloth(cols * rows, s.air);
  const id = (r, c) => r * cols + ((c + cols) % cols);
  const [p, q] = [new THREE.Vector3(), new THREE.Vector3()];
  const place = (r, c, out) => out.fromArray(rest, id(r, c) * 3);
  const local = (r, c) => place(r, c, new THREE.Vector3()).applyMatrix4(elbow);
  const rounds = Array.from({ length: rows }, (_, r) => {
    let drawn = 0;
    for (let c = 0; c < cols; c++) drawn += place(r, c, p).distanceTo(place(r, c + 1, q));
    return Math.min(drawn, 2 * Math.PI * at(WIDE[stuff], local(r, 0).y)) * size;
  });
  const step = (local(rows - 1, 0).y - local(0, 0).y) / (rows - 1);
  /** How much longer than it was drawn the cloth is from row r up to the next, at a column: shorter in the crook. */
  const crook = (r, c) => {
    const y = local(r, 0).y + step / 2;
    if (y < CUT.from || y > CUT.to) return 0;
    return (CUT.more - Math.sin((c / cols) * 2 * Math.PI) * (rounds[r] / size / (2 * Math.PI)) * CUT.bend) / (CUT.to - CUT.from);
  };
  const out = lettingOut(cloth);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cloth.light[id(r, c)] = 1 / (s.weight * (rounds[r] / cols) * step * size);
  const drawn = (r, c, r2, c2) => place(r, c, p).distanceTo(place(r2, c2, q)) * size;
  for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
    const wide = rounds[r] / cols;
    const hem = 1 + (HEMMED[stuff] - 1) * Math.max(0, 1 - r / HEMMED.rows);
    cloth.thread(id(r, c), id(r, c + 1), wide, s.gives, drawn(r, c, r, c + 1));
    cloth.bend(id(r, c - 1), id(r, c), id(r, c + 1), (hem * s.stiff * step * size) / wide ** 3);
    if (r) {
      const [here, next] = [crook(r - 1, c), crook(r - 1, c + 1)];
      const [mean, y] = [(wide + rounds[r - 1] / cols) / 2, local(r - 1, 0).y + step / 2];
      const sew = (a, b, across, more, gives, first) => {
        cloth.thread(a, b, Math.hypot(across, step * size * (1 + more)), gives, first);
        out.add(across, step * size, y, more);
      };
      sew(id(r, c), id(r - 1, c), 0, here, s.gives, drawn(r, c, r - 1, c));
      sew(id(r, c), id(r - 1, c + 1), mean, (here + next) / 2, s.slants, drawn(r, c, r - 1, c + 1));
      sew(id(r, c + 1), id(r - 1, c), mean, (here + next) / 2, s.slants, drawn(r, c + 1, r - 1, c));
    }
    if (r && r < rows - 1) cloth.bend(id(r - 1, c), id(r, c), id(r + 1, c), (hem * s.stiff * wide) / (step * size) ** 3);
  }
  return { cloth, fits: [out.fit] };
}

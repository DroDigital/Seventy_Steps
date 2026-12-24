/**
 * 2026-12-23, snow that gives way (render/snowField.ts): what presses it leaves its shape, pushes a lip up about it, is never pressed out again by a
 * lighter thing, fills in by the snow's own clock, and what the texture is told of it is what is there.
 */
import { describe, expect, it } from 'vitest';
import { SNOW } from '../src/data/snowTuning';
import { LEVEL, SnowField, crustAt, filled, windowOf, type Press } from '../src/render/snowField';

const F = SNOW.field;
/** A round thing `r` metres broad pressed `depth` deep. */
const round = (x: number, z: number, r: number, depth: number, lip = 0.02): Press => ({
  x0: x - r, z0: z - r, x1: x + r, z1: z + r, inside: (px, pz) => r - Math.hypot(px - x, pz - z), depth, wall: 0.03, lip, spill: 0.08,
});
const byte = (f: SnowField, layer: number, x: number, z: number, c = 0): number => {
  const t = layer ? F.texel * F.coarse : F.texel;
  const at = (v: number): number => ((Math.floor(v / t) % F.size) + F.size) % F.size;
  return f.bytes![(layer * F.size * F.size + at(z) * F.size + at(x)) * 4 + c]!;
};
const metres = (b: number): number => (b / 255) * (F.up + F.down) - F.up;
const laid = (f: SnowField): void => {
  for (let k = 0; k < 40; k++) f.settle();
};

describe('the snow gives way', () => {
  it('keeps the shape of what pressed it, with a lip of what it pushed aside', () => {
    const f = new SnowField();
    f.press(round(3.1, -7.4, 0.2, 0.09));
    expect(f.at(3.1, -7.4)).toBeCloseTo(0.09, 4);
    expect(f.at(3.1 + 0.185, -7.4)).toBeLessThan(0.08); // (its side slopes)
    expect(f.at(3.1 + 0.185, -7.4)).toBeGreaterThan(0.005);
    const lips = Array.from({ length: 24 }, (_, i) => f.at(3.1 + 0.225 * Math.cos((i / 24) * Math.PI * 2), -7.4 + 0.225 * Math.sin((i / 24) * Math.PI * 2)));
    expect(Math.min(...lips)).toBeLessThan(-0.01);
    expect(Math.max(...lips)).toBeLessThanOrEqual(0.001);
    expect(f.at(3.1 + 0.4, -7.4)).toBe(0);
  });

  it('is pressed deeper by what goes deeper, and never out again by what goes less deep or stands beside it', () => {
    const f = new SnowField();
    f.press(round(0, 0, 0.2, 0.05));
    f.press(round(0, 0, 0.2, 0.12));
    expect(f.at(0, 0)).toBeCloseTo(0.12, 4);
    f.press(round(0, 0, 0.2, 0.05));
    expect(f.at(0, 0)).toBeCloseTo(0.12, 4);
    for (let k = 0; k < 50; k++) f.press(round(0.26, 0, 0.2, 0.05)); // (one who stands there pushes its lip up again at every picture)
    expect(f.at(0, 0)).toBeGreaterThan(0.08);
  });

  it('fills in as its own clock runs: less by less, faster in a gale, until nothing is left of it', () => {
    const [calm, gale] = [new SnowField(), new SnowField()];
    for (const f of [calm, gale]) f.press(round(0, 0, 0.2, 0.1));
    calm.pass(60, SNOW.fill.calm);
    gale.pass(60, SNOW.fill.gale);
    expect(calm.at(0, 0)).toBeLessThan(0.1);
    expect(calm.at(0, 0)).toBeGreaterThan(0.075);
    expect(gale.at(0, 0)).toBeLessThan(calm.at(0, 0) * 0.7);
    // in steps or at one go, a piece is as old as it is
    let h = 0.1;
    for (let k = 0; k < 60; k++) h = filled(h, 1);
    expect(h).toBeCloseTo(filled(0.1, 60), 3);
    calm.begin();
    calm.recentre(0, 0);
    laid(calm);
    expect(calm.count).toBeGreaterThan(0);
    calm.pass(3600, 1);
    laid(calm);
    expect(calm.at(0, 0)).toBe(0);
    expect(calm.count).toBe(0);
    expect(byte(calm, 0, 0, 0)).toBe(LEVEL);
    expect(byte(calm, 0, 0, 0, 3)).toBe(0);
  });

  it('fills in beside one who stands there pressing it picture after picture, in the texture too, and stays as trodden as its age says', () => {
    const [f, alone] = [new SnowField(), new SnowField()];
    for (const s of [f, alone]) {
      s.begin();
      s.recentre(0.5, 0.5);
      s.press(round(0.3, 0.3, 0.12, 0.1));
      laid(s);
    }
    for (let k = 0; k < 60 * 60; k++) { // a minute of it, ten times as fast as on a calm night
      for (const s of [f, alone]) s.pass(1 / 60, 10);
      f.press(round(1.1, 1.1, 0.12, 0.1)); // (in the same piece)
      for (const s of [f, alone]) s.settle();
    }
    expect(alone.at(0.3, 0.3)).toBeLessThan(0.04);
    expect(f.at(0.3, 0.3)).toBeCloseTo(alone.at(0.3, 0.3), 3);
    expect(metres(byte(f, 0, 0.3, 0.3))).toBeCloseTo(alone.at(0.3, 0.3), 2);
    expect(Math.abs(byte(f, 0, 0.3, 0.3, 1) - byte(alone, 0, 0.3, 0.3, 1))).toBeLessThanOrEqual(3);
    expect(metres(byte(f, 0, 1.1, 1.1)), 'and under the one who stands there it is as deep as they stand').toBeGreaterThan(0.09);
    const g = new SnowField(); // ten seconds of a calm night: hardly less trodden
    g.begin();
    g.recentre(0.5, 0.5);
    for (let k = 0; k < 600; k++) (g.pass(1 / 60, 1), g.press(round(0.3, 0.3, 0.12, 0.1)), g.settle());
    expect(byte(g, 0, 0.3, 0.3, 1)).toBeGreaterThan(235);
  });

  it('is the same on both sides of the pieces it is kept in, and of nought', () => {
    const f = new SnowField();
    const side = F.tile * F.texel;
    for (const [x, z] of [[0, 0], [side, 2 * side], [-side, -3 * side]] as const) {
      f.press(round(x, z, 0.3, 0.08));
      for (const [dx, dz] of [[0.1, 0.1], [-0.1, 0.1], [0.1, -0.1], [-0.1, -0.1]] as const) expect(f.at(x + dx, z + dz)).toBeCloseTo(0.08, 4);
    }
  });

  it('is laid into the texture as it is, near and far, and only what has changed is sent', () => {
    const f = new SnowField();
    f.begin();
    f.recentre(50.3, -20.2);
    f.press(round(50.3, -20.2, 0.25, 0.1));
    f.press(round(50.3 + 30, -20.2, 0.25, 0.1)); // past the near layer
    f.settle();
    expect(metres(byte(f, 0, 50.3, -20.2))).toBeCloseTo(0.1, 2);
    expect(metres(byte(f, 1, 50.3, -20.2))).toBeCloseTo(0.1, 2);
    expect(metres(byte(f, 1, 80.3, -20.2))).toBeCloseTo(0.1, 2);
    expect(byte(f, 0, 50.3, -20.2, 1)).toBeGreaterThan(240); // trodden
    expect(byte(f, 0, 52, -20.2)).toBe(LEVEL);
    expect(byte(f, 0, 52, -20.2, 3)).toBe(0);
    f.sent();
    f.settle();
    expect(f.sent()).toEqual([]);
    f.press(round(50.3, -19.6, 0.1, 0.1));
    f.settle();
    const sent = f.sent();
    expect(sent.reduce((n, s) => n + s.w * s.h, 0)).toBeLessThan(600);
    for (const s of sent) expect(s.x >= 0 && s.y >= 0 && s.x + s.w <= F.size && s.y + s.h <= F.size && s.w > 0 && s.h > 0).toBe(true);
  });

  it('goes with the investigator, and what they left is there when they come back', () => {
    const f = new SnowField();
    f.begin();
    f.recentre(0, 0);
    f.press(round(0.4, 0.4, 0.25, 0.1));
    laid(f);
    const across = F.size * F.texel;
    f.recentre(across, 0); // the place it lay at in the texture is another's now
    laid(f);
    expect(byte(f, 0, across + 0.4, 0.4)).toBe(LEVEL);
    expect(byte(f, 0, across + 0.4, 0.4, 3)).toBe(0);
    expect(metres(byte(f, 1, 0.4, 0.4))).toBeCloseTo(0.1, 2); // and it is still seen from there
    f.recentre(4000, 4000);
    laid(f);
    expect(f.bytes!.slice(0, F.size * F.size * 8).every((v, i) => v === (i % 4 === 0 ? LEVEL : 0))).toBe(true);
    f.recentre(0, 0);
    laid(f);
    expect(metres(byte(f, 0, 0.4, 0.4))).toBeCloseTo(0.1, 2);
    const w = windowOf(f);
    expect([w.near, w.far]).toEqual([across / 2, (across / 2) * F.coarse]);
  });

  it('keeps no more than so many pieces, and lets the oldest go', () => {
    const f = new SnowField();
    const side = F.tile * F.texel;
    for (let k = 0; k < F.kept + 20; k++) f.press(round((k + 0.5) * side, 0.5 * side, 0.1, 0.05));
    expect(f.count).toBeLessThanOrEqual(F.kept);
    expect(f.at(0.5 * side, 0.5 * side)).toBe(0);
    expect(f.at((F.kept + 19.5) * side, 0.5 * side)).toBeCloseTo(0.05, 4);
  });

  it('is packed harder here than there by the wind, without a step between', () => {
    const at = Array.from({ length: 400 }, (_, i) => crustAt(i * 0.1, 3.3));
    expect(Math.min(...at)).toBeGreaterThanOrEqual(SNOW.crust.least);
    expect(Math.max(...at)).toBeLessThanOrEqual(SNOW.crust.most);
    expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(0.15);
    for (let i = 1; i < at.length; i++) expect(Math.abs(at[i]! - at[i - 1]!)).toBeLessThan(0.03);
  });
});

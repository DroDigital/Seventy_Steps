/** The HUD's instrument (docs/HUD.md; 2026-12-29): how the eye looks about and becomes the next one, what the body's vessels hold, the four eyes' files, and the scale the whole is drawn at. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BECOMES, GAZE } from '../src/data/eyeTuning';
import { CALLOUT, CORNERS, LINES, VEINS } from '../src/data/hudTuning';
import { SANITY, UI } from '../src/data/tuning';
import { EYE_IDS, eyeMeta } from '../src/render/instrument/eyeModels';
import { parseModel } from '../src/render/models/modelFormat';
import { createBodyVessels, lineLength, type BodyState } from '../src/ui/bodyVessels';
import { veinOf } from '../src/ui/bossBar';
import { calloutSpot } from '../src/ui/callouts';
import { createEyeChange } from '../src/ui/eyeChange';
import { along, createEyeGaze, type GazeState } from '../src/ui/eyeGaze';
import { hudScaleFor, pictureBox, scaleFor } from '../src/ui/uiScale';

const seeded = (seed: number) => (): number => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

/** Watches the eye for `seconds` at 60 frames a second: how many leaps it makes, how far it looks from the middle, how long its longest hold was, what share of the time it held a look longer than 0.6 s, and how often it was seen to roll over. */
function watch(sanity: number, seconds: number, more: Partial<GazeState> = {}) {
  const gaze = createEyeGaze(seeded(7));
  let [leaps, far, held, longest, rested, rolls, rolling] = [0, 0, 0, 0, 0, 0, false];
  let was: { yaw: number; pitch: number } | null = null;
  for (let f = 1; f <= seconds * 60; f++) {
    const now = (f * 1000) / 60;
    const g = gaze.update({ sanity, threat: null, calm: 0, burns: sanity < SANITY.bands[2], ...more }, now);
    for (const v of Object.values(g)) expect(Number.isFinite(v)).toBe(true);
    if (g.roll > 0 && !rolling) rolls++;
    rolling = g.roll > 0;
    if (was) {
      const step = Math.hypot(g.yaw - was.yaw, g.pitch - was.pitch);
      if (step > 0.06) {
        if (held > 2) leaps++;
        if (held > 36) rested += held;
        held = 0;
      } else longest = Math.max(longest, ++held);
    }
    far = Math.max(far, Math.hypot(g.yaw, g.pitch));
    was = { yaw: g.yaw, pitch: g.pitch };
  }
  return { leaps: leaps / seconds, far, longest: longest / 60, rests: rested / 60 / seconds, rolls };
}

describe('the eye always looks about', () => {
  it('never rests for long, even in a whole mind', () => {
    const lucid = watch(100, 60);
    expect(lucid.leaps).toBeGreaterThan(0.3);
    expect(lucid.longest).toBeLessThan(6);
  });

  it('looks about the oftener and the farther the less is left of the mind', () => {
    const [lucid, uneasy, fractured, unmoored] = [95, 55, 25, 6].map((s) => watch(s, 240));
    expect(uneasy.leaps).toBeGreaterThan(lucid.leaps);
    expect(fractured.leaps).toBeGreaterThan(uneasy.leaps * 1.2);
    expect(unmoored.leaps).toBeGreaterThan(fractured.leaps);
    expect(fractured.far).toBeGreaterThan(lucid.far);
    for (const [more, less] of [[lucid, uneasy], [uneasy, fractured], [fractured, unmoored]]) expect(less.rests).toBeLessThan(more.rests);
    expect(unmoored.rests).toBeLessThan(0.3); // (it stares, now and then, and something kindles in it; it does not stand still)
  });

  it('rolls right over only when nothing holds it any more', () => {
    expect(watch(95, 60).rolls).toBe(0);
    expect(watch(55, 60).rolls).toBe(0);
    expect(watch(5, 60).rolls).toBeGreaterThan(0);
  });

  it('runs from one end of the mind to the other without a step where a band ends', () => {
    for (const values of [GAZE.reach, GAZE.dart, GAZE.tremor, GAZE.stares, GAZE.minds]) {
      for (let s = 1; s <= 100; s++) expect(Math.abs(along(values, s) - along(values, s - 1))).toBeLessThan(0.06);
      expect(along(values, 100)).toBe(values[0]);
      expect(along(values, 0)).toBe(values.at(-1));
    }
  });

  it('looks to the side a blow came from, and at the player while it is pinned', () => {
    const gaze = createEyeGaze(seeded(3));
    const at: GazeState = { sanity: 90, threat: null, calm: 0, burns: false };
    for (let t = 0; t < 1000; t += 16) gaze.update(at, t);
    gaze.glance(-1, 0, 1000);
    for (let t = 1000; t < 1300; t += 16) gaze.update(at, t);
    expect(gaze.update(at, 1310).yaw).toBeLessThan(-0.6);
    gaze.pin(3000);
    for (let t = 1320; t < 1800; t += 16) gaze.update(at, t);
    expect(Math.abs(gaze.update(at, 1810).yaw)).toBeLessThan(0.1);
  });
});

describe('from one eye to the next', () => {
  const run = (change: ReturnType<typeof createEyeChange>, band: number, sanity: number, from: number, seconds: number) => {
    let s = change.update(band, sanity, false, from);
    for (let t = from; t <= from + seconds * 1000; t += 16) s = change.update(band, sanity, false, t);
    return { ...s };
  };

  it('stands still within a band while the next one’s skin comes round, and is the next one a moment after the floor', () => {
    const change = createEyeChange();
    expect(run(change, 0, 100, 0, 1)).toMatchObject({ better: 0, k: 0, creep: 0 });
    const near = run(change, 0, 72, 1000, 6);
    expect(near).toMatchObject({ better: 0, worse: 1, k: 0 });
    expect(near.creep).toBeGreaterThan(0.6);
    const mid = run(change, 1, 68, 7100, BECOMES.worse / 2);
    expect(mid.k).toBeGreaterThan(0.2);
    expect(mid.k).toBeLessThan(0.8);
    expect(mid.way).toBe('roll');
    expect(run(change, 1, 68, 8000, 2)).toMatchObject({ better: 1, k: 0 });
  });

  it('turns round half way when the mind mends, without a leap', () => {
    const change = createEyeChange();
    run(change, 1, 45, 0, 1);
    let was = run(change, 2, 38, 1000, BECOMES.worse / 2).k;
    for (let t = 1700; t < 4500; t += 16) {
      const s = change.update(1, 45, false, t);
      expect(Math.abs(s.k - was)).toBeLessThan(0.06);
      was = s.k;
    }
    expect(change.update(1, 45, false, 4500)).toMatchObject({ better: 1, k: 0 });
  });

  it('has a way of its own into each, and only dissolves with Reduced motion', () => {
    const ways = [1, 2, 3].map((band) => {
      const change = createEyeChange();
      change.update(band - 1, 50, false, 0);
      return change.update(band, 20, false, 16).way;
    });
    expect(ways).toEqual(['roll', 'break', 'open']);
    const still = createEyeChange();
    still.update(2, 20, true, 0);
    expect(still.update(3, 10, true, 16).way).toBe('fade');
  });
});

describe('the four eyes’ files (tools/eye/bake.py)', () => {
  it.each(EYE_IDS)('%s is whole: a closed ball of the size the dial draws, with its picture and its pieces', (id) => {
    const file = readFileSync(`public/eye/${id}.s7m`);
    const model = parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);
    const meta = eyeMeta(id, model);
    const { pos, index } = model.lods[0];
    let [least, most] = [Infinity, 0];
    for (let i = 0; i < pos.length; i += 3) {
      const r = Math.hypot(pos[i], pos[i + 1], pos[i + 2]);
      expect(Number.isFinite(r)).toBe(true);
      [least, most] = [Math.min(least, r), Math.max(most, r)];
    }
    expect(most).toBeGreaterThan(0.9);
    expect(most).toBeLessThan(1.5);
    expect(least).toBeGreaterThan(id === 'unmoored' ? 0.05 : 0.5); // (the last goes down into its pit)
    expect(index.length % 3).toBe(0);
    for (const i of index) if (i * 3 >= pos.length) throw new Error('a face of points that are not there');
    expect(meta.cells.length).toBeGreaterThan(1);
    const picture = model.slice(meta.picture.at, meta.picture.bytes);
    expect(picture.byteLength).toBe(meta.picture.bytes);
    expect(meta.picture.type).toMatch(/^image\//);
  });

  it('only the last has a pit and small eyes that watch', () => {
    const of = (id: (typeof EYE_IDS)[number]) => {
      const file = readFileSync(`public/eye/${id}.s7m`);
      return eyeMeta(id, parseModel(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer));
    };
    for (const id of EYE_IDS.slice(0, 3)) expect(of(id).pit ?? 0, id).toBe(0);
    expect(of('unmoored').pit).toBeGreaterThan(0.1);
    expect(of('unmoored').watchers!.length).toBeGreaterThan(0);
  });
});

describe('the body’s two vessels', () => {
  const whole: BodyState = { hp: 160, most: 160, breath: 100, breathMost: 100, winded: false, again: 30, dose: 0.5, mends: 0, heart: { beats: 0, need: 0 }, bleeds: false, quiet: false, room: 990 };

  it('are as long as what the body can bear, by the root of it', () => {
    expect(lineLength(LINES.health, LINES.health.base)).toBe(LINES.health.px);
    expect(lineLength(LINES.health, LINES.health.base * 4)).toBe(LINES.health.px * 2);
  });

  it('keep off the compass in a narrow picture, both to one scale', () => {
    const grown = { ...whole, hp: 640, most: 640, breath: 200, breathMost: 200 };
    const [wide, narrow] = [990, 350].map((room) => createBodyVessels().update({ ...grown, room }, 1000));
    expect(wide.blood.length).toBe(lineLength(LINES.health, 640));
    expect(narrow.blood.length).toBeLessThanOrEqual(350);
    expect(narrow.breath.length / narrow.blood.length).toBeCloseTo(wide.breath.length / wide.blood.length, 2);
  });

  it('a blow leaves a film where the blood stood, which thins and is gone', () => {
    const body = createBodyVessels();
    body.update(whole, 1000);
    const hit = body.update({ ...whole, hp: 80 }, 1016);
    expect(hit.blood.full).toBeCloseTo(0.5);
    expect(hit.blood.was).toBeCloseTo(1);
    expect(hit.blood.film).toBe(1);
    let last = hit;
    for (let t = 1032; t < 9000; t += 16) last = body.update({ ...whole, hp: 80 }, t);
    expect(last.blood.film).toBe(0);
    expect(last.blood.was).toBeCloseTo(0.5);
  });

  it('say how far a dose would bring the blood only when none of it would be wasted', () => {
    const body = createBodyVessels();
    expect(body.update({ ...whole, hp: 140 }, 1000).blood.would).toBe(0);
    expect(body.update({ ...whole, hp: 60 }, 1016).blood.would).toBeCloseTo(60 / 160 + 0.5);
    expect(body.update({ ...whole, hp: 60, dose: 0 }, 1032).blood.would).toBe(0);
  });

  it('show wounds that close in the lantern\'s light, apart from what a dose does, as long as they do', () => {
    const body = createBodyVessels();
    const hurt = { ...whole, hp: 90 };
    expect(body.update(hurt, 1000).blood.balm).toBe(0);
    let lit = body.update({ ...hurt, balm: true }, 1016);
    for (let t = 1032; t < 2200; t += 16) lit = body.update({ ...hurt, balm: true }, t);
    expect([lit.blood.balm, lit.blood.mends]).toEqual([1, 0]);
    expect(lit.lively).toBe(true); // (its threads run: it is painted as often as anything that moves)
    for (let t = 2200; t < 3400; t += 16) lit = body.update(hurt, t);
    expect(lit.blood.balm).toBe(0);
  });

  it('show what breath is owed, and go back into the case in the quiet walk', () => {
    const body = createBodyVessels();
    expect(body.update({ ...whole, breath: -20 }, 1000).breath.debt).toBeCloseTo(0.2);
    let last = body.update(whole, 1016);
    for (let t = 1032; t < 9000; t += 16) last = body.update({ ...whole, quiet: true }, t);
    expect([last.blood.out, last.breath.out]).toEqual([0, 0]);
    for (let t = 9000; t < 11000; t += 16) last = body.update(whole, t);
    expect([last.blood.out, last.breath.out]).toEqual([1, 1]);
  });
});

describe('a horror’s bar', () => {
  it('is of its blood, and of its light where it has none or the black oil that many share', () => {
    expect(veinOf('cthulhu')).toEqual(VEINS.ichor);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(veinOf('hastur')[1].slice(i, i + 2), 16));
    expect(r).toBeGreaterThan(b * 1.4); // the King in Yellow's
    expect(g).toBeGreaterThan(b * 1.25);
    expect(veinOf('shub_niggurath')).not.toEqual(veinOf('hastur'));
    expect(veinOf('nobody')).toEqual(VEINS.red);
  });
});

describe('a word at a foe', () => {
  const [w, h] = [640, 360];
  it('stands at its foe where nothing else is', () => {
    expect(calloutSpot(0.65, 0.5, 1280, 720, [])).toEqual({ x: 832, y: 360 });
  });

  it('keeps out of the corners of the vitals and the compass, also while it rises', () => {
    for (const x of [0.02, 0.2, 0.45, 0.9]) {
      const at = calloutSpot(x, 0.1, w, h, []);
      const top = at.y - CALLOUT.rises - CALLOUT.line / 2;
      if (at.x - CALLOUT.half < CORNERS.vitals.across) expect(top).toBeGreaterThanOrEqual(CORNERS.vitals.down);
      if (at.x + CALLOUT.half > w - CORNERS.compass.across) expect(top).toBeGreaterThanOrEqual(CORNERS.compass.down);
    }
  });

  it('goes under the words that were there before it', () => {
    const said: { x: number; y: number }[] = [];
    for (let i = 0; i < CALLOUT.most; i++) said.push(calloutSpot(0.45, 0.3, w, h, said));
    const downs = said.map((s) => s.y);
    for (let i = 1; i < downs.length; i++) expect(downs[i] - downs[i - 1]).toBeGreaterThanOrEqual(CALLOUT.line);
  });
});

describe('the HUD’s own scale', () => {
  const across = (w: number, h: number, setting = 1): number => {
    const box = pictureBox(w, h);
    return box.width / hudScaleFor(box.width, scaleFor(box.height, setting));
  };

  it('is the interface’s wherever its corners have room', () => {
    for (const [w, h] of [[1280, 720], [1920, 1080], [2560, 1440], [844, 390]]) {
      const box = pictureBox(w, h);
      expect(hudScaleFor(box.width, scaleFor(box.height, 1))).toBe(scaleFor(box.height, 1));
    }
  });

  it('never leaves its layout less to stand in than it needs, on a phone held upright or with the interface set large', () => {
    for (const [w, h] of [[390, 844], [667, 375], [320, 568], [960, 540]]) for (const setting of [0.75, 1, 1.5]) expect(across(w, h, setting)).toBeGreaterThanOrEqual(UI.hudAcross - 0.01);
  });
});

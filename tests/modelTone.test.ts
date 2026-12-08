/**
 * A model's recolour to its realm (2026-12-07; render/spriteTone.ts `toneOf(..., cross)`, render/models/modelViews.ts): toned from its
 * own measured colour where it has one (`meta.matter`), its hue turned the share of the way to the realm's where the two are near, and
 * crossed toward the realm's (its own colour faded, the realm's laid over it) where they are far apart, so it never lands on a third
 * hue that is neither (a green page halfway round to a lavender realm went teal one way and magenta the other). And the chunks its
 * blows throw are its measured colour while it is drawn as its model (render/creatureMatter.ts).
 */
import { describe, expect, it } from 'vitest';
import { LOOKS } from '../src/data/looks';
import { REVIEWED_MATTER } from '../src/data/reviewedLook';
import { FX } from '../src/data/tuning';
import { drawnMatter, matterColour, matterOf, modelMatter } from '../src/render/creatureMatter';
import type { Rgb } from '../src/render/palette';
import { gradeTints } from '../src/render/realmPalette';
import { arc, chromaOf, FAR_FROM, FAR_TO, OWN_FROM, PLAIN, toneOf, type Tone } from '../src/render/spriteTone';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';

/** What the shader does to the chroma of a pixel of colour `c` (shaders/spriteGrade.ts spriteGraded, its anomaly hues aside). */
const toned = (c: Rgb, t: Tone, realm: Rgb): { x: number; y: number } => {
  const [p, r] = [chromaOf(c), chromaOf(realm)];
  const l = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const k = t.fill * l / Math.max(r.length, 1e-4);
  return { x: (t.cos * p.x - t.sin * p.y) * t.boost + r.x * k, y: (t.sin * p.x + t.cos * p.y) * t.boost + r.y * k };
};
const DAGON: Rgb = [0.204, 0.225, 0.192]; // the two Tripo pages' measured colours (public/creatures/models, meta.matter)
const HYDRA: Rgb = [0.266, 0.313, 0.263];
const FORMS: Record<string, Rgb> = { father_dagon: DAGON, mother_hydra: HYDRA, ...(REVIEWED_MATTER as Record<string, Rgb>) };
const realms = Object.keys(LOOKS).map((id) => [id, gradeTints(LOOKS[id])[2] as Rgb] as const);

describe('a model toned to its realm', () => {
  it('is turned as a sprite is where its hue is near the realm\'s', () => {
    for (const [id, mid] of realms) for (const [key, form] of Object.entries(FORMS)) {
      if (Math.abs(arc(chromaOf(form).angle, chromaOf(mid).angle)) > FAR_FROM) continue;
      expect(toneOf(form, mid, FX.spriteGrade, true), `${key} in ${id}`).toEqual(toneOf(form, mid, FX.spriteGrade));
    }
  });

  it('is never turned to a third hue: where its hue is far from the realm\'s it is crossed toward it, not turned', () => {
    let far = 0;
    for (const [id, mid] of realms) for (const [key, form] of Object.entries(FORMS)) {
      const d = arc(chromaOf(form).angle, chromaOf(mid).angle);
      const t = toneOf(form, mid, FX.spriteGrade, true);
      expect(Math.abs(Math.atan2(t.sin, t.cos)), `${key} in ${id}: its turn`).toBeLessThanOrEqual(FAR_FROM * 1.03 * FX.spriteGrade); // (never past the share of a little over a quarter of the wheel: 92° at the most, where the crossing begins)
      const strength = chromaOf(form).length / Math.max(0.05, 0.2126 * form[0] + 0.7152 * form[1] + 0.0722 * form[2]);
      if (Math.abs(d) >= FAR_TO && strength >= 0.1 && strength <= OWN_FROM) { // (a hue of its own, not one held as drawn)
        far++;
        expect(Math.abs(t.sin), `${key} in ${id}`).toBeLessThan(1e-9);
        expect(t.fill, `${key} in ${id}`).toBeGreaterThan(0);
        expect(t.boost, `${key} in ${id}`).toBeLessThan(1);
      }
    }
    expect(far).toBeGreaterThan(50);
  });

  it('lands between its own hue and the realm\'s, by the short way, and nearer the realm\'s colour than it was', () => {
    for (const [id, mid] of realms) for (const [key, form] of [['father_dagon', DAGON], ['mother_hydra', HYDRA], ['ghoul', FORMS.ghoul], ['the_hound', FORMS.the_hound]] as const) {
      const [own, r] = [chromaOf(form), chromaOf(mid)];
      const got = toned(form, toneOf(form, mid, FX.spriteGrade, true), mid);
      const a = Math.atan2(got.y, got.x);
      expect(Math.abs(arc(own.angle, a)) + Math.abs(arc(a, r.angle)), `${key} in ${id}`).toBeCloseTo(Math.abs(arc(own.angle, r.angle)), 4);
      const along = (v: { x: number; y: number }): number => (v.x * r.x + v.y * r.y) / Math.max(r.length, 1e-9);
      expect(along(got), `${key} in ${id}`).toBeGreaterThan(along(own) - 1e-9);
    }
  });

  it('is put wholly in the realm\'s colour at the full share where the hues are opposite, and left as drawn at none', () => {
    const mid = realms.find(([id]) => id === 'hub')![1];
    expect(Math.abs(arc(chromaOf(DAGON).angle, chromaOf(mid).angle))).toBeGreaterThan(FAR_TO);
    const t = toneOf(DAGON, mid, 1, true);
    expect(t.boost).toBeCloseTo(0, 9);
    const got = toned(DAGON, t, mid);
    expect(arc(Math.atan2(got.y, got.x), chromaOf(mid).angle)).toBeCloseTo(0, 6);
    expect(toneOf(DAGON, mid, 0, true)).toEqual(PLAIN);
  });
});

describe('the matter a model\'s blows throw', () => {
  it('reads a measured colour from a model\'s meta, and nothing else', () => {
    expect(modelMatter({ matter: [0.204, 0.225, 0.192] })).toEqual([0.204, 0.225, 0.192]);
    for (const bad of [{}, { matter: [1, 2] }, { matter: [0.1, 'x', 0.1] }, { matter: [0.1, 0.1, 1.5] }]) expect(modelMatter(bad)).toBeUndefined();
  });

  it('is the model\'s measured colour while it is drawn as its model, else its drawing\'s', () => {
    const g = createGame();
    const id = spawnCreature(g, 'father_dagon', { x: 0, z: 0, yaw: 0 })!;
    const sprite = matterColour('creature:father_dagon')!;
    expect(matterOf(g, id)).toEqual(sprite);
    drawnMatter(g).set(id, DAGON);
    const own = matterOf(g, id)!;
    expect(own).not.toEqual(sprite);
    for (let i = 0; i < 3; i++) expect(own[i]).toBeCloseTo(DAGON[i] * 0.85 + 0.1, 9); // (lifted as a drawing's is)
    drawnMatter(g).delete(id);
    expect(matterOf(g, id)).toEqual(sprite);
    expect(drawnMatter(createGame()).size).toBe(0); // (each game its own)
  });
});

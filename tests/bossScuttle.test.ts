/**
 * The small hands that go along on the ground of themselves, on no arm (under the hem of the Crawling Chaos; docs/BOSS_MOTION.md, "The
 * feet"; until 2026-12-31 they went over the floor with him like coasters): one that lies there lies where it was laid down for as long
 * as it lies, whatever way the body goes or comes round; none is left behind by it, or goes into the floor; no two side by side are up
 * at once as it stands; and none leaps.
 */

import { describe, expect, it } from 'vitest';
import { motionOf } from '../src/data/motion/bossMotion';
import { deeds } from './lifeDeeds';
import { ADVERSARIES, living } from './lifeRig';

const SCUTTLES = ADVERSARIES.filter((id) => motionOf(id)!.scuttles);
const STAYS = 0.004; // of the height: how far one goes over the ground while it lies on it
const LEFT = 0.19; // and how far from where its clip has it it ever is (the furthest as he sets off at once from a blow)...
const FLUNG = 0.32; // ...or as the body springs aside
const LEAPS = 0.075; // how far one goes in a tick at the most, against the ground: quicker than the body, that it has to come up with
const DEEP = 0.004;

describe.runIf(SCUTTLES.length > 0)('the small hands that go along on the ground of themselves', () => {
  it.each(SCUTTLES)('of %s lie where they are laid, keep up with it, and go into no floor', (id) => {
    const l = living(id);
    const { bones, height } = l.model;
    const hands = bones.flatMap((b, i) => (l.motion.scuttles!.test(b.name) ? [i] : []));
    expect(hands.length).toBeGreaterThan(5);
    const [slid, left, leapt, deep] = [0, 1, 2, 3].map(() => ({ much: 0, where: '' }));
    const of = (worst: { much: number; where: string }, much: number, where: string): void => {
      if (much > worst.much) Object.assign(worst, { much, where });
    };
    const stepped = hands.map(() => 0);
    for (const [name, ticks] of deeds(l, id)) {
      const was = hands.map((): [x: number, z: number, high: number] | null => null);
      ticks.forEach((t, k) => hands.forEach((b, i) => {
        const [x, z, yaw] = t.place;
        const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
        const [px, py, pz] = [t.p[b * 3]!, t.p[b * 3 + 1]!, t.p[b * 3 + 2]!];
        const at = [px * c + pz * s + x, pz * c - px * s + z] as const;
        const high = (py - bones[b]!.at[1]) / height;
        const where = `${bones[b]!.name} ${name}@${k}`;
        const before = was[i];
        if (before) {
          const far = Math.hypot(at[0] - before[0], at[1] - before[1]) / height;
          const lies = Math.max(high, before[2]) < 0.001;
          of(lies ? slid! : leapt!, far, where);
          if (!lies && before[2] < 0.001) stepped[i]!++;
        }
        of(left!, Math.hypot(px - bones[b]!.at[0], pz - bones[b]!.at[2]) / height * (name === 'evade' || name === 'dodge' ? LEFT / FLUNG : 1), where);
        of(deep!, -high, where);
        was[i] = [at[0], at[1], high];
      }));
    }
    expect(slid!.much, slid!.where).toBeLessThan(STAYS);
    expect(left!.much, left!.where).toBeLessThan(LEFT);
    expect(leapt!.much, leapt!.where).toBeLessThan(LEAPS);
    expect(deep!.much, deep!.where).toBeLessThan(DEEP);
    expect(Math.min(...stepped), 'each goes').toBeGreaterThan(5);
  });

  it.each(SCUTTLES)('of %s go one here and one there as it only stands, and never side by side', (id) => {
    const l = living(id);
    const { bones, height } = l.model;
    const hands = bones.flatMap((b, i) => (l.motion.scuttles!.test(b.name) ? [i] : []));
    const ring = [...hands].sort((a, b) => Math.atan2(bones[a]!.at[0], bones[a]!.at[2]) - Math.atan2(bones[b]!.at[0], bones[b]!.at[2]));
    l.play(60);
    let any = 0;
    for (const t of l.play(900)) {
      const up = ring.map((b) => t.p[b * 3 + 1]! - bones[b]!.at[1] > 0.001 * height);
      const many = up.filter(Boolean).length;
      any += Number(many > 0);
      expect(many).toBeLessThan(3);
      expect(up.some((is, i) => is && up[(i + 1) % up.length])).toBe(false);
    }
    expect(any).toBeGreaterThan(30);
  });
});

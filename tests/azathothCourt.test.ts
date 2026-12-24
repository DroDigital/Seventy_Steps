/**
 * The court of Azathoth plays its part (2026-12-24, Phase 20d; docs/creature_models/azathoth.md, src/render/courtTime.ts): the four blows that are
 * theirs are seen to be made by them, on the frames the blows land on; and they stop when he stops everything, and when he sleeps.
 */
import { describe, expect, it } from 'vitest';
import { ATTACKS } from '../src/data/attacks';
import { ENTITIES } from '../src/data/registry';
import { beatsOf, COURT_DARK, COURT_STOPS, COURT_TEMPO, courtPose, noteOf, stampAt, tempoAt, type CourtBeat } from '../src/render/courtTime';
import { worldLayout } from '../src/world/placements';

const HZ = 60;
const still = (more: Partial<CourtBeat> = {}): CourtBeat => ({ swing: 0, phase: 0, acting: -1, over: -1, moves: [], ...more });
const during = (move: string, frame: number, more: Partial<CourtBeat> = {}): CourtBeat => still({ moves: [{ move, at: frame / HZ }], ...more });
const DEF = ENTITIES.find((d) => d.id === 'azathoth')!;
const PLAYED = worldLayout().arenas.flatMap((a) => a.house?.props ?? []).flatMap((p) => (p.set?.plays ? [p.set.plays] : []));

describe('who plays in it', () => {
  it('thirteen on the wall with a light each, four beyond, four flutes, and drums', () => {
    const many = (part: string): number[] => PLAYED.filter((p) => p.of === 'azathoth' && p.part === part).map((p) => p.n).sort((a, b) => a - b);
    expect(many('dancer')).toEqual([...Array(17).keys()]);
    expect(many('light')).toEqual([...Array(13).keys()]);
    expect(many('flute')).toEqual([0, 1, 2, 3]);
    expect(many('drum').length).toBeGreaterThanOrEqual(2);
    expect(PLAYED.every((p) => p.of === 'azathoth')).toBe(true);
  });
});

describe('the dance', () => {
  it('has a dancer for every stamp, and each is off the wall before its own and down on it as it breaks', () => {
    expect(ATTACKS.dance.marks!.count).toBe(13);
    for (let n = 0; n < 13; n++) {
      const rest = courtPose('dancer', n, still());
      const [high, down] = [courtPose('dancer', n, during('dance', stampAt(n) - 16)), courtPose('dancer', n, during('dance', stampAt(n)))];
      expect(high.up - rest.up, `dancer ${n}`).toBeGreaterThan(2);
      expect(down.up - rest.up, `dancer ${n}`).toBeCloseTo(0, 5);
      expect(down.tall, `dancer ${n}`).toBeLessThan(rest.tall - 0.2);
    }
    expect(stampAt(0)).toBeLessThan(stampAt(12));
  });

  it('is slow, and faster in each part of his fight', () => {
    expect(COURT_TEMPO).toHaveLength(DEF.bossScript!.phases.length);
    for (let i = 1; i < COURT_TEMPO.length; i++) expect(COURT_TEMPO[i]).toBeGreaterThan(COURT_TEMPO[i - 1]);
  });
});

describe('the drums and the flutes', () => {
  it('are struck as each ring of the ground boils', () => {
    const { windup, marks } = ATTACKS.drumbeat;
    for (let ringOf = 0; ringOf < marks!.rings!; ringOf++) expect(beatsOf('drumbeat')).toContain(windup + marks!.delay + marks!.stagger * ringOf);
    const struck = courtPose('drum', 0, during('drumbeat', windup + 2.4));
    expect(struck.tall).toBeLessThan(courtPose('drum', 0, still()).tall - 0.05);
  });

  it('lean in as the sound goes out of them', () => {
    for (const move of ['dirge', 'dirge_2', 'dirge_3'] as const) {
      expect(noteOf(move)).toBe(ATTACKS[move].windup);
      expect(courtPose('flute', 0, during(move, ATTACKS[move].windup)).lean).toBeGreaterThan(courtPose('flute', 0, still()).lean + 0.05);
    }
    expect(noteOf('blind_rays')).toBeUndefined();
  });
});

describe('his changes', () => {
  it('put the lights out one by one, and light them again', () => {
    const lit = (n: number, acting: number): number => courtPose('light', n, still({ phase: COURT_DARK.phase, acting })).lit;
    expect(lit(0, 0)).toBe(1);
    const half = COURT_DARK.from + 6 * COURT_DARK.each;
    expect(lit(2, half)).toBe(0);
    expect(lit(11, half)).toBe(1);
    for (let n = 0; n < 13; n++) { expect(lit(n, COURT_DARK.back - 0.1)).toBe(0); expect(lit(n, COURT_DARK.back + 0.6)).toBe(1); }
  });

  it('and stop everything for a bar, before it is all too fast', () => {
    const at = (acting: number): number => tempoAt({ phase: COURT_STOPS.phase, acting, over: -1 });
    expect(at((COURT_STOPS.from + COURT_STOPS.to) / 2)).toBe(0);
    expect(at(COURT_STOPS.to + 0.1)).toBe(COURT_TEMPO[3]);
    expect(COURT_STOPS.to * HZ).toBeLessThan(DEF.bossScript!.phases[3].settles!);
  });

  it('and when he sleeps they run down, their lights out', () => {
    expect(tempoAt({ phase: 3, acting: 9, over: 1 })).toBeLessThan(COURT_TEMPO[0]);
    expect(tempoAt({ phase: 3, acting: 9, over: 10 })).toBe(0);
    for (let n = 0; n < 13; n++) expect(courtPose('light', n, still({ over: 10 })).lit).toBe(0);
    expect(courtPose('dancer', 3, still({ over: 10 }))).toEqual(courtPose('dancer', 3, still({ over: 20 })));
  });
});

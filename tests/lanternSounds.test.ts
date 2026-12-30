import { describe, expect, it } from 'vitest';
import { LANTERN_HOOD, LANTERN_POUR } from '../src/data/lanternLook';
import { LANTERN_OIL_IDS, LANTERN_OILS } from '../src/data/lanternOils';
import { BARED, LANTERN_FRAMES, LANTERN_VOICE, OIL_SOUNDS } from '../src/data/lanternSounds';
import { PLAYER_MOVES } from '../src/data/moves';
import { SAMPLE_SETS, type SampleSetId } from '../src/data/samples';
import { SAMPLE_LEVELS } from '../src/data/sampleLevels';
import { SIM } from '../src/data/tuning';
import type { AtmAudioContext } from '../src/render/audio/atmosphereAudio';
import { flameTexture } from '../src/render/audio/hearthTexture';
import { lanternHands } from '../src/render/audio/lanternFoley';
import { createLanternVoice } from '../src/render/audio/lanternVoice';
import { LANTERN_LIFE } from '../src/render/lanternLife';
import { spawnCreature } from '../src/systems/creatures';
import { createWorldGame } from '../src/systems/game';
import { emptyLantern, fillLantern, workHood } from '../src/systems/lanternOil';
import { render } from './soundRender';

const db = (k: number): number => 20 * Math.log10(k);
const seconds = (set: SampleSetId): number => Math.max(...SAMPLE_SETS[set].files.map((f) => SAMPLE_LEVELS[`sfx/${f}`]!.sec));

/** What is heard as a move runs its frames, the frame it was heard on beside it. */
function heard(game: ReturnType<typeof createWorldGame>, move: 'pour' | 'hood'): [number, SampleSetId, number][] {
  const out: [number, SampleSetId, number][] = [];
  for (let f = 0; f < PLAYER_MOVES[move].frames; f++) lanternHands(game, move, f, f ? f - 1 : null, (set, _gain, _pan, pitch) => out.push([f, set, pitch]));
  return out;
}

describe('his hands at the lantern (2026-12-28)', () => {
  it('every oil is opened as its flask is, poured, and drips, each sound once and all of them within the move', () => {
    const g = createWorldGame({});
    for (const oil of LANTERN_OIL_IDS) {
      Object.assign(g.player.lantern, { pouring: oil, oil: null });
      g.player.lantern.flasks[oil] = 1;
      const all = heard(g, 'pour');
      expect(all.map(([, set]) => set), oil).toEqual([OIL_SOUNDS[oil].opens.set, 'oilPour', 'oilDrop', 'oilDrop', 'oilDrop']);
      expect(all[0]![2]).toBe(OIL_SOUNDS[oil].opens.pitch);
      for (const [f, set] of all) expect(f + (seconds(set) / 0.85) * SIM.hz, `${oil}: ${set}`).toBeLessThanOrEqual(PLAYER_MOVES.pour.frames + 6);
    }
  });

  it('the drops are still heard when the last flask of it is spent and nothing is chosen any more', () => {
    const g = createWorldGame({});
    Object.assign(g.player.lantern, { next: null, pouring: null, oil: 'river' });
    expect(heard(g, 'pour').some(([, set]) => set === 'oilDrop')).toBe(true);
  });

  it('with the hood down over the flame he pours to, it is heard to go up as the oil catches', () => {
    const g = createWorldGame({});
    Object.assign(g.player.lantern, { pouring: 'river', oil: null, hooded: true });
    const shutters = heard(g, 'pour').filter(([, set]) => set === 'lanternShutter');
    expect(shutters).toHaveLength(1);
    expect(shutters[0]![0]).toBe(LANTERN_FRAMES.pour.lifts);
    expect(LANTERN_FRAMES.pour.lifts).toBeLessThan(PLAYER_MOVES.pour.item!); // (then it is up, and nothing would tell that it had been down)
    expect(LANTERN_FRAMES.pour.lifts + seconds('lanternShutter') * SIM.hz).toBeGreaterThan(PLAYER_MOVES.pour.item! + LANTERN_LIFE.slides * SIM.hz);
  });

  it('the oil is heard as it is seen: out of the neck as the thread leaves it, into the tank as it lands, and each last drop', () => {
    const { pour, hood } = LANTERN_FRAMES;
    const P = LANTERN_POUR;
    expect(Math.abs(pour.glugs - P.runs[0])).toBeLessThanOrEqual(2);
    expect(Math.abs(pour.lands - (P.runs[0] + P.falls))).toBeLessThanOrEqual(2);
    expect(pour.drops[0]).toBeGreaterThan(P.runs[1] + P.falls); // (the thread has ended)
    for (const at of pour.drops) expect(P.drops.some((left) => Math.abs(left + P.falls - at) <= 1.5), `a drop lands at ${at}`).toBe(true);
    expect(pour.opens).toBeLessThan(P.caps[0]); // the flask is open before the tank is
    const shut = PLAYER_MOVES.hood.item + LANTERN_LIFE.slides * SIM.hz; // the drum has come down
    expect(hood.slides).toBeLessThanOrEqual(LANTERN_HOOD.turns[0]);
    expect(hood.slides + seconds('lanternShutter') * SIM.hz).toBeGreaterThan(shut);
    expect(heard(createWorldGame({}), 'hood').map(([, set]) => set)).toEqual(['lanternShutter']);
  });
});

describe("the lantern's voice", () => {
  it('each oil burns with a sound of its own, the golden one with none, all of them far under a footfall', () => {
    const loops = LANTERN_OIL_IDS.flatMap((id) => {
      const { burns } = OIL_SOUNDS[id];
      return burns && 'loop' in burns ? [burns.loop] : [];
    });
    expect(new Set(loops).size).toBe(loops.length);
    expect(OIL_SOUNDS.sanctuary.burns).toBeNull();
    for (const id of LANTERN_OIL_IDS) {
      const { burns } = OIL_SOUNDS[id];
      if (!burns) continue;
      const rms = 'loop' in burns ? SAMPLE_LEVELS[burns.loop]!.rms : db(LANTERN_VOICE.texture.level);
      expect(rms + db(burns.gain), id).toBeLessThan(-36); // (heard for a minute at a time: quieter than a torch two metres off, or about as loud where it is only depth)
      expect(rms + db(burns.gain), id).toBeGreaterThan(-52);
    }
  });

  it("Ibn Ghazi's powder is drawn: grains, high and dry, a loop that is at the recordings' level", () => {
    const { burns } = OIL_SOUNDS.ghazi;
    if (!burns || !('drawn' in burns)) throw new Error('it is drawn');
    const { rate, seconds: length, level } = LANTERN_VOICE.texture;
    const x = flameTexture(burns.drawn, rate, length, level);
    const rms = Math.sqrt(x.reduce((n, v) => n + v * v, 0) / x.length);
    expect(db(rms)).toBeGreaterThan(-30);
    expect(rms).toBeLessThanOrEqual(level + 1e-6);
    expect(Math.max(...x.map(Math.abs))).toBeLessThan(0.9);
    let crossings = 0;
    for (let i = 1; i < x.length; i++) if (x[i]! > 0 !== x[i - 1]! > 0) crossings++;
    expect((crossings / length) / 2, 'Hz of its middle').toBeGreaterThan(2000);
  });

  it('the cloud that lays a thing bare is heard, and is no blow', () => {
    const r = render(BARED);
    expect(r.rms + db(LANTERN_VOICE.bared.gain)).toBeGreaterThan(-42);
    expect(r.rms + db(LANTERN_VOICE.bared.gain)).toBeLessThan(-24);
    expect(r.sec).toBeLessThan(0.8);
  });

  /** The voice of a game whose sound is only written down: what was played, and which files were asked for. */
  function listening(): { g: ReturnType<typeof createWorldGame>; played: string[]; asked: string[]; run: (from: number, to: number, paused?: boolean) => void } {
    const g = createWorldGame({});
    const [played, asked]: [string[], string[]] = [[], []];
    const name = (set: unknown): string => Object.entries(SAMPLE_SETS).find(([, s]) => s === set)![0];
    const voice = createLanternVoice({
      e: { ctx: null, bed: null },
      g,
      sampler: { load: async (files: readonly string[]) => void asked.push(...files), buffer: () => null, play: (set: unknown) => (played.push(name(set)), true) },
      recipe: (key: string) => (played.push(key), true),
      recorded: (set: string) => (played.push(set), true),
    } as unknown as AtmAudioContext);
    return { g, played, asked, run: (from, to, paused = false) => { for (let s = from; s < to; s += 1 / SIM.hz) voice.update({} as never, s, {} as never, paused); } };
  }

  it('an oil is heard to catch and, burnt out, to sigh; nothing is heard in a menu', () => {
    const { g, played, run } = listening();
    run(0, 0.1);
    for (const oil of LANTERN_OIL_IDS) {
      fillLantern(g, oil);
      expect(played.pop(), oil).toBe(OIL_SOUNDS[oil].catches.set);
    }
    emptyLantern(g);
    expect(played.pop()).toBe('lanternSigh');
    run(0.1, 0.2, true);
    fillLantern(g, 'petrol');
    expect(played).toEqual([]);
  });

  it("a foe's skin is heard to sizzle in petrol's light, now and then and not at every bite; no other hurt sounds so", () => {
    const { g, played, run } = listening();
    const foe = spawnCreature(g, 'ghoul', { x: 3, z: 3, yaw: 0 })!;
    const hurt = (light: boolean): void => void g.events.emit('Hit', { attacker: g.player.id, target: foe, outcome: 'hit', damage: 2, lingering: true, ...(light && { light }) });
    run(0, 0.1);
    hurt(false);
    expect(played).toEqual([]);
    hurt(true);
    expect(played, 'the first at once').toEqual(['lanternSear']);
    const [least, most] = LANTERN_VOICE.sears.every;
    for (let s = 0.5; s < 20; s += 0.5) {
      run(s, s + 0.02);
      hurt(true);
    }
    expect(played.length).toBeGreaterThanOrEqual(Math.floor(19 / (most + 0.5)));
    expect(played.length).toBeLessThanOrEqual(Math.ceil(20 / least) + 1);
    played.length = 0;
    run(40, 40.1, true); // in a menu
    hurt(true);
    expect(played).toEqual([]);
  });

  it('it flutters as it fails, more and more often, and not while it burns well, is hooded, or is plain oil', () => {
    const { g, played, run } = listening();
    fillLantern(g, 'petrol');
    played.length = 0;
    run(0, 5);
    expect(played).toEqual([]);
    const within = (left: number, from: number): number => {
      g.player.lantern.left = left * SIM.hz;
      run(from, from + 0.1);
      played.length = 0;
      run(from + 0.1, from + 12);
      return played.filter((p) => p === 'lanternFlutter').length;
    };
    const [early, late] = [within(7.5, 10), within(0.3, 30)];
    expect(early).toBeGreaterThan(3);
    expect(late).toBeGreaterThan(early * 1.6);
    workHood(g);
    expect(within(0.3, 50)).toBe(0);
    workHood(g);
    emptyLantern(g);
    expect(within(0, 70)).toBe(0);
  });

  it("an oil's burning is fetched as its flask is taken up, and never before", () => {
    const { g, asked, run } = listening();
    run(0, 0.1);
    expect(asked).toEqual([]);
    Object.assign(g.player.lantern, { pouring: 'dothur' });
    g.ecs.c.actor.get(g.player.id)!.move = 'pour';
    run(0.1, 0.2);
    expect(asked).toEqual(['amb/lantern_dothur']);
    fillLantern(g, 'dothur');
    run(0.2, 0.4);
    expect(asked).toHaveLength(1);
  });

  it('what is slowest to load is there before the flame takes it: every oil lasts far longer than its loop', () => {
    for (const id of LANTERN_OIL_IDS) {
      const { burns } = OIL_SOUNDS[id];
      if (burns && 'loop' in burns) expect(LANTERN_OILS[id].seconds, id).toBeGreaterThan(SAMPLE_LEVELS[burns.loop]!.sec * 2);
    }
  });
});

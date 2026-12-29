import { describe, expect, it } from 'vitest';
import { HOLD_STYLES } from '../src/data/holdStyles';
import { PLAYER_MOVES, type MoveDef } from '../src/data/moves';
import { PLAYER_CLIPS } from '../src/data/player/playerClips';
import { PLAYER_JOINTS, type PlayerJoint } from '../src/data/player/playerIndex';
import { WEAPON_IDS, armedMoves } from '../src/data/weapons';
import { clipOf, clipTime, newPose, playerClip, sampleClip, type Clip } from '../src/render/playerClips';
import { WAYS_OUT } from './heldPoses';

const LOOPS = ['idle', 'ready', 'guard', 'walk', 'run', 'sprint'];
const J = PLAYER_JOINTS.length;
const RITES = ['chant', 'helm']; // the same for every weapon, and each of them his whole body: the game comes to his stance from it (playerPose.ts)
const SPIN = /roll$|death$|flung$|kickoff$/; // clips in which the whole body may turn through more than a frame's worth

const get = (id: string): Clip => {
  const c = playerClip(id);
  if (!c) throw new Error(`no clip ${id}`);
  return c;
};
const moves = WEAPON_IDS.flatMap((w) => Object.entries(armedMoves(w) as Record<string, MoveDef>).filter(([move]) => move !== 'held').map(([move, def]) => ({ w, move, def })));
const clipFor = (w: string, move: string): Clip => {
  const c = clipOf(w, move);
  if (!c) throw new Error(`no clip for ${w}'s ${move}`);
  return c;
};
const HOLDS = HOLD_STYLES.map((s) => `held.${s}`); // his fight in each grip: loops of a length of their own (playerHeld.ts)
const ids = new Set<string>([...HOLDS, 'cane.sheathe', 'cane.wary', 'take', ...WEAPON_IDS.flatMap((w) => [...LOOPS, 'kneel', 'slain'].map((l) => `${w}.${l}`)), ...moves.map(({ w, move }) => clipFor(w, move).id)]);

/** The angle between joint j's rotations in two poses (radians). */
function turn(a: Float32Array, b: Float32Array, j: number): number {
  const d = Math.abs(a[j * 4] * b[j * 4] + a[j * 4 + 1] * b[j * 4 + 1] + a[j * 4 + 2] * b[j * 4 + 2] + a[j * 4 + 3] * b[j * 4 + 3]);
  return 2 * Math.acos(Math.min(1, d));
}
const poseAt = (id: string, t: number): Float32Array => sampleClip(get(id), t, newPose()).q;
/** The joint two poses differ most at, and by how much. The lantern, which swings of itself, is not asked; a leg, which steps off with the first frame of a move, is asked half as closely (the
 *  game eases what is left within a few frames, poseBlend.ts). */
function apart(a: Float32Array, b: Float32Array, but?: PlayerJoint): { most: number; joint: PlayerJoint } {
  let [most, joint] = [0, PLAYER_JOINTS[0]];
  PLAYER_JOINTS.forEach((n, j) => {
    const t = n === 'lantern' || n === but ? 0 : turn(a, b, j) * (/^(leg|knee|foot|toe)/.test(n) ? 0.5 : 1);
    if (t > most) [most, joint] = [t, n];
  });
  return { most, joint };
}

/** The move's data as a clip has it for the game's markers. */
function dataMarks(d: MoveDef): Record<string, number> {
  const m: Record<string, number> = {};
  if (d.hit) [m.hit0, m.hit1] = d.hit.window;
  if (d.item !== undefined) m.item = d.item;
  if (d.shot) m.shot = d.shot.frame;
  if (d.volley) m.volley = d.volley.frame;
  if (d.parry) [m.parry0, m.parry1] = d.parry;
  return m;
}

describe('the investigator’s clips (tools/player, docs/PLAYER.md)', () => {
  it('has a clip for every move he can make with every weapon, and none for anything he cannot do', () => {
    expect(Object.keys(PLAYER_CLIPS).sort()).toEqual([...ids].sort());
  });

  it('decodes: a pose for every frame, every joint a unit rotation, nothing not a number', () => {
    for (const id of ids) {
      const c = get(id);
      expect((c.loop ? c.n : c.n - 1) * c.step, id).toBe(c.frames);
      for (let j = 0; j < J; j++) {
        const tr = c.tracks[j] ?? c.rest.subarray(j * 4, j * 4 + 4);
        for (let i = 0; i < tr.length; i += 4) {
          const l = Math.hypot(tr[i], tr[i + 1], tr[i + 2], tr[i + 3]);
          if (!(Number.isFinite(l) && Math.abs(l - 1) < 2e-3)) throw new Error(`${id} joint ${PLAYER_JOINTS[j]} sample ${i / 4}`);
        }
      }
      if (c.body) for (const v of c.body) if (!(Number.isFinite(v) && Math.abs(v) < 2.5)) throw new Error(`${id}: his hips`);
    }
  });

  it('is as long as its move and has the game’s markers where the data puts them', () => {
    for (const { w, move, def } of moves) {
      const c = clipFor(w, move);
      expect(c.loop, `${w}.${move}`).toBe(false);
      expect(c.frames, `${w}.${move} frames`).toBe(def.frames);
      for (const [k, v] of Object.entries(dataMarks(def))) expect(c.marks[k], `${w}.${move} ${k}`).toBe(v);
      for (let f = 0; f <= def.frames; f += 1) expect(clipTime(c, def, f), `${w}.${move} frame ${f}`).toBeCloseTo(f, 6);
    }
  });

  it('begins in his stance with that weapon, or where the blow it follows is left, and comes back to his stance', () => {
    for (const { w, move, def } of moves) {
      const c = clipFor(w, move);
      const first = sampleClip(c, 0, newPose()).q;
      const last = sampleClip(c, c.frames, newPose()).q;
      if (def.walk) {
        // laid over his stride: his arms and head by a share that comes and goes, his waist and ribs by what it turns them from where it begins, so they must end there too
        for (const n of ['body', 'torso', 'chest'] as const) expect(turn(first, last, PLAYER_JOINTS.indexOf(n)), `${c.id} ends where it began (${n})`).toBeLessThan(0.05);
        continue;
      }
      if (RITES.includes(move)) continue;
      const stance = poseAt(`${w}.ready`, 0);
      const free = w === 'axe' && (move === 'roll' || move === 'death') ? 'handL' : undefined; // he lets go of the haft as he goes down
      if (move === 'parried') { // it begins in the blow that was stopped, whichever that was
        expect(apart(last, stance).most, `${c.id} ends`).toBeLessThan(0.35);
        continue;
      }
      if ((WAYS_OUT as readonly string[]).includes(move)) { // they begin in the grip that let him go, wherever in his struggle that was (tests/playerHeld.test.ts)
        expect(apart(last, stance).most, `${c.id} ends`).toBeLessThan(0.35);
        continue;
      }
      const from = [stance, ...(move === 'guardBreak' ? [poseAt(`${w}.guard`, 0)] : []), ...moves.filter((m) => m.w === w && m.def.cancel && (m.def.combo?.light === move || m.def.combo?.heavy === move)).map((m) => sampleClip(clipFor(w, m.move), m.def.cancel!, newPose()).q)];
      const begins = from.map((q) => apart(first, q, free)).sort((a, b) => a.most - b.most)[0];
      expect(begins.most, `${c.id} begins (${begins.joint})`).toBeLessThan(move === 'roll' ? 0.95 : 0.5); // (he may be caught at anything when he rolls, and is in it at once; a hand may turn on a haft)
      if (def.hold) continue; // (he dies)
      const ends = apart(last, stance);
      expect(ends.most, `${c.id} ends (${ends.joint})`).toBeLessThan(0.35);
    }
    for (const w of WEAPON_IDS) expect(apart(poseAt(`${w}.kneel`, 0), poseAt(`${w}.idle`, 0)).most, `${w}.kneel`).toBeLessThan(0.2);
    expect(apart(poseAt('cane.sheathe', 0), poseAt('cane.ready', 0)).most).toBeLessThan(0.2);
    expect(apart(poseAt('cane.sheathe', get('cane.sheathe').frames), poseAt('cane.idle', 0)).most).toBeLessThan(0.2);
  });

  it('turns no joint more than the eye can follow in one frame, and its loops close', () => {
    const [a, b] = [newPose(), newPose()];
    for (const id of ids) {
      const c = get(id);
      for (let f = 0; f < c.frames; f++) {
        sampleClip(c, f, a);
        sampleClip(c, f + 1, b); // (a loop's last goes over into its first)
        for (let j = 0; j < J; j++) {
          if ((j === 0 || PLAYER_JOINTS[j] === 'lantern') && SPIN.test(id)) continue; // (the lantern hangs, whichever way up he is)
          const t = turn(a.q, b.q, j);
          if (t >= 1.35) throw new Error(`${id}: ${PLAYER_JOINTS[j]} turns ${t.toFixed(2)} rad at frame ${f}`);
          if (c.loop && t >= (PLAYER_JOINTS[j].startsWith('toe') ? 0.55 : 0.45)) // (toes spring straight as they leave the ground)
            throw new Error(`${id}: ${PLAYER_JOINTS[j]} jumps ${t.toFixed(2)} rad at frame ${f}`);
        }
      }
    }
  });

  it('draws the blade for what the sword-cane does with it, and hands the off-hand its thing until that is gone', () => {
    for (const [move, def] of Object.entries(armedMoves('cane') as Record<string, MoveDef>)) if (def.hit || def.parry) expect(clipFor('cane', move).drawn, move).toBe(true);
    // whole until he strikes with it, and whenever he blocks
    for (const [loop, drawn] of [['idle', false], ['wary', false], ['guard', false], ['ready', true]] as const) expect(get(`cane.${loop}`).drawn, loop).toBe(drawn);
    for (const w of WEAPON_IDS) {
      const props = (move: string): readonly string[] => clipFor(w, move).props;
      expect(props('shoot')).toEqual(['gun']);
      expect(props('reload')).toEqual(['gun']);
      expect(props('drink')).toEqual(['laudanum']);
      expect(props('inject')).toEqual(['syringe']);
      expect(props('throw')).toEqual(['flask']);
      expect(clipFor(w, 'throw').marks.props).toBeGreaterThanOrEqual(PLAYER_MOVES.throw.volley!.frame);
      expect(props('scatter')).toEqual(['powder']);
      expect(props('kindle')).toEqual(['match']);
      expect(props('chant')).toEqual(['book']);
      expect(props('coat')).toEqual(['oilcloth']);
      expect(clipFor(w, 'coat').marks.props, 'the cloth is in his hand until it has run the weapon').toBeGreaterThan(PLAYER_MOVES.coat.item!);
      expect(clipFor(w, 'helm').bare, 'both his hands are on the wheel').toBe(true);
    }
  });
});

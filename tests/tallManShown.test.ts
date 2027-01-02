/**
 * The tall man as he is seen (2027-01-02; docs/THE_TALL_MAN.md): his body out of the investigator's own, a head taller and leaner, with a grown man's hands and head, whole, and every joint where
 * its bone is; the silver key on its chain before the coat; and his acts, which go by the words that are up: everything he asks for with his hand out is asked so, and a hand that waits is put
 * back, the finger stays on the page, and the silence at one's ear lasts two seconds (data/tallManActs.ts, render/tallManBody.ts, tallManFigure.ts, tallManShown.ts, personActs/tallMan.ts).
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { THE_NAME, THE_OATH, THE_THRONE } from '../src/data/asks/tallManSteps';
import { COURTESIES, QUITE_RIGHT } from '../src/data/tallMan';
import { hisActOf } from '../src/data/tallManActs';
import { HIS_EAR } from '../src/data/tallManTuning';
import { SIM } from '../src/data/tuning';
import { createActorViews } from '../src/render/actorViews';
import { CLAIM_QUIET, createClaimQuiet } from '../src/render/claimQuiet';
import { bodyModel, loadFigureModels } from '../src/render/figureModels';
import { buildFigure, type Figure } from '../src/render/figures';
import { HIS } from '../src/render/personActs/hisCue';
import { knucklesOf } from '../src/render/personActs/limbs';
import { jointOf, BODY_JOINTS } from '../src/render/playerFrame';
import { HIS_CUT, tallManModel } from '../src/render/tallManBody';
import { hisThings } from '../src/render/tallManFigure';
import { createWorldGame } from '../src/systems/game';
import { claim } from '../src/systems/outsideness';
import { tallManSystem } from '../src/systems/tallMan';
import { HE_SPOKE } from '../src/data/outsideKeys';
import { hillBook, hillSpot } from '../src/world/tallManAt';
import { goTo, sendAway } from './worldHelpers';

const DT = 1 / SIM.hz;

beforeAll(async () => {
  vi.stubGlobal('fetch', async (u: string) => new Response(Uint8Array.from(readFileSync(new URL(`../public/${u.replace(/^\//, '')}`, import.meta.url))).buffer));
  await loadFigureModels(['investigator']);
  vi.unstubAllGlobals();
});

describe('his body', () => {
  it('is the investigator\'s own coat, a head taller and leaner, with every joint where its bone is', () => {
    const [own, him] = [buildFigure('player'), buildFigure('npc:tall_man')];
    for (const f of [own, him]) f.root.updateMatrixWorld(true);
    const at = (f: Figure, n: (typeof BODY_JOINTS)[number]): THREE.Vector3 => jointOf(f, n)!.getWorldPosition(new THREE.Vector3());
    const tall = at(him, 'head').y / at(own, 'head').y;
    expect(tall).toBeGreaterThan(1.07);
    expect(tall).toBeLessThan(1.14);
    const wide = (f: Figure): number => at(f, 'armL').distanceTo(at(f, 'armR'));
    expect(wide(him) / wide(own)).toBeLessThan(tall); // (leaner, for how tall he is)
    expect(HIS_CUT.tall * HIS_CUT.small).toBeCloseTo(1.02, 1); // (his head and hands are a grown man's)
    expect(him.skin).toBeDefined();
    expect(him.skin!.hands).toBeDefined();
  });

  it('is whole: nothing in it is out of number, and every vertex hangs on bones that are there', () => {
    const model = tallManModel(bodyModel('investigator')!);
    for (const lod of model.lods) {
      expect([...lod.pos].every(Number.isFinite)).toBe(true);
      expect([...lod.bones].every((b) => b < model.bones.length)).toBe(true);
      expect(lod.index.reduce((a, b) => Math.max(a, b), 0)).toBeLessThan(lod.verts);
      for (let v = 0; v < lod.verts; v++) {
        const sum = [0, 1, 2, 3].reduce((n, i) => n + lod.weights[v * 4 + i]!, 0);
        if (sum < 250 || sum > 260) throw new Error(`vertex ${v}: its bones carry ${sum} of 255`);
      }
    }
  });

  it('has the silver key before his coat, and not in it', () => {
    const him = buildFigure('npc:tall_man');
    him.root.updateMatrixWorld(true);
    const things = hisThings(him)!;
    const at = him.root.worldToLocal(things.key.getWorldPosition(new THREE.Vector3()));
    expect(at.y).toBeGreaterThan(1.1);
    expect(at.y).toBeLessThan(1.45);
    expect(at.z).toBeGreaterThan(0.1);
    expect(at.z).toBeLessThan(0.3);
  });
});

describe('what he does with what he says', () => {
  it('holds out his hand with everything he would like, bows to what he is told, and by an inch to a no', () => {
    for (const [land, c] of Object.entries(COURTESIES)) {
      expect(hisActOf(c.wants), land).toBe('offers');
      expect(hisActOf(c.said), land).toBe('thanks');
      for (const l of c.no ? [c.no.then] : QUITE_RIGHT) expect(hisActOf(l), land).toBe('declined');
    }
  });
  it('points for the first step, bends to one\'s ear for the second, and has one thing that is seen for every line of them that is', () => {
    const first = (q: typeof THE_OATH): string => q.replies.find((r) => r.step !== undefined)!.then[0]!;
    expect([THE_OATH, THE_NAME, THE_THRONE].map((q) => hisActOf(first(q)))).toEqual(['points', 'ear', 'offers']);
  });
});

/** He stands on the hill, and one stands before him and talks with him. */
function onTheHill() {
  const g = createWorldGame({});
  claim(g);
  g.overworld!.told.add(HE_SPOKE);
  const spot = hillSpot(g.world)!;
  sendAway(g);
  goTo(g, spot.x + 40 * Math.sin(spot.yaw), spot.z + 40 * Math.cos(spot.yaw), spot.yaw); // (he comes behind one's back)
  for (let i = 0; i < 200; i++) (g.frame++, tallManSystem(g));
  const [him] = [...g.ecs.c.npc].find(([, id]) => id === 'tall_man') ?? [];
  if (him === undefined) throw new Error('he is not there');
  const d = 1.9;
  goTo(g, spot.x + d * Math.sin(spot.yaw + 2), spot.z + d * Math.cos(spot.yaw + 2), spot.yaw + 2 + Math.PI);
  const views = createActorViews(new THREE.Scene(), g);
  const quiet = createClaimQuiet(g);
  let time = 0;
  const live = (seconds: number, each?: (f: Figure) => void): void => {
    for (let i = 0; i < seconds * SIM.hz; i++) {
      g.frame++;
      tallManSystem(g);
      views.update(1, (time += DT));
      quiet.update(time);
      const f = [...views.figures()].find(([id]) => id === him)?.[1];
      if (f && each) each(f);
    }
  };
  live(1);
  g.player.listening = him;
  live(2);
  return { g, him, live };
}
const line = (g: ReturnType<typeof onTheHill>['g'], text: string): void => g.events.emit('LineUp', { npc: 'tall_man', text } as never);

describe('in the world', { timeout: 120_000 }, () => {
  it('his hand stays out until he is answered, and goes back with a bow when one says no', () => {
    const { g, live } = onTheHill();
    const c = COURTESIES.hub!;
    let out = 0;
    const reach = (f: Figure): void => {
      const k = knucklesOf(f, 'R');
      out = Math.hypot(k.x, k.z);
    };
    live(0.2, reach);
    const folded = out;
    line(g, c.wants);
    live(12, reach);
    expect(HIS.is).toBe('offers');
    expect(out).toBeGreaterThan(folded + 0.12);
    line(g, QUITE_RIGHT[0]!);
    live(3.5, reach);
    expect(out).toBeLessThan(folded + 0.05);
  });

  it('he points at the page with the whole arm, and his arm stays there', () => {
    const { g, live } = onTheHill();
    line(g, THE_OATH.replies.find((r) => r.step)!.then[0]!);
    const book = hillBook()!;
    const off: number[] = [];
    live(9, (f) => {
      const [hand, arm] = [f.root.localToWorld(knucklesOf(f, 'R')), f.armR.getWorldPosition(new THREE.Vector3())];
      const to = new THREE.Vector3(book.x, g.world.ground(book.x, book.z) + 0.8, book.z).sub(arm).normalize();
      off.push(hand.clone().sub(arm).normalize().angleTo(to));
    });
    expect(Math.max(...off.slice(3 * SIM.hz))).toBeLessThan(0.2);
  });

  it('he comes a step nearer to say the name, touches nobody, and for two seconds there is no sound', () => {
    const { g, him, live } = onTheHill();
    const [me, his] = [g.ecs.c.transform.get(g.player.id)!, g.ecs.c.transform.get(him)!];
    g.events.emit('Signed', { n: 2 } as never);
    line(g, THE_NAME.replies.find((r) => r.step)!.then[0]!);
    let [nearest, silent] = [Infinity, 0];
    live(10, (f) => {
      const head = f.head.getWorldPosition(new THREE.Vector3());
      nearest = Math.min(nearest, Math.hypot(head.x - me.pos.x, head.z - me.pos.z));
      if (CLAIM_QUIET.far < 0.02 && CLAIM_QUIET.lamp < 0.02) silent += DT;
    });
    expect(Math.hypot(his.pos.x - me.pos.x, his.pos.z - me.pos.z)).toBeCloseTo(HIS_EAR.stands, 1);
    expect(nearest).toBeLessThan(0.62);
    expect(nearest).toBeGreaterThan(0.22);
    expect(silent).toBeGreaterThan(1.5);
    expect(silent).toBeLessThan(2.5);
    expect(CLAIM_QUIET.far).toBe(1);
  });
});

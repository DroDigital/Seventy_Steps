import { describe, expect, it } from 'vitest';
import { useDevice } from '../src/core/device';
import { createRumbler, mixAt, pulseAt } from '../src/core/rumble';
import { RUMBLE } from '../src/data/rumble';
import { createRumbleFx, groundShare } from '../src/render/rumbleFx';
import { place, scriptedGame } from './helpers';

type Sent = [number, number, number];
const recorder = (): { sent: Sent[]; send: (s: number, w: number, ms: number) => void } => {
  const sent: Sent[] = [];
  return { sent, send: (s, w, ms) => void sent.push([s, w, ms]) };
};

describe('the controller rumble (2026-11-03)', () => {
  it('a pulse fades to nothing over its length and is silent outside it', () => {
    const p = { strong: 1, weak: 0.5, ms: 100, at: 0 };
    expect(pulseAt(p, -1)).toEqual([0, 0]);
    expect(pulseAt(p, 0)).toEqual([1, 0.5]);
    expect(pulseAt(p, 50)[0]).toBeCloseTo(0.5);
    expect(pulseAt(p, 100)).toEqual([0, 0]);
    expect(pulseAt({ ...p, fade: 0 }, 99)).toEqual([1, 0.5]); // held flat
  });

  it('pulses mix by the strongest of each motor, never past 1', () => {
    expect(mixAt([{ strong: 0.9, weak: 0.1, ms: 100, at: 0, fade: 0 }, { strong: 0.2, weak: 0.8, ms: 100, at: 0, fade: 0 }], 10)).toEqual([0.9, 0.8]);
  });

  it('sends when the pair changes, again before a send runs out, and stops the motors when it ends', () => {
    const { sent, send } = recorder();
    const r = createRumbler(send);
    r.add({ strong: 0.6, weak: 0.4, ms: 300, fade: 0 }, 0);
    r.update(0, 1);
    expect(sent).toEqual([[0.6, 0.4, RUMBLE.hold]]);
    r.update(16, 1); // unchanged and recently sent: nothing
    expect(sent.length).toBe(1);
    r.update(RUMBLE.every + 1, 1); // held: sent again before the last runs out
    expect(sent.length).toBe(2);
    expect(RUMBLE.every).toBeLessThan(RUMBLE.hold);
    r.update(400, 1);
    expect(sent.at(-1)).toEqual([0, 0, 0]);
    r.update(500, 1); // silent and already stopped: nothing more
    expect(sent.length).toBe(3);
  });

  it('the setting scales it, and at 0 nothing is driven', () => {
    const { sent, send } = recorder();
    const r = createRumbler(send);
    r.add({ strong: 0.8, weak: 0.4, ms: 300, fade: 0 }, 0);
    r.update(0, 0.5);
    expect(sent[0]![0]).toBeCloseTo(0.4);
    const quiet = recorder();
    const q = createRumbler(quiet.send);
    q.add({ strong: 0.8, weak: 0.4, ms: 300 }, 0);
    q.update(0, 0);
    expect(quiet.sent).toEqual([]);
  });

  it('the ground rolls by its distance', () => {
    expect(groundShare(0)).toBe(1);
    expect(groundShare(RUMBLE.far)).toBe(0);
    expect(groundShare((RUMBLE.near + RUMBLE.far) / 2)).toBeCloseTo(0.5);
  });

  it("a mount's wheel over a log is felt, harder the harder it struck (2026-12-23)", () => {
    const { g } = scriptedGame();
    const jolt = (force: number): number => {
      const { sent, send } = recorder();
      const fx = createRumbleFx(g, () => 0, createRumbler(send));
      useDevice('pad');
      g.events.emit('MountJolt', { at: { x: 0, y: 0, z: 0 }, force, ahead: 1, side: 1 });
      fx.update(1, false);
      const felt = sent.at(-1)?.[0] ?? 0;
      fx.dispose();
      useDevice('keys');
      return felt;
    };
    expect(jolt(0.1)).toBeGreaterThan(0);
    expect(jolt(1)).toBeGreaterThan(jolt(0.1) * 1.5);
  });

  it('his heart under what stirs in the night sky is felt stroke by stroke, and the hands are still with the frame in which it stops (2027-01-02)', () => {
    const { g } = scriptedGame();
    let t = 0;
    const { sent, send } = recorder();
    const fx = createRumbleFx(g, () => t, createRumbler(send));
    const frame = (beats?: number): number => {
      t += 1000 / 60;
      fx.update(1, false, beats);
      return sent.at(-1)?.[0] ?? 0;
    };
    useDevice('pad');
    expect(frame()).toBe(0);
    const [faint, half, full] = [frame(0.05), frame(0.5), frame(1)];
    expect(faint).toBeGreaterThan(0.04);
    expect(half).toBeGreaterThan(faint * 2);
    expect(full).toBeCloseTo(RUMBLE.sky.most);
    expect(sent.every(([, weak]) => weak === 0)).toBe(true); // (a thud, and no buzz)
    for (let i = 0; i < 5; i++) frame(0);
    expect(sent.at(-1)).toEqual([0, 0, 0]);
    expect(t).toBeLessThan(200);
    fx.dispose();
    useDevice('keys');
  });

  it('a wound taken is felt with a pad in hand, harder the deeper, and not at all on the keyboard', () => {
    const { g, player, deepOne } = scriptedGame();
    place(g, player, 0, 0, 0);
    let t = 0;
    const { sent, send } = recorder();
    const fx = createRumbleFx(g, () => t, createRumbler(send));
    useDevice('keys');
    g.events.emit('Hit', { attacker: deepOne, target: player, outcome: 'hit', damage: 10 });
    fx.update(1, false);
    expect(sent).toEqual([]);
    useDevice('pad');
    g.events.emit('Hit', { attacker: deepOne, target: player, outcome: 'hit', damage: 5 });
    fx.update(1, false);
    const graze = sent.at(-1)![0];
    t = 1000;
    fx.update(1, false);
    g.events.emit('Hit', { attacker: deepOne, target: player, outcome: 'hit', damage: 80 });
    fx.update(1, false);
    expect(sent.at(-1)![0]).toBeGreaterThan(graze);
    fx.update(1, true); // a pause stops the motors
    expect(sent.at(-1)).toEqual([0, 0, 0]);
    useDevice('keys');
  });
});

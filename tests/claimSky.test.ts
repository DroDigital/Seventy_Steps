import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLAIM_LOOKS, claimNow, sungAt, type ClaimNow } from '../src/data/claimCourse';
import { CLAIM_AGAIN, CLAIM_REST, claimAgainAt, claimRestAt, nearFor } from '../src/data/claimNights';
import { CLAIM, CLAIM_BEATS, course } from '../src/data/claimScene';
import { NOTES, STOPS } from '../src/data/claimSong';
import { lookOf } from '../src/data/looks';
import { claimBody, NODE, pose, TIP } from '../src/render/claimBody';
import { CLAIM_NOW, claimLook, claimMist } from '../src/render/claimLook';
import { bareOf, claimFrame, claimWay, createClaimSky, finestOf } from '../src/render/claimSky';
import { CLAIM_AIR_GLSL } from '../src/render/shaders/claimAir';
import { CLAIM_LINES_FRAG, CLAIM_LINES_VERT, CLAIM_POINT_FRAG, CLAIM_TIPS_FRAG, CLAIM_TIPS_VERT, CLAIM_VEIL_FRAG } from '../src/render/shaders/claimLines';
import { SKY_FRAG } from '../src/render/shaders/sky';

const SHARES = ['shown', 'hush', 'taut', 'open', 'close', 'solid', 'hides', 'thread', 'veil', 'few', 'beating', 'change', 'shafts', 'still', 'clears', 'lies', 'other', 'turns'] as const;
/** Every number of it by its name, those in lists too. */
function numbers(s: ClaimNow): Record<string, number> {
  const all: Record<string, number> = {};
  const walk = (name: string, v: unknown): void => {
    if (typeof v === 'number') all[name] = v;
    else if (Array.isArray(v)) v.forEach((x, i) => walk(`${name} ${i}`, x));
  };
  for (const [k, v] of Object.entries(s)) if (k !== 'sung') walk(k, v); // (a note comes when it is sung)
  return all;
}
afterEach(() => { CLAIM_NOW.state = null; });

describe('the scene of the thing in the night sky, second by second (docs/OUTSIDENESS.md 4.3)', () => {
  it('keeps its beats in order and within its seventy-five seconds', () => {
    const at = Object.values(CLAIM_BEATS);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(at.at(-1)).toBe(CLAIM.seconds);
    expect(CLAIM_BEATS.stops).toBe(STOPS);
  });

  it.each([false, true])('holds every share within its bounds, and nothing of it ever jumps (reduced motion: %s)', (still) => {
    // how much each may go in a sixtieth of a second: a tenth of all it ever goes, but for the light that runs out and back again while there is none of it to be seen
    const list = Array.from({ length: 77 * 60 }, (_, i) => numbers(claimNow(i / 60 - 1, still)));
    for (const s of list) for (const k of SHARES) expect(s[k]! >= 0 && s[k]! <= 1 + 1e-9, k).toBe(true);
    for (const k of Object.keys(list[0]!)) {
      const values = list.map((s) => s[k]!);
      const span = Math.max(...values) - Math.min(...values);
      for (let i = 1; i < values.length; i++) {
        const t = i / 60 - 1;
        if ((k === 'front' || k === 'tips') && t > 59.2 && t < 59.8) continue;
        expect(Math.abs(values[i]! - values[i - 1]!), `${k} at ${t.toFixed(2)}`).toBeLessThanOrEqual(span * 0.1 + 1e-9);
      }
    }
  });

  it('leaves the night as it was before it and after it', () => {
    for (const t of [0, CLAIM.seconds]) {
      const s = claimNow(t);
      expect(s).toMatchObject({ shown: 0, still: 0, clears: 0, lies: 0, turns: 0, lights: 1, behind: [1, 1, 1] });
      expect([s.air, s.wider, s.cloud].flatMap((pair) => pair[s.change]!).filter((x) => x > 0.006), `${t} s`).toEqual([]); // (of a pair, the first is before the change and the second after it)
      expect(claimLook(lookOf('arkham'), s.looks)).toBe(lookOf('arkham'));
    }
  });

  it('comes down in gold: a star\'s light first, then lines, and a body before it turns', () => {
    for (let t = 20; t < 41; t += 0.5) {
      const [a, b] = [claimNow(t), claimNow(t + 0.5)];
      expect(b.near >= a.near && b.open >= a.open && b.swell >= a.swell && b.solid >= a.solid, String(t)).toBe(true);
      expect(a.change, String(t)).toBe(0);
      expect(a.looks[2], String(t)).toBe(0);
    }
  });

  it('lets the red creep in over more than five seconds', () => {
    const first = (k: number): number => { let t = 40; while (claimNow(t).change < k) t += 0.05; return t; };
    expect(first(0.95) - first(0.05)).toBeGreaterThan(5);
  });

  it('stands still a second when they stop, and then draws taut, thins and is gone, and only then are there stars again', () => {
    expect(claimNow(55.2).clock - claimNow(54.4).clock).toBeLessThan(0.05);
    for (let t = 55.2; t < 59; t += 0.2) {
      const [a, b] = [claimNow(t), claimNow(t + 0.2)];
      expect(b.swell <= a.swell && b.fine <= a.fine + 1e-9 && b.taut >= a.taut, t.toFixed(1)).toBe(true);
    }
    expect(claimNow(59.3)).toMatchObject({ lines: 0, tips: 0 });
    expect(claimNow(59.3).point).toEqual(expect.arrayContaining([expect.any(Number)]));
    expect(Math.max(...claimNow(58.3).point)).toBe(0);
    for (let t = 60; t < 75; t += 0.5) expect(claimNow(t).front, String(t)).toBeGreaterThan(200); // (its lines never come back)
  });

  it('with reduced motion moves at a third of its pace, does not roll or turn over, and leaves the shadows where they are', () => {
    expect(claimNow(30, true).clock).toBeCloseTo(claimNow(30).clock / 3, 6);
    for (const t of [20, 40, 47, 52, 65]) expect(claimNow(t, true), String(t)).toMatchObject({ roll: 0, drag: 0, turns: 0 });
    expect(Math.abs(claimNow(51.5).roll)).toBeGreaterThan(0.1);
  });

  it('lights the stars with every note that is sung, and the point when it has come there', () => {
    for (const n of NOTES) {
      const [far, voice, light, stars] = sungAt(n.at + 0.2).filter(([, , l]) => l > 0).at(-1)!;
      expect(voice).toBe(n.overtone - 8);
      expect([light, stars]).toEqual([1, 1]);
      expect(far).toBeGreaterThan(250);
    }
    expect(sungAt(0).every(([, , light, stars]) => light === 0 && stars === 0)).toBe(true);
    expect(sungAt(200)).toHaveLength(5);
  });

  it('leads a value through its keys without passing any of them', () => {
    const keys = [[0, 0], [1, 1], [2, 1], [4, 0.2]] as const;
    for (const [t, v] of keys) expect(course(keys, t)).toBeCloseTo(v, 9);
    for (let t = -1; t < 5; t += 0.01) expect(course(keys, t) >= 0 && course(keys, t) <= 1 + 1e-9).toBe(true);
  });
});

describe('what stays of it (docs/OUTSIDENESS.md 4.4)', () => {
  it('stands in the last part of the night and nowhere else, and grows with him until it is gone', () => {
    for (const p of [0, 0.2, 0.5, 0.65, 0.999]) expect(claimRestAt(p, 2)!.shown, String(p)).toBeLessThan(0.01);
    expect(claimRestAt(0.8, 2)!.shown).toBe(1);
    const near = [1, 2, 3, 4].map((s) => claimRestAt(0.8, s)!.near);
    expect([...near].sort((a, b) => a - b)).toEqual(near);
    expect(claimRestAt(0.8, 5)).toBeNull();
    expect(claimRestAt(0.75, 1, true)!.near).toBe(nearFor((CLAIM_REST.first / 2) * (Math.PI / 180)));
  });

  it('is as wide as it is said to be, measured in its own body', () => {
    const body = claimBody();
    const wide = (stage: number): number => {
      const s = claimRestAt(0.8, stage)!;
      const { nodes } = pose(body, { time: 40, open: s.open, near: s.near, close: s.close, swell: s.swell, taut: s.taut, drag: s.drag, finest: finestOf(s) });
      const far = Array.from({ length: nodes }, (_, i) => Math.atan2(Math.hypot(body.drawn[i * NODE]!, body.drawn[i * NODE + 1]!), body.drawn[i * NODE + 2]!)).sort((a, b) => a - b);
      return (far[Math.floor(far.length * 0.9)]! * 2 * 180) / Math.PI;
    };
    [2, 4, 7, 12].forEach((across, i) => expect(wide(i + 1) / across, `stage ${i + 1}`).toSatisfy((k: number) => k > 0.6 && k < 1.5));
  });

  it.each(['seal', 'step'] as const)('comes near out of what stands there, sings, and goes back into it (%s)', (what) => {
    const rest = claimRestAt(0.8, 2)!;
    const { seconds, lines } = CLAIM_AGAIN[what];
    for (const t of [0, seconds]) expect(numbers(claimAgainAt(t, rest, what))).toEqual(numbers(rest));
    const mid = claimAgainAt(seconds / 2, rest, what);
    expect(mid.near).toBeGreaterThan(rest.near * 0.2);
    expect(mid).toMatchObject({ tips: 1, few: 1 });
    const sung = new Set<number>();
    for (let t = 0; t < seconds; t += 0.05) for (const [, voice, light] of claimAgainAt(t, rest, what).sung) if (light > 0.5) sung.add(voice + 8);
    expect([...sung].sort()).toEqual([...new Set<number>(lines.flat())].sort());
    let was = numbers(rest);
    for (let t = 0; t <= seconds; t += 1 / 60) {
      const now = numbers(claimAgainAt(t, rest, what));
      for (const k of ['shown', 'hush', 'fine', 'lines', 'tips', 'swell']) expect(Math.abs(now[k]! - was[k]!), `${k} at ${t.toFixed(2)}`).toBeLessThan(0.05);
      was = now;
    }
  });
});

describe('how it is drawn (render/claimSky.ts)', () => {
  const fake = (): THREE.WebGLRenderer & { render: ReturnType<typeof vi.fn> } => {
    let target: unknown = null;
    return {
      autoClear: true, getRenderTarget: () => target, setRenderTarget: (t: unknown) => { target = t; }, getDrawingBufferSize: (v: THREE.Vector2) => v.set(640, 360), render: vi.fn(), clear: vi.fn(),
      getClearAlpha: () => 1, getClearColor: (c: THREE.Color) => c.set(0x123456), setClearColor: vi.fn(), getActiveCubeFace: () => 0, getActiveMipmapLevel: () => 0,
    } as unknown as THREE.WebGLRenderer & { render: ReturnType<typeof vi.fn> };
  };
  const eye = (pitch = CLAIM.elevation): THREE.PerspectiveCamera => {
    const c = new THREE.PerspectiveCamera(66, 640 / 360, 0.1, 500);
    c.position.set(30, 4, -70);
    c.lookAt(claimWay(CLAIM.bearing, pitch).multiplyScalar(10).add(c.position));
    c.updateMatrixWorld();
    return c;
  };
  /** A sky it hangs in, drawn once by a lens. */
  const sky = (claim: ReturnType<typeof createClaimSky>): ((r: THREE.WebGLRenderer, c: THREE.Camera) => void) => {
    const mesh = new THREE.Mesh();
    claim.hang(mesh);
    return (r, c) => mesh.onBeforeRender(r, null as never, c, null as never, null as never, null as never);
  };

  it('lies about its bearing: its middle is straight ahead, up is up and right is right', () => {
    const m = claimFrame(CLAIM.bearing, CLAIM.elevation);
    const near = (v: THREE.Vector3, to: [number, number, number]): void => v.toArray().forEach((x, i) => expect(x).toBeCloseTo(to[i]!, 6));
    near(claimWay(CLAIM.bearing, CLAIM.elevation).applyMatrix3(m), [0, 0, 1]);
    expect(claimWay(CLAIM.bearing, CLAIM.elevation + 0.1).applyMatrix3(m).y).toBeGreaterThan(0.09);
    expect(claimWay(CLAIM.bearing - 0.1, CLAIM.elevation).applyMatrix3(m).x).toBeGreaterThan(0.05); // (turning right lessens a yaw)
  });

  it('is drawn for every lens that draws the sky, as large as its picture, and everything it touched is put back', () => {
    const claim = createClaimSky();
    const draw = sky(claim);
    const r = fake();
    draw(r, eye());
    expect(r.render).not.toHaveBeenCalled(); // (it is not there)
    claim.update(claimNow(30));
    draw(r, eye());
    expect(r.render).toHaveBeenCalledTimes(1);
    expect(claim.uniforms.uClaim!.value.toArray()).toEqual([1, claimNow(30).hush, 1 / 640, 1 / 360]);
    const water = new THREE.WebGLRenderTarget(320, 180);
    r.setRenderTarget(water);
    draw(r, eye());
    expect(claim.uniforms.uClaim!.value.toArray().slice(2)).toEqual([1 / 320, 1 / 180]);
    expect((claim.uniforms.tClaim!.value as THREE.Texture).image).toMatchObject({ width: 320, height: 180 });
    expect(r.getRenderTarget()).toBe(water);
    expect(r.autoClear).toBe(true);
    claim.update(null);
    draw(r, eye());
    expect(r.render).toHaveBeenCalledTimes(2);
    expect([claim.open, claim.uniforms.uClaim!.value.x, CLAIM_NOW.state]).toEqual([0, 0, null]);
  });

  it('stands about its point in every lens: where the point is in the picture, there its shafts come from', () => {
    const claim = createClaimSky();
    const draw = sky(claim);
    claim.update(claimNow(46));
    const at = claim.uniforms.uClaimAt!.value as THREE.Vector3;
    draw(fake(), eye());
    expect([at.x, at.y]).toEqual([expect.closeTo(0.5, 4), expect.closeTo(0.5, 4)]);
    expect(at.z).toBeGreaterThan(0.5);
    draw(fake(), eye(CLAIM.elevation - 0.3));
    expect(at.x).toBeCloseTo(0.5, 4);
    expect(at.y).toBeGreaterThan(0.6); // (looked at from below, it is higher in the picture)
    const away = eye();
    away.lookAt(claimWay(CLAIM.bearing, CLAIM.elevation).multiplyScalar(-10).add(away.position));
    away.updateMatrixWorld();
    draw(fake(), away);
    expect(at.z).toBe(0); // (behind the lens: no shaft runs through the picture from nowhere)
  });

  it('costs nothing in later nights where it is not looked at', () => {
    const claim = createClaimSky();
    const draw = sky(claim);
    const rest = claimRestAt(0.8, 2)!;
    expect(bareOf(rest)).toBe(true);
    expect(bareOf(claimNow(30))).toBe(false);
    claim.update(rest);
    const r = fake();
    draw(r, eye(rest.elevation));
    expect(r.render).toHaveBeenCalledTimes(1);
    draw(r, eye(-0.9)); // (the ground before him)
    expect(r.render).toHaveBeenCalledTimes(1);
    expect(claim.uniforms.uClaim!.value.x).toBe(0);
  });

  it('lays no more of its body than is to be seen, and all of it when it is near', () => {
    const body = claimBody();
    const lay = (s: ClaimNow): { nodes: number; tips: number } => pose(body, { time: s.clock, open: s.open, near: s.near, close: s.close, swell: s.swell, taut: s.taut, drag: s.drag, finest: finestOf(s) });
    const all = lay(claimNow(40));
    expect(all.tips).toBe(body.tips.length / TIP);
    expect(all.nodes).toBe(body.drawn.length / NODE - 1);
    const few = lay(claimRestAt(0.8, 1)!);
    expect(few.nodes).toBeLessThan(all.nodes / 3);
    expect(body.drawn[few.nodes * NODE + 8]).toBe(-1); // (the last line ends)
    for (const t of [3, 20, 40, 53, 58]) { lay(claimNow(t)); expect(body.drawn.every(Number.isFinite), String(t)).toBe(true); }
  });
});

describe('what the picture does while it is there (render/claimLook.ts)', () => {
  it('leaves a land its own lamps, and is the land\'s own look when it is gone', () => {
    const land = lookOf('arkham');
    expect(claimLook(land, [0, 0, 0, 0, 0])).toBe(land);
    expect(claimLook(land, [1, 1, 1, 1, 1])).toBe(land);
    const gold = claimLook(land, [1, 0, 0, 0, 0]);
    expect(gold).toMatchObject({ lamp: land.lamp, pane: land.pane, lens: land.lens, glow: land.glow });
    expect([gold.horizon, gold.zenith, gold.tones]).toEqual([CLAIM_LOOKS[0]!.horizon, CLAIM_LOOKS[0]!.zenith, CLAIM_LOOKS[0]!.tones]);
    expect(claimMist(land.mist, [1, 1, 0, 0, 0])).toEqual(CLAIM_LOOKS[1]!.mist);
  });

  it('has colours that are the tale\'s: no green, no purple for a leading hue, and no red an anomaly would have', () => {
    const named: [string, readonly (readonly number[])[]][] = [0, 14, 20, 30, 41, 44, 48, 52, 57, 61, 64.5, 69, 73].map((t) => {
      const s = claimNow(t);
      return [`at ${t}`, [s.far, s.out, s.rim, s.vein, s.glow, s.point, ...s.air, ...s.wider, s.low, ...s.cloud]];
    });
    for (const stage of [1, 2, 3, 4]) { const s = claimRestAt(0.8, stage)!; named.push([`stage ${stage}`, [s.far, s.out, s.rim, s.point]]); }
    for (const [name, list] of named) for (const [r, g, b] of list as [number, number, number][]) {
      expect(g <= Math.max(r, b) + 0.011, `${name}: ${[r, g, b]}`).toBe(true); // (a hair's breadth of green in a star's white)
      if (r > 0.25 && g < 0.3 * r) expect(b - g, `${name}: ${[r, g, b]}`).toBeLessThanOrEqual(r * 0.13); // shaders/post.ts isolate(): a red with much blue is an anomaly's magenta
      if (r > 0.6 && g < 0.25 && b < 0.3) expect(r <= CLAIM.most[0] + 1e-9, `${name}: ${[r, g, b]}`).toBe(true);
    }
  });
});

describe('its shaders', () => {
  it('lie between the stars and the clouds of the one sky, and never over it', () => {
    expect(SKY_FRAG).toContain('col = claimedNight(col, clouds, d,');
    expect(SKY_FRAG.indexOf('claimedNight(col, clouds')).toBeGreaterThan(SKY_FRAG.lastIndexOf('dimmed'));
    expect(SKY_FRAG.trimEnd()).toMatch(/gl_FragColor = vec4\(mix\(uFogColor, col, uOpen\), 1\.0\);\s*\}$/);
  });

  it('are told everything they ask for, and nothing twice', () => {
    const claim = createClaimSky();
    const asked = [...CLAIM_AIR_GLSL.matchAll(/uniform \w+ (\w+)/g), ...SKY_FRAG.matchAll(/uniform \w+ (uClaimKeeps)/g)].map((m) => m[1]!); // (that one is asked for by the sky's own stars, before the thing's part of the text)
    expect([...new Set(asked)].sort()).toEqual(Object.keys(claim.uniforms).sort());
    expect(SKY_FRAG.match(/uniform vec2 uClaimKeeps;/g)).toHaveLength(1);
    const own = [CLAIM_LINES_VERT, CLAIM_LINES_FRAG, CLAIM_VEIL_FRAG, CLAIM_TIPS_VERT, CLAIM_TIPS_FRAG, CLAIM_POINT_FRAG].join('\n');
    const said = readFileSync('src/render/claimSky.ts', 'utf8');
    for (const [, name] of own.matchAll(/uniform \w+ (\w+)/g)) expect(said, name).toMatch(new RegExp(`\\b${name}:`));
    expect(own + CLAIM_AIR_GLSL).not.toMatch(/packUnorm/); // (some Macs return nothing)
  });

  it('have not a word in their numbers for the demo to leak or a translator to miss', () => {
    for (const file of ['claimScene', 'claimCourse', 'claimNights']) {
      const words = readFileSync(`src/data/${file}.ts`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/^import .*$/gm, '');
      for (const [, text] of words.matchAll(/'([^'\n]*)'/g)) expect(text, text).toMatch(/^([a-z]*|#[0-9a-f]{6})$/i);
    }
  });
});

/**
 * What each great light of a boss's place reaches (`keys`, src/data/keyLights.ts; docs/BOSS_PLACES.md, "How a place is lit"): how much of
 * where it is meant to fall it falls on, and what stands between. A light set within a wall, a pediment or an idol lights nothing at all, and
 * nobody sees that it is missing (2026-12-27: four of them did, the Gorgon's burning house and the great door of R'lyeh among them).
 *
 *   node tools/great_lights.mjs [--url http://127.0.0.1:5173] [--under 85] [--try] [boss id ...]
 *
 * A beam is asked for its pool on the floor, a fire for three rings about itself (2, 5 and 9 metres off, at a man's knee). It goes by the
 * things as they are drawn into the lamps' shadow maps, so what it says is what the game shadows. `--under 85` prints only those under so many
 * in a hundred; `--try` says, for each one printed, the nearest places about it (up to three metres off) from which it would reach more. Some
 * shade is wanted: a rafter's or a column's shadow across a pool is what the light is for. Under a half, or anything within a metre of the
 * light, is worth a look.
 *
 * No boss ids: every one that has great lights. Needs `npm run dev` and Playwright (as tools/boss_shots.mjs does). About three seconds a place.
 */

import { openGame, pageOptions } from './shot_page.mjs';

const args = process.argv.slice(2);
const flag = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const base = flag('--url', 'http://127.0.0.1:5173');
const under = Number(flag('--under', '101'));
const seek = args.includes('--try');
const taken = new Set(['--url', '--under'].flatMap((f) => (args.includes(f) ? [args[args.indexOf(f) + 1]] : [])));
const asked = args.filter((a) => !a.startsWith('--') && !taken.has(a));

const { browser, page } = await openGame(base, { ...pageOptions(args), near: 1 });

/** In the page: `greatLights(boss, under, seek)`, the lines said of one boss's place. */
await page.evaluate(async () => {
  const { bossStages } = await import('/src/world/bossStages.ts');
  const { teleport } = await import('/src/systems/checkpoints.ts');
  const { KEY, STAGE_LIGHTS } = await import('/src/data/keyLights.ts');
  const { LAMP_CASTER, LANTERN_CASTER } = await import('/src/render/casterScene.ts');
  const { LAMP_SHADOWS } = await import('/src/data/fxTuning.ts');
  const { vaultView } = await import('/src/render/vaults/vaultView.ts');
  const CASTS = (1 << LANTERN_CASTER) | (1 << LAMP_CASTER);
  const OUT = 60; // metres from a stage's middle past which nothing is looked at

  /** The investigator stood before the middle of it, and all of it built. */
  const go = async (stage) => {
    const p = stage.at(0, -Math.min(10, stage.reach * 0.4), 0);
    const q = stage.at(0, 0, 0);
    const game = window.game;
    teleport(game, { x: p.x, z: p.z, yaw: Math.atan2(q.x - p.x, q.z - p.z) });
    game.ecs.c.health.get(game.player.id).immortal = true;
    window.world.update(p.x, p.z, 300000);
    for (let i = 0; i < 5; i++) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)));
  };

  /** What a mesh is called: its own name and those over it, or the stuff it is of; what stands about in a place is drawn into the maps as one shape of no stuff. */
  const called = (o) => {
    const chain = [];
    for (let p = o; p && chain.length < 3; p = p.parent) if (p.name) chain.push(p.name);
    if (chain.length) return chain.join(' in ');
    const stuff = [o.material].flat()[0].uniforms?.uMap?.value?.name;
    return stuff ? stuff.split(':')[0] : 'things';
  };

  /** Every face about a stage that is drawn into the lamps' maps: nine numbers a face, the box about it, and which mesh it is of. */
  const faces = (stage) => {
    const mid = stage.at(0, 0, 0);
    const at = [];
    const owner = [];
    const names = [];
    const corner = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const take = (mesh, m) => {
      const { attributes: { position }, index, drawRange } = mesh.geometry;
      const count = index ? index.count : position.count;
      const last = Math.min(count, drawRange.start + drawRange.count);
      for (let i = drawRange.start; i + 2 < last; i += 3) {
        let near = false;
        for (let k = 0; k < 3; k++) {
          const v = index ? index.getX(i + k) : i + k;
          const x = position.getX(v);
          const y = position.getY(v);
          const z = position.getZ(v);
          corner[k * 3] = m[0] * x + m[4] * y + m[8] * z + m[12];
          corner[k * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          corner[k * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
          near ||= Math.hypot(corner[k * 3] - mid.x, corner[k * 3 + 2] - mid.z) < OUT;
        }
        if (!near) continue;
        at.push(...corner);
        owner.push(names.length - 1);
      }
    };
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isMesh && o.layers.mask & CASTS && o.geometry.attributes.position) {
        names.push(called(o));
        if (o.isInstancedMesh) {
          const m = o.matrixWorld.clone();
          for (let i = 0; i < o.count; i++) {
            o.getMatrixAt(i, m);
            take(o, m.premultiply(o.matrixWorld).elements);
          }
        } else {
          take(o, o.matrixWorld.elements);
        }
      }
      for (const child of o.children) walk(child);
    };
    vaultView(stage.at(0, 0, 2)); // (the hill and the house over a hall are not there for a lens within it: the game's own may not have come in yet)
    window.scene.updateMatrixWorld(true);
    walk(window.scene);
    const tri = new Float64Array(at);
    const box = new Float64Array(owner.length * 6);
    for (let i = 0; i < owner.length; i++) {
      for (let a = 0; a < 3; a++) {
        const q = i * 9 + a;
        box[i * 6 + a] = Math.min(tri[q], tri[q + 3], tri[q + 6]);
        box[i * 6 + 3 + a] = Math.max(tri[q], tri[q + 3], tri[q + 6]);
      }
    }
    return { tri, box, owner, names };
  };

  /** The first face between `s` and `t`: how many metres from `s` it is, and whose. The lamps' maps begin `near` metres from a light. */
  const first = ({ tri, box, owner }, s, t) => {
    const [dx, dy, dz] = [t.x - s.x, t.y - s.y, t.z - s.z];
    const run = Math.hypot(dx, dy, dz);
    const lo = [Math.min(s.x, t.x), Math.min(s.y, t.y), Math.min(s.z, t.z)];
    const hi = [Math.max(s.x, t.x), Math.max(s.y, t.y), Math.max(s.z, t.z)];
    const from = LAMP_SHADOWS.near / run;
    let best = 1 - 0.1 / run;
    let hit = -1;
    for (let i = 0, b = 0, j = 0; i < owner.length; i++, b += 6, j += 9) {
      if (box[b] > hi[0] || box[b + 3] < lo[0] || box[b + 1] > hi[1] || box[b + 4] < lo[1] || box[b + 2] > hi[2] || box[b + 5] < lo[2]) continue;
      const [ax, ay, az] = [tri[j + 3] - tri[j], tri[j + 4] - tri[j + 1], tri[j + 5] - tri[j + 2]];
      const [bx, by, bz] = [tri[j + 6] - tri[j], tri[j + 7] - tri[j + 1], tri[j + 8] - tri[j + 2]];
      const [px, py, pz] = [dy * bz - dz * by, dz * bx - dx * bz, dx * by - dy * bx];
      const det = ax * px + ay * py + az * pz;
      if (Math.abs(det) < 1e-12) continue;
      const [ox, oy, oz] = [s.x - tri[j], s.y - tri[j + 1], s.z - tri[j + 2]];
      const u = (ox * px + oy * py + oz * pz) / det;
      if (u < 0 || u > 1) continue;
      const [qx, qy, qz] = [oy * az - oz * ay, oz * ax - ox * az, ox * ay - oy * ax];
      const v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const w = (bx * qx + by * qy + bz * qz) / det;
      if (w <= from || w >= best) continue;
      best = w;
      hit = i;
    }
    return hit < 0 ? null : { off: best * run, who: owner[hit] };
  };

  /** Where a light standing at `at` is meant to fall: a beam's pool, or the rings about a fire. `fine` is how many points across. */
  const aims = (stage, key, at, fine) => {
    const points = [];
    if (key.to) {
      const step = (key.ends ?? KEY.beam.ends) / fine;
      for (let a = -fine; a <= fine; a++) {
        for (let b = -fine; b <= fine; b++) {
          if (Math.hypot(a, b) <= fine + 0.3) points.push(stage.at(key.to[0] + a * step, key.to[1] + b * step, Math.max(0, key.to[2]) + 0.06));
        }
      }
      return points;
    }
    for (const ring of [2, 5, 9]) {
      for (let a = 0; a < fine * 5; a++) {
        const turn = (a / (fine * 5)) * Math.PI * 2;
        points.push(stage.at(at[0] + Math.sin(turn) * ring, at[1] + Math.cos(turn) * ring, 0.5));
      }
    }
    return points;
  };

  /** Of all that, how much it falls on, and what keeps the rest from it. */
  const reached = (stage, all, key, at, fine) => {
    const source = stage.at(...at);
    const points = aims(stage, key, at, fine);
    const before = new Map();
    let clear = 0;
    for (const p of points) {
      const h = first(all, source, p);
      if (!h) {
        clear++;
        continue;
      }
      const seen = before.get(h.who) ?? { n: 0, from: Infinity };
      seen.n++;
      seen.from = Math.min(seen.from, h.off);
      before.set(h.who, seen);
    }
    return { share: clear / points.length, before: [...before].sort((a, b) => b[1].n - a[1].n) };
  };

  window.greatLights = async (boss, under, seek) => {
    const stage = bossStages().find((s) => s.boss === boss);
    if (!stage || !STAGE_LIGHTS[boss]) return [`${boss}: no great lights`];
    await go(stage);
    const all = faces(stage);
    const said = [];
    STAGE_LIGHTS[boss].keys.forEach((key, n) => {
      const { share, before } = reached(stage, all, key, key.at, 5);
      if (share * 100 >= under) return;
      const what = before.slice(0, 3).map(([who, { n: count, from }]) => `${all.names[who]} (${count}, from ${from.toFixed(1)} m)`).join(', ');
      const where = key.to ? `beam ${JSON.stringify(key.at)} to ${JSON.stringify(key.to)}` : `fire ${JSON.stringify(key.at)}`;
      said.push(`${boss.padEnd(22)} ${n} ${where.padEnd(38)} ${`${Math.round(share * 100)}%`.padStart(4)}${what ? `  behind ${what}` : ''}`);
      if (!seek) return;
      const tries = [];
      for (let u = -3; u <= 3; u++) {
        for (let v = -3; v <= 3; v++) {
          for (let up = -1; up <= 1; up++) {
            const at = [key.at[0] + u, key.at[1] + v, key.at[2] + up];
            tries.push({ at, off: Math.hypot(u, v, up), share: reached(stage, all, key, at, 3).share });
          }
        }
      }
      tries.sort((a, b) => b.share - b.off * 0.02 - (a.share - a.off * 0.02)); // (a metre moved is worth two in a hundred)
      for (const t of tries.slice(0, 3)) said.push(`${''.padEnd(24)} from [${t.at.map((v) => +v.toFixed(2)).join(', ')}] it would reach ${Math.round(t.share * 100)}%`);
    });
    return said;
  };
});

const bosses = asked.length ? asked : await page.evaluate(async () => Object.keys((await import('/src/data/keyLights.ts')).STAGE_LIGHTS));
for (const boss of bosses) {
  for (const line of await page.evaluate(([b, u, s]) => window.greatLights(b, u, s), [boss, under, seek])) console.log(line);
}
await browser.close();

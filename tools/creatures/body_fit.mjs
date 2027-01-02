/**
 * A great adversary's capsules fitted to its drawn skin (docs/BOSS_SOLID.md; the author, 2026-12-31: "Every part of the boss should have collision, so the investigator can't clip
 * through"). Its maker wrote a capsule for each part it could be struck at, and nobody had ever held them against the skin: a gown, a mantle, a wing hung on the chest had none, a
 * foot's ended before its toes, and a rim as broad as a room was one ball with metres of air about it. He walked into the first and was stopped short of the last. So the bake
 * (hurt_bake.mjs) asks here, for every horror alike, in the poses of its own clips (and of one that lies metres behind itself as it turns, in those it lies in then: trail_poses.mjs):
 *   1. What of it is flesh and what is air, as far up as he could meet it: its skin laid into cells, and the air let in from outside. A gap he could not put his shoulders in counts
 *      as flesh, and so does what can only be come into from beneath: the inside of a gown.
 *   2. Which of its capsules stand out into the air where he could meet them: those are drawn in (`slim`).
 *   3. What of its skin lies bare where he could meet it: it is filled from within with the largest capsules that do not stand out of the flesh, as few as do it (`fit`), first in the
 *      pose that shows the most of it, then in the next. Each end of one goes as the skin about it goes: it is the middle of that skin in every pose, carried by the same bones in the
 *      same shares, and by the same morphs. So a hem's follow its cloth, and a slime's its swelling. One that the skin bends away from in other poses is made shorter, thinner, or not
 *      at all.
 * The model is the one the game has once it is loaded, its skin put right (render/models/skinStray.ts): in its file a tail may still hang in part on a thigh.
 * A part that is drawn as veils and has no mesh is met as its veils lie (render/models/formRibbons.ts `metSkin`): the Shunned House's vapour.
 * What hangs loose and hides nobody (a sash, a strand, a sheet of paper) is left as it is: data/hurt/policy.ts `LOOSE`.
 */

const HIS = 1.95; // metres over the ground to which he can meet it (his height, and a little)
const BLADE = 2.7; // ...and to which his blade comes
const LOW = 0.05; // metres: what lies lower he steps over
const OVER = 1.6; // metres above his blade up to which the flesh is told from the air
const HIGHEST = 12; // metres: what of it is higher than this is left as it is
const CELLS = 9e6; // as many cells as that is done in, at the most
const SLACK = 0.1; // metres of skin that may stand out of every capsule: less than what he is drawn narrower than his round
const AIR = 0.1; // metres a capsule drawn in, or filled in, may stand out of the skin...
const OUT = 0.3; // ...and that one may before it is drawn in, across the ground from all of it that is at his height: as far off it as he would be stopped
const WELL = 0.6; // metres: what stands out as far as this still, in more of its poses than `SELDOM` of them, is drawn in for those too: a mouth that dips as the body heaves stopped him two metres off it
const SELDOM = 0.1;
const ALWAYS = 0.5; // ...if it is at his height in so large a share of them: a head that comes down to him in one blow has its bulk, and is not done without for how it goes by on the way
const TURNED = 0.25; // ...and in more of those it lies in when it has turned than this share of them (trail_poses.mjs): it turns to him as often as he goes round it
const MATTERS = 0.07; // ...looked at only where so large a share of what is at his height then stands out that far: Azathoth's, a twelfth. What else trails is fitted by its clips, and looks at it in more poses were taken from its blows: Cthulhu's weeds lay bare
const HEAD = 2.2; // metres: what is lower than this is at his height
const FAR = 0.25; // metres of skin that may stand out of every capsule over his blade's reach, where one that was drawn in had covered it
const GAP = 0.18; // metres: half a gap he could not get into
const LEAST = 0.05; // metres: the thinnest capsule filled in, and one that would have to be drawn in to less is gone
const ENOUGH = 0.03; // of the skin he could meet in a pose: as little of it may lie bare (what lies far from any capsule counted up to seven times: `worse`)
const SPARE = 0.01; // ...and so much more in any pose for the capsules that are spared again
const PALM = 0.05; // square metres of bare skin that are never worth a capsule
const ROUNDS = 90;
const MOST = 60; // capsules filled in at one pose
const EVERY = 9; // frames between two looks at a blow
const POSES = 120; // ...and more where it has so many blows that there would be more looks at them than this
const AGAIN = 3; // how often a pose may be taken up again, for what the first of its capsules could not hold
const ASIDE = 0.2; // metres a capsule that is filled in may stand out of the skin across the ground...
const ASTRAY = 0.03; // ...and the share of its poses it may stand out further in

/** Directions all round. */
const DIRS = Array.from({ length: 42 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 42;
  const a = i * 2.399963;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});

/** For every cell the square of the distance (in cells) to the nearest for which `is` holds (Felzenszwalb and Huttenlocher's, a line at a time). */
function distances(is, [nx, ny, nz]) {
  const d = new Float32Array(is.length);
  for (let i = 0; i < d.length; i++) d[i] = is[i] ? 0 : 1e9;
  const most = Math.max(nx, ny, nz);
  const f = new Float64Array(most);
  const v = new Int32Array(most);
  const z = new Float64Array(most + 1);
  const line = (at, step, n) => {
    let [any, more] = [false, false];
    for (let i = 0; i < n; i++) {
      f[i] = d[at + i * step];
      if (f[i] < 1e9) any = true;
      if (f[i] > 0) more = true;
    }
    if (!any || !more) return; // (nothing along it, or nothing else)
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      while (s <= z[k]) {
        k--;
        s = (f[q] + q * q - f[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
      }
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      d[at + q * step] = (q - v[k]) * (q - v[k]) + f[v[k]];
    }
  };
  for (let k = 0; k < nz; k++) for (let y = 0; y < ny; y++) line((k * ny + y) * nx, 1, nx);
  for (let k = 0; k < nz; k++) for (let x = 0; x < nx; x++) line(k * ny * nx + x, nx, ny);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) line(y * nx + x, nx * ny, nz);
  return d;
}

/** What lies within `places` seen from above ([x, z, x, z ...], `h` apart or nearer): metres across the ground from anywhere to the nearest of it. */
function planOf(places, h) {
  const lo = [Infinity, Infinity];
  const hi = [-Infinity, -Infinity];
  for (let i = 0; i < places.length; i++) {
    lo[i % 2] = Math.min(lo[i % 2], places[i]);
    hi[i % 2] = Math.max(hi[i % 2], places[i]);
  }
  if (!places.length) return () => 0; // (nothing of it is there to be away from)
  const pad = Math.ceil((GAP * 2) / h) + 3;
  const from = [lo[0] - pad * h, lo[1] - pad * h];
  const [nx, nz] = [0, 1].map((k) => Math.ceil((hi[k] - from[k]) / h) + pad);
  const skin = new Uint8Array(nx * nz);
  for (let i = 0; i < places.length; i += 2) skin[Math.round((places[i + 1] - from[1]) / h) * nx + Math.round((places[i] - from[0]) / h)] = 1;
  const toSkin = distances(skin, [nx, 1, nz]);
  const room = (GAP / h) ** 2;
  const open = new Uint8Array(nx * nz);
  const stack = [];
  const go = (c) => {
    if (open[c] || toSkin[c] < room) return;
    open[c] = 1;
    stack.push(c);
  };
  for (let x = 0; x < nx; x++) [x, (nz - 1) * nx + x].forEach(go);
  for (let z = 0; z < nz; z++) [z * nx, z * nx + nx - 1].forEach(go);
  while (stack.length) {
    const c = stack.pop();
    const x = c % nx;
    if (x < nx - 1) go(c + 1);
    if (x > 0) go(c - 1);
    if (c >= nx) go(c - nx);
    if (c < nx * (nz - 1)) go(c + nx);
  }
  const toOpen = distances(open, [nx, 1, nz]);
  const off = distances(Uint8Array.from(toOpen, (d, c) => (d >= room || skin[c] ? 1 : 0)), [nx, 1, nz]);
  return (x, z) => {
    const i = Math.min(nx - 1, Math.max(0, Math.round((x - from[0]) / h)));
    const k = Math.min(nz - 1, Math.max(0, Math.round((z - from[1]) / h)));
    return Math.max(0, Math.sqrt(off[k * nx + i]) * h - h / 2);
  };
}

/** A posed body as flesh and air, up to `top` metres: how deep a place is in the flesh, and how far out in the air. `each(want)`: calls `want(x, y, z)` for places all over its skin, a cell apart. */
function fleshOf(each, h, top) {
  const lo = [Infinity, 0, Infinity];
  const hi = [-Infinity, top, -Infinity];
  each((x, y, z) => {
    if (y > top) return;
    lo[0] = Math.min(lo[0], x);
    lo[2] = Math.min(lo[2], z);
    hi[0] = Math.max(hi[0], x);
    hi[2] = Math.max(hi[2], z);
  });
  if (lo[0] === Infinity) lo[0] = lo[2] = hi[0] = hi[2] = 0; // (it hangs over all of it)
  const pad = Math.ceil((GAP * 2) / h) + 3;
  const from = [lo[0] - pad * h, -2 * h, lo[2] - pad * h];
  const n = [Math.ceil((hi[0] - from[0]) / h) + pad, Math.ceil((top - from[1]) / h) + 1, Math.ceil((hi[2] - from[2]) / h) + pad];
  const [nx, ny, nz] = n;
  const all = nx * ny * nz;
  const cell = (x, y, z) => {
    const i = Math.round((x - from[0]) / h);
    const j = Math.round((y - from[1]) / h);
    const k = Math.round((z - from[2]) / h);
    return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (k * ny + j) * nx + i;
  };
  const skin = new Uint8Array(all);
  each((x, y, z) => {
    const c = cell(x, y, z);
    if (c >= 0) skin[c] = 1;
  });
  const shut = skin.slice();
  const ground = (c) => Math.floor(c / nx) % ny < 2;
  for (let c = 0; c < all; c++) if (ground(c)) shut[c] = 1;
  const toSkin = distances(shut, n);
  const room = (GAP / h) ** 2;
  const open = new Uint8Array(all);
  const stack = [];
  const go = (c) => {
    if (open[c] || toSkin[c] < room) return;
    open[c] = 1;
    stack.push(c);
  };
  for (let j = 0; j < ny; j++) { // the air comes in from the sides, and down, and never up
    for (let i = 0; i < nx; i++) {
      go(j * nx + i);
      go(((nz - 1) * ny + j) * nx + i);
    }
    for (let k = 0; k < nz; k++) {
      go((k * ny + j) * nx);
      go((k * ny + j) * nx + nx - 1);
    }
  }
  while (stack.length) {
    const c = stack.pop();
    const x = c % nx;
    const z = Math.floor(c / (nx * ny));
    if (x < nx - 1) go(c + 1);
    if (x > 0) go(c - 1);
    if (!ground(c)) go(c - nx);
    if (z < nz - 1) go(c + nx * ny);
    if (z > 0) go(c - nx * ny);
  }
  const toOpen = distances(open, n);
  const air = new Uint8Array(all);
  const flesh = new Uint8Array(all);
  for (let c = 0; c < all; c++) {
    if (ground(c)) continue;
    air[c] = toOpen[c] < room && !skin[c] ? 1 : 0;
    flesh[c] = air[c] ? 0 : 1;
  }
  const deep = distances(air, n);
  return {
    h,
    cell,
    at: (c) => [from[0] + (c % nx) * h, from[1] + (Math.floor(c / nx) % ny) * h, from[2] + Math.floor(c / (nx * ny)) * h],
    /** metres in from the skin; nought in the air */
    deep: (c) => (c < 0 ? 0 : Math.max(0, Math.sqrt(deep[c]) * h - h / 2)),
    sides: [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].map((c) => (a * ny + b) * nx + c))).filter(Boolean),
  };
}

/** How far the place at `p[o]` is from the skin of a capsule from `a` to `b`. */
const gapTo = (p, o, a, b, r) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const x = p[o] - a[0];
  const y = p[o + 1] - a[1];
  const z = p[o + 2] - a[2];
  const span = dx * dx + dy * dy + dz * dz;
  const t = span > 1e-9 ? Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / span)) : 0;
  return Math.sqrt((x - dx * t) ** 2 + (y - dy * t) ** 2 + (z - dz * t) ** 2) - r;
};
/** Capsules [a, b, r] as they are asked again and again whether a place lies within `slack` of one: each in the ball about it first. */
const asked = (list) => {
  const balls = new Float64Array(list.length * 4);
  list.forEach(([a, b, r], k) => {
    for (let i = 0; i < 3; i++) balls[k * 4 + i] = (a[i] + b[i]) / 2;
    balls[k * 4 + 3] = (apart(a, b) / 2 + r + FAR) ** 2;
  });
  return (p, o, k, slack) => {
    const x = p[o] - balls[k * 4];
    const y = p[o + 1] - balls[k * 4 + 1];
    const z = p[o + 2] - balls[k * 4 + 2];
    return x * x + y * y + z * z <= balls[k * 4 + 3] && gapTo(p, o, list[k][0], list[k][1], list[k][2]) <= slack;
  };
};
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * `own`: the capsules its maker gave `model`, as the game poses them (render/models/bodyCapsules.ts `bodyCapsules`); `clips`: those the simulation may see it in; `lived`: how it lies when it has turned, where that is not as in any of them (trail_poses.mjs); `skip`: whether
 * what is of this part, or hangs on this bone, is left as it is; `limb`: the name of its own by which what hangs on this bone of this part is struck, if it has one; `api`: the game's
 * own posing. Answers a `HurtBody` (src/data/hurt/shape.ts).
 */
export function fitBody(body) {
  const { model, own, clips, lived = [], skip, limb, api, log = () => {} } = body;
  const { boneMatrices, createPose, createScratch, sampleClip, morphOffsets, pointOn, layCapsules, swellOf, metSkin } = api;
  const lod = metSkin(model);
  const bones = model.bones.length;
  let top = BLADE + OVER;
  const wide = (Math.max(model.box[3] - model.box[0], model.box[5] - model.box[2]) + 2) * 1.2;
  const h = Math.max(0.03 * Math.sqrt(Math.max(1, model.height / 2)), Math.cbrt((wide * wide * top) / CELLS)); // (metres a cell)
  const began = Date.now();
  const P = { x: 0, y: 0, z: 0 };

  const heavy = new Uint8Array(lod.verts); // the bone that carries most of each vertex
  const leaves = new Uint8Array(lod.verts);
  for (let v = 0; v < lod.verts; v++) {
    let best = 0;
    for (let j = 1; j < 4; j++) if (lod.weights[v * 4 + j] > lod.weights[v * 4 + best]) best = j;
    heavy[v] = lod.bones[v * 4 + best];
    leaves[v] = skip(model.parts[lod.part[v]].name, model.bones[heavy[v]].name) ? 1 : 0;
  }

  const mm = (v) => Math.round(v * 1000) / 1000;

  // The poses he may meet it in, and its skin in each.
  const morphs = morphOffsets(model, 0).map((moves) => { // (a veil has none)
    const all = new Float32Array(lod.verts * 3);
    all.set(moves);
    return all;
  });
  const pose = createPose(bones);
  const scratch = createScratch(bones);
  const frames = clips.reduce((sum, clip) => sum + (clip.loop ? 0 : clip.frames), 0);
  const every = Math.max(EVERY, frames / POSES);
  const poses = [...clips.filter((clip) => !/^arrive/.test(clip.name)).flatMap((clip) => { // (it holds nobody off in a scene)
    const [from, to] = clip.loop ? [0, 1] : clip.name === 'death' ? [0.1, 0.45] : [0.08, 0.92]; // (dead, it is solid until half of it is gone: systems/solid.ts)
    const n = Math.max(3, Math.round(((to - from) * clip.frames) / (clip.loop ? Math.max(every, clip.frames / 6) : every)));
    const at = Array.from({ length: n }, (_, i) => (from + ((to - from) * i) / (clip.loop ? n : n - 1)) * clip.frames);
    const hit = clip.markers.hit0?.[0];
    return [...at, ...(hit === undefined ? [] : [hit])].map((frame) => {
      sampleClip(clip, frame, pose);
      const mats = new Float32Array(bones * 12);
      boneMatrices(model, pose, { x: 0, y: 0, z: 0, yaw: 0, scale: 1 }, scratch, mats, 0);
      return { name: clip.name, frame, loop: clip.loop, mats, morph: Float32Array.from(pose.morph) };
    });
  }), ...lived];
  const skinned = (v, { mats: M, morph }, out, at) => {
    let [x, y, z] = [lod.pos[v * 3], lod.pos[v * 3 + 1], lod.pos[v * 3 + 2]];
    for (let i = 0; i < morphs.length; i++) {
      const w = morph[i];
      if (!w) continue;
      x += morphs[i][v * 3] * w;
      y += morphs[i][v * 3 + 1] * w;
      z += morphs[i][v * 3 + 2] * w;
    }
    let [X, Y, Z] = [0, 0, 0];
    for (let j = v * 4; j < v * 4 + 4; j++) {
      const w = lod.weights[j] / 255;
      if (!w) continue;
      const o = lod.bones[j] * 12;
      X += w * (M[o] * x + M[o + 1] * y + M[o + 2] * z + M[o + 3]);
      Y += w * (M[o + 4] * x + M[o + 5] * y + M[o + 6] * z + M[o + 7]);
      Z += w * (M[o + 8] * x + M[o + 9] * y + M[o + 10] * z + M[o + 11]);
    }
    out[at] = X;
    out[at + 1] = Y;
    out[at + 2] = Z;
  };
  const vert = new Float32Array(lod.verts * 3);
  const lay = (at, which) => {
    if (which) for (const v of which) skinned(v, at, vert, v * 3);
    else for (let v = 0; v < lod.verts; v++) skinned(v, at, vert, v * 3);
  };
  /** Places in each triangle that `is` (by its three vertices), no further apart than `spacing` as the skin is laid now. */
  const over = (spacing, is, want, of = () => vert) => { // `of`: where a face has its own size
    const side = (at, p, q) => Math.hypot(at[p * 3] - at[q * 3], at[p * 3 + 1] - at[q * 3 + 1], at[p * 3 + 2] - at[q * 3 + 2]);
    for (let t = 0; t < lod.tris; t++) {
      const a = lod.index[t * 3];
      const b = lod.index[t * 3 + 1];
      const c = lod.index[t * 3 + 2];
      if (leaves[a] && leaves[b] && leaves[c]) continue;
      if (!is(a, b, c)) continue;
      const at = of(a);
      const u = side(at, a, b);
      const v = side(at, a, c);
      const w = side(at, b, c);
      const s = (u + v + w) / 2;
      const area = Math.sqrt(Math.max(0, s * (s - u) * (s - v) * (s - w)));
      const n = Math.max(1, Math.ceil(Math.max(u, v, w) / spacing));
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) want(a, b, c, (i + 1 / 3) / n, (j + 1 / 3) / n, (area * 2) / n / (n + 1));
    }
  };
  /** The body of a pose (its skin laid) as flesh and air. */
  const fleshNow = () => {
    const reaches = (a, b, c) => Math.min(vert[a * 3 + 1], vert[b * 3 + 1], vert[c * 3 + 1]) < top;
    return fleshOf((want) => {
      over(h * 0.8, reaches, (a, b, c, u, v) => {
        const [i, j, k] = [a * 3, b * 3, c * 3];
        const w = 1 - u - v;
        want(vert[i] * w + vert[j] * u + vert[k] * v, vert[i + 1] * w + vert[j + 1] * u + vert[k + 1] * v, vert[i + 2] * w + vert[j + 2] * u + vert[k + 2] * v);
      });
      for (let v = 0; v < lod.verts; v++) if (!leaves[v]) want(vert[v * 3], vert[v * 3 + 1], vert[v * 3 + 2]);
    }, h, top);
  };

  const idle = poses.find((p) => p.name === 'idle') ?? poses[0];
  const lowest = new Float32Array(lod.verts).fill(Infinity);
  for (const at of poses) {
    lay(at);
    for (let v = 0; v < lod.verts; v++) lowest[v] = Math.min(lowest[v], vert[v * 3 + 1]);
  }
  lay(idle);
  const still = fleshNow();
  const inner = (x, y, z) => y < top && still.deep(still.cell(x, y, z)) > h * 2.5;
  const long = (v, a, b, c) => [0, 1, 2].reduce((sum, k) => sum + (v[b + k] - v[a + k]) ** 2 + (v[c + k] - v[a + k]) ** 2, 0);
  const shrunk = (a, b, c) => long(vert, a * 3, b * 3, c * 3) < long(lod.pos, a * 3, b * 3, c * 3) * 0.04; // (drawn in to next to nothing, as a thing put away is)
  const stowed = new Uint8Array(lod.verts); // what is put away as it stands lies within it then, and is no lining (Zkauba's clock)
  for (let t = 0; t < lod.tris; t++) {
    const three = [lod.index[t * 3], lod.index[t * 3 + 1], lod.index[t * 3 + 2]];
    if (shrunk(...three)) for (const v of three) stowed[v] = 1;
  }
  const outer = Uint8Array.from({ length: lod.verts }, (_, v) => (!leaves[v] && (stowed[v] || !inner(vert[v * 3], vert[v * 3 + 1], vert[v * 3 + 2])) ? 1 : 0));
  const many = own.part.length;
  const laid = new Float32Array(many * 7);
  const bareLaid = new Float32Array(many * 7);
  /** Its own capsules in a pose, each [end, end, how much its bone has swollen]; null for one that is put away in it, or as good as gone. */
  const ownNow = ({ mats, morph }) => {
    layCapsules(own, model, { morph }, mats, 1, laid);
    layCapsules({ ...own, hides: [] }, model, { morph }, mats, 1, bareLaid);
    return own.part.map((_, i) => {
      const o = i * 7;
      for (let k = o; k < o + 6; k++) if (Math.abs(laid[k] - bareLaid[k]) > 1e-4) return null;
      const swell = laid[o + 6] / own.radius[i];
      return swell < 0.1 ? null : [[laid[o], laid[o + 1], laid[o + 2]], [laid[o + 3], laid[o + 4], laid[o + 5]], swell];
    });
  };
  /** What is left of them there once `radius` is theirs, and what was filled in: [end, end, radius], each that comes as low as is looked at. */
  const low = ([a, b, r]) => r > 0 && Math.min(a[1], b[1]) - r < top;
  const ownLeft = (at, radius) => ownNow(at).flatMap((e, i) => (e ? [[e[0], e[1], radius[i] * e[2]]] : [])).filter(low);
  const broad = (f, { mats }) => f.r * swellOf(mats, f.grows);

  // 2. What stands out into the air is drawn in, as far as it must be in a third of the poses it comes down to him in; or in a tenth of them, where it would still stand out well in more
  // and is before him always.
  const plans = new Map(); // each pose seen from above: metres across the ground from a place to anything of it at his height
  const flat = Math.max(0.1, h);
  for (const at of poses) {
    lay(at);
    const places = [];
    const his = (a, b, c) => !leaves[a] && !shrunk(a, b, c) && Math.min(vert[a * 3 + 1], vert[b * 3 + 1], vert[c * 3 + 1]) < HEAD;
    over(flat, his, (a, b, c, u, v) => {
      const at3 = (k) => vert[a * 3 + k] * (1 - u - v) + vert[b * 3 + k] * u + vert[c * 3 + k] * v;
      const y = at3(1);
      if (y > 0 && y < HEAD) places.push(at3(0), at3(2));
    });
    plans.set(at, planOf(places, flat));
  }
  const allowed = own.part.map(() => []);
  const allowedWell = own.part.map(() => []);
  const turned = own.part.map(() => []); // (and in those alone that it lies in when it has turned: the one and the other)
  for (const at of poses) {
    const off = plans.get(at);
    ownNow(at).forEach((ends, i) => {
      if (!ends || skip(model.parts[own.part[i]].name, model.bones[own.near[i][0][0][0]].name)) return;
      const r = own.radius[i] * ends[2];
      const [a, b, swell] = ends;
      if (Math.min(a[1], b[1]) - r > HIS || Math.max(a[1], b[1]) + r < LOW) return;
      const steps = Math.min(10, Math.ceil(apart(a, b) / Math.max(0.15, r * 0.5)));
      const out = (k) => {
        let most = 0;
        for (let s = 0; s <= steps; s++) {
          const t = steps ? s / steps : 0;
          for (const d of DIRS) {
            const y = a[1] + (b[1] - a[1]) * t + d[1] * k;
            if (y > LOW && y < HIS) most = Math.max(most, off(a[0] + (b[0] - a[0]) * t + d[0] * k, a[2] + (b[2] - a[2]) * t + d[2] * k));
          }
        }
        return most;
      };
      if (out(r) <= OUT) {
        allowed[i].push(own.radius[i]);
        allowedWell[i].push(own.radius[i]);
        if (at.lived) turned[i].push([own.radius[i], own.radius[i]]);
        return;
      }
      let k = r;
      while (k > 0.03 && out(k) > WELL) k *= 0.96;
      allowedWell[i].push(k / swell);
      while (k > 0.03 && out(k) > AIR) k *= 0.96;
      allowed[i].push(k / swell);
      if (at.lived) turned[i].push([k / swell, allowedWell[i].at(-1)]);
    });
  }
  const slim = new Map();
  let [then, off] = [0, 0]; // of what is at his height when it has turned: how much there is, and how much of that still stands out well
  allowed.forEach((list, i) => {
    if (!list.length) return;
    list.sort((x, y) => x - y);
    allowedWell[i].sort((x, y) => x - y);
    const third = list[Math.floor(list.length * 0.34)];
    const tenth = Math.floor(list.length * SELDOM);
    let r = list.length > poses.length * ALWAYS && allowedWell[i][tenth] < third ? list[tenth] : third;
    const [by, well] = [0, 1].map((k) => turned[i].map((t) => t[k]).sort((x, y) => x - y)[Math.floor(turned[i].length * TURNED)]);
    then += turned[i].length;
    off += turned[i].filter(([, k]) => k < r * 0.999).length;
    if (well < r) r = by;
    if (r >= own.radius[i] * 0.999) return;
    slim.set(i, r < LEAST && !own.hides.some(({ into }) => into === i) ? 0 : mm(Math.max(r, LEAST)));
  });
  if (lived.length && off < then * MATTERS) return fitBody({ ...body, lived: [] });
  const radius = own.radius.map((r, i) => slim.get(i) ?? r);

  // Places all over the skin that ever comes down to him, and that he could see: not a lining, a throat, a shin within a skirt.
  const tri = [];
  const uv = [];
  const area = [];
  const owed = []; // whether a place had one of the capsules that were drawn in, and no other: higher up than his blade comes that is what is owed it
  lay(idle);
  const stood = ownNow(idle).flatMap((ends, i) => (ends ? [[ends[0], ends[1], own.radius[i] * ends[2], i]] : []));
  const [drawnIn, left] = [stood.filter(([, , , i]) => slim.has(i)), stood.filter(([, , , i]) => !slim.has(i))];
  const had = (list, p) => list.some(([a, b, r]) => gapTo(p, 0, a, b, r) <= SLACK);
  over(Math.max(0.09, h * 1.5), () => true, (a, b, c, u, v, s) => {
    const p = [0, 1, 2].map((k) => vert[a * 3 + k] * (1 - u - v) + vert[b * 3 + k] * u + vert[c * 3 + k] * v);
    const due = had(drawnIn, p) && !had(left, p);
    if ((!due && Math.min(lowest[a], lowest[b], lowest[c]) >= BLADE) || (!stowed[a] && inner(...p))) return;
    tri.push(a, b, c);
    uv.push(u, v);
    area.push(s);
    owed.push(due);
    if (due) top = Math.min(HIGHEST, Math.max(top, p[1] + 1));
  }, (a) => (stowed[a] ? lod.pos : vert));
  const count = area.length;
  const used = [...new Set(tri)];
  let posed; // where each place is in the pose last asked for...
  let away; // ...and whether the skin there is shrunk in it
  const put = (at) => {
    if (!at.posed) {
      lay(at, used);
      at.posed = new Float32Array(count * 3);
      at.away = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        const [a, b, c] = [tri[i * 3], tri[i * 3 + 1], tri[i * 3 + 2]];
        const [u, v] = [uv[i * 2], uv[i * 2 + 1]];
        for (let k = 0; k < 3; k++) at.posed[i * 3 + k] = vert[a * 3 + k] * (1 - u - v) + vert[b * 3 + k] * u + vert[c * 3 + k] * v;
        at.away[i] = shrunk(a, b, c) ? 1 : 0;
      }
    }
    posed = at.posed;
    away = at.away;
  };
  /** How far what was filled in stands out of the skin across the ground in a pose, at his height, were its radius `k`. */
  const beyond = (f, at) => {
    const off = plans.get(at);
    const a = place(f.near, at);
    const b = place(f.far, at);
    const steps = Math.min(8, Math.ceil(apart(a, b) / 0.15));
    return (k) => {
      let most = 0;
      for (let i = 0; i <= steps; i++) {
        const t = steps ? i / steps : 0;
        for (const d of DIRS) {
          const y = a[1] + (b[1] - a[1]) * t + d[1] * k;
          if (y > LOW && y < HIS) most = Math.max(most, off(a[0] + (b[0] - a[0]) * t + d[0] * k, a[2] + (b[2] - a[2]) * t + d[2] * k));
        }
      }
      return most;
    };
  };
  /** It, as broad as it can be and stand out of the skin in next to none of the poses; nothing where it leaves the skin altogether. */
  const held = (f) => {
    const broadestIn = (some) => some.flatMap((at) => {
      const swell = swellOf(at.mats, f.grows);
      if (swell < 0.1) return []; // (put away)
      const out = beyond(f, at);
      if (out(f.r * swell) <= ASIDE) return [];
      let k = f.r * swell;
      while (k > 0.03 && out(k) > ASIDE * 0.7) k *= 0.9;
      return [k > 0.03 ? k / Math.max(0.05, swell) : 0];
    }).sort((x, y) => x - y);
    const r = Math.min(broadestIn(poses)[Math.floor(poses.length * ASTRAY)] ?? Infinity, broadestIn(lived)[Math.floor(lived.length * TURNED)] ?? Infinity);
    if (r === Infinity) return [f];
    return r < Math.max(LEAST, f.r * 0.4) ? [] : [{ ...f, r }];
  };

  // 3. What lies bare is filled.
  const fits = [];
  const place = (f, { mats, morph }) => { // where an end stands in a pose
    const moved = [0, 0, 0];
    for (const [i, x, y, z] of f.morphs) {
      moved[0] += x * morph[i];
      moved[1] += y * morph[i];
      moved[2] += z * morph[i];
    }
    const o = [0, 0, 0];
    for (const [bone, w, x, y, z] of f.bones) {
      pointOn(mats, 0, bone, [x + moved[0], y + moved[1], z + moved[2]], P);
      o[0] += P.x * w;
      o[1] += P.y * w;
      o[2] += P.z * w;
    }
    return o;
  };
  const reach = model.parts.map(() => new Set()); // the bones that carry each part
  for (let v = 0; v < lod.verts; v++) for (let j = 0; j < 4; j++) if (lod.weights[v * 4 + j] > 12) reach[lod.part[v]].add(lod.bones[v * 4 + j]);
  /** Whether two parts grow together, and do not only lie against one another. */
  const joined = (a, b) => a === b || [...reach[a]].some((bone) => reach[b].has(bone));
  /** How an end that stands at `at` in the pose laid now goes in all of them: as the skin nearest it, its bones and its morphs each by their share; what is put away mostly (`put`) never with what is not, and by the skin of one part alone: a tail that lies against a foot goes with neither's other. */
  const carried = (at, r, { mats: M, morph }, put) => {
    const away = new Float32Array(lod.verts).fill(Infinity);
    let near = Infinity;
    let part = -1;
    for (let v = 0; v < lod.verts; v++) {
      if (!outer[v] || stowed[v] !== put) continue;
      away[v] = Math.hypot(vert[v * 3] - at[0], vert[v * 3 + 1] - at[1], vert[v * 3 + 2] - at[2]);
      if (away[v] < near) [near, part] = [away[v], lod.part[v]];
    }
    for (let v = 0; v < lod.verts; v++) if (lod.part[v] !== part) away[v] = Infinity;
    const soft = Math.max(0.1, r * 0.35);
    const share = new Float64Array(bones);
    const middle = new Float64Array(bones * 3); // of what each bone carries of it, at rest
    const moved = morphs.map(() => [0, 0, 0]);
    let all = 0;
    for (let v = 0; v < lod.verts; v++) {
      const d = (away[v] - near) / soft;
      if (d > 2.5) continue;
      const w = Math.exp(-d * d);
      all += w;
      for (let j = v * 4; j < v * 4 + 4; j++) {
        const its = (w * lod.weights[j]) / 255;
        share[lod.bones[j]] += its;
        for (let k = 0; k < 3; k++) middle[lod.bones[j] * 3 + k] += its * lod.pos[v * 3 + k];
      }
      morphs.forEach((m, i) => {
        for (let k = 0; k < 3; k++) moved[i][k] += m[v * 3 + k] * w;
      });
    }
    const first = [...share].map((w, bone) => [bone, w / all]).filter(([, w]) => w > 0.02).sort((x, y) => y[1] - x[1]).slice(0, 8);
    const sum = first.reduce((s, [, w]) => s + w, 0);
    const by = first.map(([bone, w]) => [bone, mm(w / sum), ...[0, 1, 2].map((k) => middle[bone * 3 + k] / share[bone])]);
    const goes = moved.flatMap((m, i) => (Math.hypot(...m) / all > 0.01 ? [[i, ...m.map((x) => mm(x / all))]] : []));
    // what it lies off the middle of that skin is carried by those bones together
    const o = place({ bones: by, morphs: goes }, { mats: M, morph });
    const m = new Float64Array(12);
    for (const [bone, w] of by) for (let k = 0; k < 12; k++) m[k] += M[bone * 12 + k] * w;
    const [a, b, c, , d, e, f, , g, i, j] = m;
    const det = a * (e * j - f * i) - b * (d * j - f * g) + c * (d * i - e * g);
    if (Math.abs(det) < 1e-4) return null;
    const [x, y, z] = [at[0] - o[0], at[1] - o[1], at[2] - o[2]];
    const aside = [
      (x * (e * j - f * i) + y * (c * i - b * j) + z * (b * f - c * e)) / det,
      (x * (f * g - d * j) + y * (a * j - c * g) + z * (c * d - a * f)) / det,
      (x * (d * i - e * g) + y * (b * g - a * i) + z * (a * e - b * d)) / det,
    ];
    if (Math.hypot(...aside) > r + 0.3) return null; // (bones that pull against one another: set so far off, it would leave its skin in every other pose)
    return { bones: by.map(([bone, w, ...p]) => [bone, w, ...p.map((v, k) => mm(v + aside[k]))]), morphs: goes, part };
  };
  const amount = (y) => (y < HIS ? 1 : y < BLADE ? 0.3 : 0.15);
  const slackAt = (y) => (y < BLADE ? SLACK : FAR);
  const counts = (i, y) => !away[i] && y >= LOW && (y <= BLADE || owed[i]);
  /** How much worse a place is that lies `gap` metres from the nearest capsule than one at its very skin: he goes that much further into it, where a whole limb's end is bare. */
  const worse = (gap) => 1 + 6 * Math.min(1, Math.max(0, gap - SLACK) / 0.5);
  /** What of its skin lies bare in a pose, and how much of it can be met there: the places (`bare`), where each is, how far it lies from the nearest capsule, and what they weigh together (`sum`). */
  const tally = (all, bare, spots, gaps) => {
    let [sum, plain, most, where] = [0, 0, 0, -1];
    bare.forEach((i, n) => {
      const y = spots[n * 3 + 1];
      const w = area[i] * amount(y);
      if (y < HIS && gaps[n] > most) [most, where] = [gaps[n], i];
      plain += w;
      sum += w * worse(gaps[n]);
    });
    return { bare, spots, gaps, sum, plain, all, most, where };
  };
  const fitted = (fits, at) => fits.map((f) => [place(f.near, at), place(f.far, at), broad(f, at)]).filter(low);
  const bareOf = (at) => {
    put(at);
    const near = [...ownLeft(at, radius), ...fitted(fits, at)];
    const covers = asked(near);
    const [bare, spots, gaps] = [[], [], []];
    let all = 0;
    let last = 0;
    for (let i = 0; i < count; i++) {
      const y = posed[i * 3 + 1];
      if (!counts(i, y)) continue;
      const slack = slackAt(y);
      all += area[i] * amount(y);
      if (near.length && covers(posed, i * 3, last, slack)) continue;
      let k = 0;
      while (k < near.length && !covers(posed, i * 3, k, slack)) k++;
      if (k < near.length) {
        last = k;
        continue;
      }
      bare.push(i);
      spots.push(posed[i * 3], y, posed[i * 3 + 2]);
      gaps.push(near.reduce((least, [a, b, r]) => Math.min(least, gapTo(posed, i * 3, a, b, r)), Infinity));
    }
    return tally(all, bare, spots, gaps);
  };
  /** The same once `more` have been filled in: only what was bare before is asked again. */
  const stillBare = (look, at, more) => {
    const near = fitted(more, at);
    if (!near.length) return look;
    const [bare, spots, gaps] = [[], [], []];
    look.bare.forEach((i, n) => {
      const gap = near.reduce((least, [a, b, r]) => Math.min(least, gapTo(look.spots, n * 3, a, b, r)), look.gaps[n]);
      if (gap <= slackAt(look.spots[n * 3 + 1])) return;
      bare.push(i);
      spots.push(look.spots[n * 3], look.spots[n * 3 + 1], look.spots[n * 3 + 2]);
      gaps.push(gap);
    });
    return tally(look.all, bare, spots, gaps);
  };
  const lookAll = () => poses.map(bareOf);
  const share = (looks, of) => looks.reduce((s, l) => s + l[of], 0) / Math.max(1e-9, looks.reduce((s, l) => s + l.all, 0));
  const worst = (looks) => Math.max(...looks.map((l) => l.sum / Math.max(1e-9, l.all)));
  let looks = lookAll();
  const first = share(looks, 'plain');
  const capOf = Math.max(0.5, model.height * 0.1);
  const done = new Map();
  const said = [];
  for (let round = 0; round < ROUNDS; round++) {
    let now = -1; // the pose that shows the most of it, a standing one before a blow
    const worth = (i) => looks[i].sum * (/^idle/.test(poses[i].name) ? 6 : /^walk/.test(poses[i].name) ? 4 : poses[i].loop ? 2 : 1);
    for (let i = 0; i < poses.length; i++) if ((done.get(i) ?? 0) < AGAIN && looks[i].sum > Math.max(PALM, looks[i].all * ENOUGH) && (now < 0 || worth(i) > worth(now))) now = i;
    if (now < 0) break;
    done.set(now, (done.get(now) ?? 0) + 1);
    const at = poses[now];
    put(at);
    lay(at);
    const flesh = fleshNow();
    const pick = new Map(); // one place to a hand's breadth
    looks[now].bare.forEach((i, n) => {
      const p = [posed[i * 3], posed[i * 3 + 1], posed[i * 3 + 2]];
      if (flesh.deep(flesh.cell(...p)) > h * 3) return;
      const key = p.map((v) => Math.round(v / Math.max(0.1, h))).join();
      const had = pick.get(key);
      const w = area[i] * amount(p[1]) * worse(looks[now].gaps[n]);
      if (had) had.w += w;
      else pick.set(key, { p, w });
    });
    const points = [...pick.values()];
    const total = points.reduce((s, p) => s + p.w, 0);
    if (!total) continue;
    const balls = new Map(); // for each the largest ball in the flesh that comes to it
    const size = (c) => Math.min(flesh.deep(c), capOf);
    for (const { p } of points) {
      let c = flesh.cell(...p);
      for (;;) {
        let [best, most] = [c, size(c)];
        for (const d of flesh.sides) {
          const s = size(c + d);
          if (s > most + 1e-6 && apart(flesh.at(c + d), p) <= s + h) [best, most] = [c + d, s];
        }
        if (best === c) break;
        c = best;
      }
      if (!balls.has(c)) balls.set(c, { at: flesh.at(c), r: Math.max(LEAST, size(c) + AIR * 0.4) });
    }
    const kept = []; // no two that are as good as one
    for (const b of [...balls.values()].sort((x, y) => y.r - x.r)) if (!kept.some((k) => apart(k.at, b.at) < Math.max(h * 1.5, k.r * 0.2))) kept.push(b);
    const within = (a, b, r) => {
      const n = Math.ceil(apart(a, b) / (h * 1.5));
      for (let s = 1; s < n; s++) if (flesh.deep(flesh.cell(...[0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * s) / n))) + AIR * 0.8 < r) return false;
      return true;
    };
    const longest = (b) => Math.max(1.2, b.r * 3);
    const gain = (list, a, b, r) => {
      let g = 0;
      for (const p of list) if (p.w && gapTo(p.p, 0, a, b, r) <= slackAt(p.p[1])) g += p.w;
      return g;
    };
    for (const b of kept) {
      b.near = points.filter((p) => apart(p.p, b.at) < longest(b) + b.r + SLACK);
      b.ends = kept.filter((e) => apart(e.at, b.at) >= h && apart(e.at, b.at) <= longest(b) && Math.min(b.r, e.r) >= Math.max(b.r, e.r) * 0.6);
    }
    let rest = total;
    const made = [];
    while (rest > total * 0.03 && made.length < MOST) {
      const scored = kept.map((b) => [gain(b.near, b.at, b.at, b.r), b]).sort((x, y) => y[0] - x[0]).slice(0, 8);
      let best = null;
      for (const [g, b] of scored) {
        if (!g) continue;
        if (!best || g > best.g) best = { g, a: b.at, b: b.at, r: b.r };
        for (const e of b.ends) {
          const r = Math.min(b.r, e.r);
          const both = gain(b.near, b.at, e.at, r);
          if (both > best.g * 1.02 && within(b.at, e.at, r)) best = { g: both, a: b.at, b: e.at, r };
        }
      }
      if (!best || best.g < Math.max(total * 0.006, 0.01)) break;
      for (const p of points) if (p.w && gapTo(p.p, 0, best.a, best.b, best.r) <= slackAt(p.p[1])) p.w = 0;
      rest -= best.g;
      const holds = []; // the skin it lies against here
      for (let i = 0; i < count; i++) if (Math.abs(gapTo(posed, i * 3, best.a, best.b, best.r)) < Math.max(0.1, best.r * 0.15)) holds.push(i);
      const by = new Map(); // the part it is of, and the bone that carries most of it
      for (const i of holds) {
        const key = lod.part[tri[i * 3]] * 1000 + heavy[tri[i * 3]];
        by.set(key, (by.get(key) ?? 0) + area[i]);
      }
      const key = [...by].sort((x, y) => y[1] - x[1])[0]?.[0];
      if (key === undefined) continue;
      const put = stowed[tri[holds.find((i) => lod.part[tri[i * 3]] * 1000 + heavy[tri[i * 3]] === key) * 3]];
      const near = carried(best.a, best.r, at, put);
      const far = best.a === best.b ? near : carried(best.b, best.r, at, put);
      if (!near || !far) continue;
      const end = joined(near.part, far.part) ? far : near;
      const grows = [...near.bones, ...end.bones].map(([bone, w]) => [bone, w / 2]);
      const swell = swellOf(at.mats, grows);
      if (swell < 0.5) continue; // (what is drawn in to a little of itself is fitted where it is out: here the air a capsule may take would grow with it)
      made.push({ near, far: end, grows, r: best.r / swell, holds, part: Math.floor(key / 1000), bone: key % 1000, pose: at.name, out: [] });
    }
    // one that stands out of its own skin in the poses is drawn in by as much as it mostly does
    for (const other of poses) {
      put(other);
      for (const f of made) {
        const a = place(f.near, other);
        const b = place(f.far, other);
        const r = broad(f, other);
        if (Math.min(a[1], b[1]) - r > HIS) continue;
        const gaps = f.holds.map((i) => gapTo(posed, i * 3, a, b, r)).sort((x, y) => x - y);
        f.out.push(-gaps[Math.floor(gaps.length * 0.1)]);
      }
    }
    for (const f of made) {
      const out = f.out.sort((x, y) => x - y)[Math.floor(f.out.length * 0.9)] ?? 0;
      const spare = Math.max(AIR * 1.5, f.r * 0.12);
      if (out > spare) f.r = Math.max(LEAST, f.r - (out - spare * 0.7));
    }
    const sound = made.flatMap((f) => {
      const [whole] = held(f);
      if (whole) return [whole];
      return f.near === f.far ? [] : [f.near, f.far].flatMap((end) => held({ ...f, near: end, far: end })); // (a long one that the skin bends away from: its two ends by themselves)
    });
    const was = looks[now].sum;
    fits.push(...sound);
    looks = looks.map((l, i) => stillBare(l, poses[i], sound));
    if (looks[now].sum > was * 0.8) done.set(now, AGAIN); // (what is left of it there is not to be held)
    said.push(`${at.name} ${Math.round(at.frame)}: ${fits.length}, ${(worst(looks) * 100).toFixed(0)}%`);
  }
  // What the later ones have made needless is taken out again.
  const filled = fits.length;
  const on = new Map(); // what of a pose's skin only these cover, by which of them do
  const only = fits.map(() => new Float64Array(poses.length)); // what each alone covers, in each pose...
  const may = new Float64Array(poses.length); // ...and how much of it that pose can do without
  const skips = Math.ceil(poses.length / 90); // (they are looked at in no more poses than that: it is most of the work)
  poses.forEach((at, pose) => {
    if (pose % skips) return;
    put(at);
    let met = 0;
    const its = ownLeft(at, radius);
    const mine = fits.map((f) => [place(f.near, at), place(f.far, at), broad(f, at)]);
    const [byOwn, byMine] = [asked(its), asked(mine)];
    let last = 0;
    for (let i = 0; i < count; i++) {
      const y = posed[i * 3 + 1];
      if (!counts(i, y)) continue;
      const slack = slackAt(y);
      const w = area[i] * amount(y);
      met += w;
      if (its.length && byOwn(posed, i * 3, last, slack)) continue;
      let k = 0;
      while (k < its.length && !byOwn(posed, i * 3, k, slack)) k++;
      if (k < its.length) {
        last = k;
        continue;
      }
      const by = [];
      for (let j = 0; j < mine.length; j++) if (byMine(posed, i * 3, j, slack)) by.push(j);
      if (!by.length) continue;
      if (by.length === 1) {
        let gap = Infinity;
        for (const [a, b, r] of its) gap = Math.min(gap, gapTo(posed, i * 3, a, b, r));
        mine.forEach(([a, b, r], j) => j !== by[0] && (gap = Math.min(gap, gapTo(posed, i * 3, a, b, r))));
        only[by[0]][pose] += w * worse(gap);
        continue;
      }
      const key = `${pose}:${by.join()}`;
      const had = on.get(key);
      if (had) had.w += w * 2;
      else on.set(key, { by, w: w * 2, pose });
    }
    may[pose] = Math.max(PALM, met * SPARE);
  });
  const of = fits.map(() => []);
  for (const some of on.values()) for (const j of some.by) of[j].push(some);
  const spared = new Set();
  const cost = (j) => only[j].reduce((most, v, pose) => Math.max(most, v / Math.max(1e-9, may[pose])), 0);
  while (spared.size < fits.length) {
    let [j, least] = [-1, Infinity];
    for (let i = 0; i < fits.length; i++) {
      if (spared.has(i)) continue;
      const k = cost(i);
      if (k < least) [j, least] = [i, k];
    }
    if (j < 0 || least > 1) break;
    spared.add(j);
    only[j].forEach((v, pose) => {
      may[pose] -= v;
    });
    for (const some of of[j]) {
      some.by = some.by.filter((i) => i !== j);
      if (some.by.length === 1) only[some.by[0]][some.pose] += some.w;
    }
  }
  fits.splice(0, fits.length, ...fits.filter((_, i) => !spared.has(i)));
  looks = lookAll();
  const deepest = poses.map((at, i) => ({ at, ...looks[i] })).sort((x, y) => y.most - x.most)[0];
  const bared = deepest.where < 0 ? '' : `, ${model.parts[lod.part[tri[deepest.where * 3]]].name} ${deepest.most.toFixed(2)} m from one (${deepest.at.name} ${Math.round(deepest.at.frame)})`;
  log(`${model.id}: of the skin he can meet ${(first * 100).toFixed(1)}% lay bare, ${(share(looks, 'plain') * 100).toFixed(1)}% does${bared}; ${slim.size} drawn in, ${fits.length} filled in of ${filled} (${said.join('; ')}); ${((Date.now() - began) / 1000).toFixed(0)} s`);
  const end = (e) => (e.morphs.length ? [e.bones, e.morphs] : [e.bones]);
  const limbs = [];
  const fit = fits.map((f) => {
    const name = limb(model.parts[f.part].name, model.bones[f.bone].name);
    if (name && !limbs.includes(name)) limbs.push(name);
    return [f.part, name ? model.parts.length + limbs.indexOf(name) : f.part, mm(f.r), end(f.near), end(f.far)];
  });
  return { slim: Object.fromEntries(slim), fit, limbs };
}

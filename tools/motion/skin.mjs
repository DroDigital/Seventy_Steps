/**
 * A body's mesh carried by its bones as the game's own shader carries it (src/render/shaders/skin.ts: morphs, swells and dual
 * quaternions, so that a turned wrist looks here as it does there), in plain numbers. Its veils are a layer of their own.
 */

const FINE = 230; // pixels a picture is across from which the finest level of the mesh is drawn, as it stands near the lens

const morphed = (pos, offsets, weights) => {
  if (!offsets.length) return pos;
  const out = Float32Array.from(pos);
  offsets.forEach((d, k) => {
    const w = weights[k];
    if (w) for (let i = 0; i < d.length; i++) if (d[i]) out[i] += w * d[i];
  });
  return out;
};

const NEAR = 5; // points of the skin that stand for the place a blow landed on

/** The layers of `model` to draw, `size` pixels across: `{ lod, page, veil }`; `at(texels, morph)` gives each one's vertices as posed; `about(place, texels, morph, of)` a way to follow the skin that lies at `place` (that of the bones `of` alone, if they are given) as it is posed there. */
export function createSkin(game, model, size) {
  const step = game.swells(model) ? 16 : 8; // numbers a bone (modelPose.ts skinTexels)
  const globes = model.meta.globes !== undefined;
  const layers = [];
  const page = (model.skins.base ?? Object.values(model.skins)[0])[0];
  if (!game.isForm(model)) {
    const level = Math.min(model.lods.length - 1, size >= FINE ? 0 : 1);
    layers.push({ lod: model.lods[level], page: model.pages[page], veil: null, offsets: game.morphOffsets(model, level) });
  }
  if (game.isForm(model) || game.hasVeils(model)) {
    const laid = game.formOf(model);
    layers.push({ lod: laid.lod, page: model.pages[game.isForm(model) ? page : game.veilPage(model)], veil: laid.form, offsets: [] });
  }

  const carried = ({ lod, offsets }, texels, morph, only = null) => {
    const from = morphed(lod.pos, offsets, morph);
    const out = new Float32Array(from.length);
    for (let i = 0; i < (only ? only.length : lod.verts); i++) {
      const v = only ? only[i] : i;
      let [x, y, z] = [from[v * 3], from[v * 3 + 1], from[v * 3 + 2]];
      let [bx, by, bz, bw, ex, ey, ez, ew, sx, sy, sz, size] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
      for (let k = 0; k < 4; k++) {
        const w = lod.weights[v * 4 + k] / 255;
        if (!w) continue;
        const o = lod.bones[v * 4 + k] * step;
        let [qx, qy, qz, qw] = [texels[o], texels[o + 1], texels[o + 2], texels[o + 3]];
        size = texels[o + 7];
        if (step > 8) {
          const [a, b, c] = [texels[o + 8], globes ? texels[o + 8] : texels[o + 9], globes ? texels[o + 8] : texels[o + 10]];
          sx += w * (a * x + texels[o + 12]);
          sy += w * (b * y + texels[o + 13]);
          sz += w * (c * z + texels[o + 14]);
        }
        if (qx * bx + qy * by + qz * bz + qw * bw < 0) [qx, qy, qz, qw] = [-qx, -qy, -qz, -qw]; // the same turn by its nearer sign
        const [tx, ty, tz] = [texels[o + 4] / size, texels[o + 5] / size, texels[o + 6] / size];
        bx += w * qx; by += w * qy; bz += w * qz; bw += w * qw;
        ex += w * 0.5 * (tx * qw + ty * qz - tz * qy);
        ey += w * 0.5 * (ty * qw + tz * qx - tx * qz);
        ez += w * 0.5 * (tz * qw + tx * qy - ty * qx);
        ew -= w * 0.5 * (tx * qx + ty * qy + tz * qz);
      }
      const len = Math.hypot(bx, by, bz, bw) || 1e-5;
      bx /= len; by /= len; bz /= len; bw /= len; ex /= len; ey /= len; ez /= len; ew /= len;
      if (step > 8) [x, y, z] = [sx, sy, sz];
      const [cx, cy, cz] = [by * z - bz * y + bw * x, bz * x - bx * z + bw * y, bx * y - by * x + bw * z];
      out[v * 3] = size * (x + 2 * (by * cz - bz * cy) + 2 * (bw * ex - ew * bx + by * ez - bz * ey));
      out[v * 3 + 1] = size * (y + 2 * (bz * cx - bx * cz) + 2 * (bw * ey - ew * by + bz * ex - bx * ez));
      out[v * 3 + 2] = size * (z + 2 * (bx * cy - by * cx) + 2 * (bw * ez - ew * bz + bx * ey - by * ex));
    }
    return out;
  };
  const at = (texels, morph) => layers.map((l) => carried(l, texels, morph));
  const hangs = ({ lod }, v, of) => [0, 1, 2, 3].reduce((sum, k) => sum + (of.has(lod.bones[v * 4 + k]) ? lod.weights[v * 4 + k] : 0), 0) > 127;
  const about = (place, texels, morph, of = null) => {
    const near = at(texels, morph).flatMap((points, l) => Array.from({ length: points.length / 3 }, (_, v) => v).filter((v) => !of || hangs(layers[l], v, of)).map((v) => ({ l, v, far: Math.hypot(points[v * 3] - place[0], points[v * 3 + 1] - place[1], points[v * 3 + 2] - place[2]) })));
    const its = near.sort((a, b) => a.far - b.far).slice(0, NEAR);
    return (then, morphs) => {
      const mean = [0, 0, 0];
      layers.forEach((layer, l) => {
        const only = its.filter((n) => n.l === l).map((n) => n.v);
        if (!only.length) return;
        const points = carried(layer, then, morphs, only);
        for (const v of only) for (const c of [0, 1, 2]) mean[c] += points[v * 3 + c] / its.length;
      });
      return mean;
    };
  };
  return { layers, step, at, about };
}

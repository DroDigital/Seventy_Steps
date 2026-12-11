/** Broken wall sections share their lower edges and expose only the steps in their tops. */
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from '../core/geom';
import { DUNGEON } from '../data/tuning';
import { box, worldUv } from './meshKit';
import type { Rgb } from './palette';

export function ruinWall(min: V3, max: V3, c: Rgb, origin: { x: number; z: number }) {
  const [w, h, d] = [max.x - min.x, max.y - min.y, max.z - min.z];
  const alongX = w >= d;
  const length = alongX ? w : d;
  const seed = Math.abs(Math.round(min.x * 13 + min.z * 7));
  const sections: { start: number; width: number; height: number }[] = [];
  for (let t = 0, k = 0; t < length - 0.01; k++) {
    let width = Math.min(length - t, 2 + ((seed * (k + 5) * 31) % 100) / 50);
    // A short tail would add a cap inside the thickness of the next wall.
    if (length - t - width < DUNGEON.wall) width = length - t;
    const drop = (((seed + k * 7919) % 100) / 100) * Math.min(h - 2.6, 3.2);
    sections.push({ start: t, width, height: h - drop });
    t += width;
  }
  return mergeGeometries(sections.map(({ start, width, height }, index) => {
    const middle = start + width / 2;
    const x = alongX ? min.x + middle : (min.x + max.x) / 2;
    const z = alongX ? (min.z + max.z) / 2 : min.z + middle;
    const geo = box(alongX ? width : w, height, alongX ? d : width, x, min.y + height / 2, z, c, 1);
    const position = geo.getAttribute('position');
    const normal = geo.getAttribute('normal');
    const before = Math.min(height, sections[index - 1]?.height ?? 0);
    const after = Math.min(height, sections[index + 1]?.height ?? 0);
    for (let i = 0; i < position.count; i++) {
      const end = alongX ? normal.getX(i) : normal.getZ(i);
      if (end === 0) continue;
      const hidden = end < 0 ? before : after;
      const y = position.getY(i) - min.y;
      position.setY(i, min.y + hidden + (height - hidden) * y / height);
    }
    return worldUv(geo, origin);
  }));
}

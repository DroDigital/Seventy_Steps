/**
 * A realm from above, as an SVG (tools/land.mjs `--maps`): its lie, woods and houses, its roads and places, and every post out of doors, so that
 * a line, a clump, a hole or a post in a silly place is seen at a look (docs/LEVEL_DESIGN.md, "The open ground"). North is up and east to the
 * left, as the game's own map has it.
 */

import { getEntity } from '../src/data/registry';
import type { RegionDef } from '../src/data/regions';
import { worldLayout, type SpawnPoint } from '../src/world/placements';
import { regionPlan } from '../src/world/regionPlan';
import { surface } from '../src/world/terrain';
import { regionRect } from '../src/world/worldMap';
import { placesOfNote } from './landMeasure';

const PX = 1060;

/** Two letters for a creature, told below the map. */
const short = (id: string): string => id.split('_').map((w) => w[0]).join('').slice(0, 3).padEnd(2, id[1]);

export function landMap(region: RegionDef, all: readonly SpawnPoint[], keep: (s: SpawnPoint) => boolean): string {
  const r = regionRect(region);
  const size = Math.max(r.x1 - r.x0, r.z1 - r.z0);
  const k = PX / size;
  const X = (x: number): string => ((r.x1 - x) * k + 20).toFixed(1);
  const Z = (z: number): string => ((r.z1 - z) * k + 20).toFixed(1);
  const plan = regionPlan(region);
  const out: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="1100" style="background:#fff;font:10px sans-serif">`];
  const cell = size / 64;
  const hs: number[] = [];
  for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) hs.push(surface(r.x0 + (i + 0.5) * cell, r.z0 + (j + 0.5) * cell));
  const [lo, hi] = [Math.min(...hs), Math.max(...hs)];
  for (let i = 0; i < 64; i++) for (let j = 0; j < 64; j++) {
    const v = Math.round(205 + (45 * (hs[i * 64 + j]! - lo)) / Math.max(1, hi - lo));
    out.push(`<rect x="${X(r.x0 + (i + 1) * cell)}" y="${Z(r.z0 + (j + 1) * cell)}" width="${cell * k + 0.5}" height="${cell * k + 0.5}" fill="rgb(${v},${v},${v - 12})"/>`);
  }
  for (const road of plan.roads) out.push(`<polyline points="${road.pts.map((p) => `${X(p.x)},${Z(p.z)}`).join(' ')}" fill="none" stroke="${road.street ? '#b9a98a' : '#a07c48'}" stroke-width="${road.width * k}"/>`);
  for (const p of [...plan.props.values()].flat()) {
    if (p.kind === 'tree' || p.kind === 'pine') out.push(`<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="${2.2 * k}" fill="#6d9a62" opacity="0.6"/>`);
    else if (p.kind === 'house') out.push(`<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="${4.5 * k}" fill="#8d7f86"/>`);
    else if (p.kind === 'grave' || p.kind === 'ruin' || p.kind === 'monolith' || p.kind === 'pillar') out.push(`<circle cx="${X(p.x)}" cy="${Z(p.z)}" r="${1.1 * k}" fill="#777"/>`);
  }
  const w = worldLayout();
  for (const d of w.dungeons) if (d.layout.region === region.id) out.push(`<rect x="${X(d.layout.rect.x1)}" y="${Z(d.layout.rect.z1)}" width="${(d.layout.rect.x1 - d.layout.rect.x0) * k}" height="${(d.layout.rect.z1 - d.layout.rect.z0) * k}" fill="#555" opacity="0.45"/>`);
  for (const a of w.arenas) if (a.region === region.id) out.push(`<circle cx="${X(a.x)}" cy="${Z(a.z)}" r="${a.radius * k}" fill="#a33" opacity="0.3"/>`);
  for (const f of plan.features) out.push(`<circle cx="${X(f.x)}" cy="${Z(f.z)}" r="${f.r * k}" fill="none" stroke="${f.kind === 'camp' ? '#c60' : '#999'}" stroke-dasharray="3 3"/>`);
  for (const p of placesOfNote(region)) out.push(`<text x="${X(p.x)}" y="${Z(p.z)}" fill="#334" font-size="9" text-anchor="middle" dy="-8">${p.id.replace(/^[a-z]+_/, '')}</text>`);
  for (const s of w.signs) if (s.region === region.id) out.push(`<circle cx="${X(s.x)}" cy="${Z(s.z)}" r="${30 * k}" fill="none" stroke="#2a8" stroke-width="1.5"/><text x="${X(s.x)}" y="${Z(s.z)}" fill="#2a8" font-size="16" text-anchor="middle" dy="5">✦</text>`);
  for (const g of w.gates) if (g.region === region.id) out.push(`<text x="${X(g.x)}" y="${Z(g.z)}" fill="#26c" font-size="16" text-anchor="middle" dy="5">◎</text>`);
  const posts = all.filter((s) => s.region === region.id && !/^(room|ally|npc)/.test(s.id) && keep(s));
  for (const s of posts) {
    const def = getEntity(s.entity);
    const great = def?.tier === 'greater';
    const colour = def?.hidden ? '#bbb' : s.id.startsWith('boss') ? '#900' : s.id.startsWith('poi:') ? '#e80' : /:w/.test(s.id) ? '#d02' : s.does ? '#b0c' : '#04c';
    const [x, z] = [X(s.at.x), Z(s.at.z)];
    out.push(`<circle cx="${x}" cy="${z}" r="${great ? 6 : 4}" fill="${colour}" stroke="${great ? '#000' : '#fff'}" stroke-width="${great ? 1.5 : 0.8}"/>`);
    out.push(`<line x1="${x}" y1="${z}" x2="${X(s.at.x + Math.sin(s.at.yaw) * 5)}" y2="${Z(s.at.z + Math.cos(s.at.yaw) * 5)}" stroke="${colour}" stroke-width="1.5"/>`);
    out.push(`<text x="${x}" y="${z}" dx="7" dy="3" fill="${colour}" font-size="9">${short(s.entity)}</text>`);
  }
  const kinds = [...new Set(posts.map((s) => s.entity))].map((id) => `${short(id)} ${id} ${posts.filter((s) => s.entity === id).length}`);
  out.push(`<rect x="0" y="1082" width="1100" height="18" fill="#fff"/><text x="20" y="1095" fill="#222" font-size="11">${region.id}: ${posts.length} posts. blue: as laid, purple: moved apart, red: new, orange: a place's guard, grey: unseen, ringed: greater. ${kinds.join(', ')}</text></svg>`);
  return out.join('');
}

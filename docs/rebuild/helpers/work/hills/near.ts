import { worldLayout } from '/home/user/Seventy_Steps/src/world/placements';
import { ground } from '/home/user/Seventy_Steps/src/world/terrain';
const w:any = worldLayout();
console.log(Object.keys(w).join(' '));
for (const id of ['hound_churchyard','swamp_tomb','sentinel_hill','whateley_farm','akeley']) {
  const D = w.dungeons.find((d:any)=>d.layout.def.id===id); const L=D.layout; const rc=L.rect;
  const e=L.rooms[0];
  const off = e.half; const dir=e.def.dir;
  const v:any={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]}[dir as string];
  const ex=e.x+v[0]*off, ez=e.z+v[1]*off;
  console.log('=====',id,'region',L.region,'rect',JSON.stringify(rc),'entrance door',ex.toFixed(1),ez.toFixed(1),'dir',dir,'base',L.base);
  console.log(' frame rect x',(rc.x0-ex).toFixed(0),(rc.x1-ex).toFixed(0),'z',(rc.z0-ez).toFixed(0),(rc.z1-ez).toFixed(0));
  const near=(x:number,z:number)=>Math.hypot(Math.max(rc.x0-x,0,x-rc.x1),Math.max(rc.z0-z,0,z-rc.z1));
  const list:any[]=[];
  for (const k of Object.keys(w)) { const a=w[k]; if(!Array.isArray(a)) continue; for(const q of a){ const p=q.at??q; if(p&&typeof p.x==='number'&&typeof p.z==='number'&& k!=='props'&&k!=='spawns'&&k!=='trees'&&k!=='decor'){ const d=near(p.x,p.z); if(d<130) list.push([k,q.id??q.name??q.kind??q.feature??'', (p.x-ex).toFixed(0),(p.z-ez).toFixed(0),'d'+d.toFixed(0), q.radius?('r'+q.radius):'']); } } }
  const seen=new Set(); for(const l of list.sort((a,b)=>+a[4].slice(1)-+b[4].slice(1))){const s=l.join(' '); if(seen.has(s))continue; seen.add(s); if(seen.size<60)console.log('  ',s);}
  // heights
  console.log(' ground about it (rows z, cols x) relative to base');
  const xs:number[]=[];for(let x=rc.x0-60;x<=rc.x1+60;x+=20)xs.push(x);
  console.log('      '+xs.map(x=>(x-ex).toFixed(0).padStart(5)).join(''));
  for(let z=rc.z0-60;z<=rc.z1+60;z+=16){console.log((z-ez).toFixed(0).padStart(5)+' '+xs.map(x=>(ground(x,z)-L.base).toFixed(1).padStart(5)).join(''));}
}

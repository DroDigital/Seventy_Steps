import { worldLayout } from '/home/user/Seventy_Steps/src/world/placements';
import { ground } from '/home/user/Seventy_Steps/src/world/terrain';
const D:any={n:[0,1],e:[1,0],s:[0,-1],w:[-1,0]};
const w:any = worldLayout();
for (const id of ['hound_churchyard','swamp_tomb','sentinel_hill','whateley_farm','akeley']) {
  const L = w.dungeons.find((d:any)=>d.layout.def.id===id).layout; const rc=L.rect; const e=L.rooms[0];
  const v=D[e.def.dir]; const ex=e.x+v[0]*e.half, ez=e.z+v[1]*e.half;
  console.log('=====',id,'faces',e.def.dir,'door world',ex,ez,'base',L.base.toFixed(1),'PLAN x',(ex-rc.x1),(ex-rc.x0),'z',(ez-rc.z1),(ez-rc.z0));
  const near=(x:number,z:number)=>Math.hypot(Math.max(rc.x0-x,0,x-rc.x1),Math.max(rc.z0-z,0,z-rc.z1));
  const list:any[]=[];
  for (const k of ['signs','gates','tomes','arenas','pads','dungeons']) for(const q of w[k]??[]){ const p=q.at??q; if(typeof p.x!=='number')continue; const d=near(p.x,p.z); if(d>0&&d<120) list.push([d,k,q.id??q.name??'',(ex-p.x).toFixed(0),(ez-p.z).toFixed(0)]); }
  for (const o of w.dungeons){const r=o.layout.rect; if(o.layout.def.id===id)continue; const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2; if(near(cx,cz)<200)list.push([near(cx,cz),'DUNGEON',o.layout.def.id,`${ex-r.x1}..${ex-r.x0}`,`${ez-r.z1}..${ez-r.z0}`]);}
  for(const l of list.sort((a,b)=>a[0]-b[0]).slice(0,14)) console.log('   ',l.map((q:any)=>typeof q==='number'?q.toFixed(0):q).join(' '));
  const x0=ex-rc.x1-80,x1=ex-rc.x0+80,z0=ez-rc.z1-80,z1=ez-rc.z0+80;
  const xs:number[]=[];for(let x=x0;x<=x1;x+=16)xs.push(x);
  console.log('   z\\x '+xs.map(x=>x.toFixed(0).padStart(5)).join(''));
  for(let z=z0;z<=z1;z+=16)console.log(z.toFixed(0).padStart(6)+' '+xs.map(x=>(ground(ex-x,ez-z)-L.base).toFixed(1).padStart(5)).join(''));
}

import { worldLayout } from '/home/user/Seventy_Steps/src/world/placements';
const w:any = worldLayout();
for (const id of ['hound_churchyard','swamp_tomb','sentinel_hill','whateley_farm','akeley']) {
  const D = w.dungeons.find((d:any)=>d.layout.def.id===id); const L=D.layout; const rc=L.rect;
  const e=L.rooms[0];
  console.log(id, 'dir',e.def.dir,'axis',e.axis,'centre',e.x,e.z,'half',e.half,'rect',JSON.stringify(rc), Object.keys(e).join(','), JSON.stringify(e.doors??e.sides??'').slice(0,400));
}

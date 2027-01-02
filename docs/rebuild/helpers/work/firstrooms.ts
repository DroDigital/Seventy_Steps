import { DUNGEONS } from '/home/user/Seventy_Steps/src/data/dungeons';
const all: any[] = Array.isArray(DUNGEONS) ? DUNGEONS as any : Object.values(DUNGEONS as any);
for (const d of all) console.log(`${d.id}/${d.rooms[0].id}`);

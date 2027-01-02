import { createServer } from '/home/user/Seventy_Steps/node_modules/vite/dist/node/index.js';
import { readFileSync, writeFileSync } from 'node:fs';
const S='$S';
const ids = readFileSync(S+'/work/earth_ids.txt','utf8').trim().split('\n');
const vite = await createServer({ root:'/home/user/Seventy_Steps', server:{middlewareMode:true}, appType:'custom', logLevel:'error', cacheDir:S+'/work/vitecache' });
const m = await vite.ssrLoadModule('/src/data/models/index.ts');
const k = await vite.ssrLoadModule('/src/data/setKits.ts');
const all={};
for (const id of ids) {
  const a=m.MODEL_INFO?.[id], b=k.SET_KITS?.[id];
  all[id]={model:a,kit:b};
  console.log(id, a?'MODEL '+JSON.stringify(a):'', b?'KIT '+JSON.stringify(b):'');
}
writeFileSync(S+'/work/earth_info.json',JSON.stringify(all,null,1));
await vite.close();

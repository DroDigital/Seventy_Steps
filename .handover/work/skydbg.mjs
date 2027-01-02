// what the page is at after the tool's teleport to Vermont
const { openGame, pageOptions } = await import('/home/user/Seventy_Steps/tools/shot_page.mjs');
const args = process.argv.slice(2);
const { browser, page } = await openGame(args[0], { ...pageOptions(args), errors: true });
const say = async (k) => console.log(k, JSON.stringify(await page.evaluate(() => { const g = window.game, t = g.ecs.c.transform.get(g.player.id).pos; return { frame: g.frame, region: g.overworld?.region, chunk: g.overworld?.chunk, pos: [t.x, t.y, t.z].map(Math.round), mode: g.mode, dungeon: !!g.dungeon, dead: g.ecs.c.dead.has(g.player.id), bodies: [...document.querySelectorAll('body > div')].filter((d) => d.offsetParent !== null || d.style.display === 'block').map((d) => d.id || d.className).slice(0, 12) }; })));
await say('opened');
await page.evaluate(async () => {
  const { REGIONS } = await import('/src/data/regions.ts'); const { regionRect } = await import('/src/world/worldMap.ts'); const { teleport } = await import('/src/systems/checkpoints.ts');
  const r = regionRect(REGIONS.find((q) => q.id === 'vermont')); console.log(JSON.stringify(r));
  teleport(window.game, { x: r.x0 + 700, z: r.z0 + 700, yaw: 0 }); window.__r = r;
});
console.log(JSON.stringify(await page.evaluate(() => window.__r)));
for (let i = 0; i < 9; i++) { await page.waitForTimeout(8000); await say(i); }
await browser.close();

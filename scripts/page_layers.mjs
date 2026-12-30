// Lists what lies on the page of the running game: its layers, with their places in the stack. node page_layers.mjs
import { openGame, blind } from '/home/user/Seventy_Steps/tools/shot_page.mjs';
const { browser, page } = await openGame('http://127.0.0.1:5173', { near: 1, errors: true });
await page.waitForTimeout(6000);
console.log(JSON.stringify(await page.evaluate(() => [...document.body.children].map((e) => { const s = getComputedStyle(e); return [e.tagName, e.id || Object.keys(e.dataset).join('+') || e.className || '', 'z ' + s.zIndex, s.position, s.display, 'op ' + s.opacity, (e.textContent || '').trim().slice(0, 40)].join(' | '); })), null, 1));
await browser.close();

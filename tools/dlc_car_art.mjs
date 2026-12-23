/**
 * Store art for the Brassbound Motor Car cosmetic DLC (docs/CAR_DLC_UPLOAD_TEMPLATE.md).
 * Photographs the car in the coach house (`?mounts`) at 1920 x 1080, then composites the itch.io covers and Steam DLC capsules
 * using the game's own wordmark (`src/ui/logoArt.ts`) and `IM Fell English` title typography.
 *
 * 2026-12-23: three pictures, all of the coach house and with no one at the wheel, as asked (the investigator's figure was being
 * made anew). The picture is the game's own at 960 x 540, each pixel of it four of the screenshot's.
 *
 * Requires Playwright with Chromium (`npm i -D playwright` or PLAYWRIGHT_MODULE + CHROMIUM)
 * and the dev server running (`npm run dev`). Writes to `store/dlc-car/` (ignored by git).
 *
 *   node tools/dlc_car_art.mjs [http://localhost:5173]
 */

import { mkdirSync, writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:5173';
const out = 'store/dlc-car';
mkdirSync(`${out}/screenshots`, { recursive: true });
mkdirSync(`${out}/covers`, { recursive: true });

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : [])],
});

// 1. The coach house: what the lens looks at (metres, the car standing at 0), from which side, how high and how far
const VIEWS = {
  '01-front-three-quarter': { at: [0, 0.92, 0.1], yaw: 0.68, pitch: 0.12, radius: 4.9 },
  '02-rear-three-quarter': { at: [0, 0.9, -0.05], yaw: -2.4, pitch: 0.24, radius: 4.9 },
  '03-side-profile': { at: [0, 0.92, 0.12], yaw: -Math.PI / 2, pitch: 0.06, radius: 4.6 },
};
const AMBIENT = 0.35; // a little more of the room's light than the exhibit has, for the black enamel's sake
const coach = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await coach.goto(`${base}/?mounts`, { waitUntil: 'domcontentloaded' });
await coach.waitForFunction(() => window.exhibit, null, { timeout: 180_000 });
await coach.evaluate((lift) => {
  window.exhibit.size(540);
  window.exhibit.uniforms.uAmbient.value.addScalar(lift);
}, AMBIENT);
const photograph = (view) => coach.evaluate((v) => window.exhibit.photograph({ mount: 'automobile', driver: false, ride: [[1, 0]], ...v }), view);
for (const [name, view] of Object.entries(VIEWS)) {
  const uri = await photograph(view);
  const path = `${out}/screenshots/${name}.png`;
  writeFileSync(path, Buffer.from(uri.slice(uri.indexOf(',') + 1), 'base64'));
  console.log(path);
}
const heroUri = await photograph({ ...VIEWS['01-front-three-quarter'], radius: 7.6 }); // what the covers are cut from: the same side of it, from further off, so there is room about it
const CAR = { x: 0.476, y: 0.497, w: 0.325, h: 0.515 }; // where the car is in that picture: its middle and its size, as shares of the picture's
await coach.close();

// 2. Composite itch.io covers and Steam DLC capsules
const cpage = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' });
await cpage.goto(`${base}/?mounts`, { waitUntil: 'domcontentloaded' });
await cpage.waitForSelector('.mount-exhibit', { timeout: 60_000 });
await cpage.evaluate(() => document.fonts.ready);

const TARGETS = [
  ['itch-cover-630x500', 630, 500, 0.68, 0.5, 0.37, 0.78, 'full'],
  ['itch-social-1200x630', 1200, 630, 0.42, 0.5, 0.38, 0.54, 'full'],
  ['itch-wide-banner-2100x900', 2100, 900, 0.28, 0.5, 0.39, 0.44, 'full'],
  ['steam-header-460x215', 460, 215, 0.44, 0.5, 0.37, 0.48, 'compact'],
  ['steam-main-616x353', 616, 353, 0.52, 0.5, 0.37, 0.58, 'full'],
  ['steam-small-231x87', 231, 87, 0.52, 0.5, 0.42, 0.44, 'tiny'],
  ['steam-vertical-374x448', 374, 448, 0.78, 0.5, 0.36, 0.9, 'full'],
  ['steam-library-600x900', 600, 900, 0.8, 0.5, 0.38, 0.92, 'full'],
];

const made = await cpage.evaluate(async ({ heroUri, CAR, TARGETS }) => {
  const { buildLogoArt } = await import('/src/ui/logoArt.ts');
  const { LOGO, SETTLED } = await import('/src/ui/logoPlan.ts');
  const img = await new Promise((ok, bad) => Object.assign(new Image(), { onload() { ok(this); }, onerror: bad, src: heroUri }));
  const [lw, lh] = LOGO.size;
  const logo = Object.assign(document.createElement('canvas'), { width: lw, height: lh });
  const lg = logo.getContext('2d');
  const px = lg.createImageData(lw, lh);
  buildLogoArt().paint(px.data, SETTLED + 2);
  lg.putImageData(px, 0, 0);

  const files = {};
  for (const [name, w, h, share, cxNorm, cyNorm, carWShare, mode] of TARGETS) {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#040508');
    bg.addColorStop(0.55, '#070910');
    bg.addColorStop(1, '#050508');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    const scaleByCarW = (w * carWShare) / (img.width * CAR.w);
    const scaleByCarH = (h * (mode === 'tiny' ? 0.84 : 0.64)) / (img.height * CAR.h);
    let scale = Math.min(scaleByCarW, scaleByCarH);
    scale = w >= h ? Math.max(scale, w / img.width) : Math.max(scale, (w * 0.96) / (img.width * CAR.w * 1.08));
    const [dw, dh] = [img.width * scale, img.height * scale];
    const [dx, dy] = [w * cxNorm - dw * CAR.x, h * cyNorm - dh * CAR.y];
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, dx, dy, dw, dh);

    if (h > w) {
      const topBlend = g.createLinearGradient(0, Math.max(0, dy), 0, Math.max(0, dy) + dh * 0.25);
      topBlend.addColorStop(0, '#040508');
      topBlend.addColorStop(1, 'rgba(4,5,8,0)');
      g.fillStyle = topBlend;
      g.fillRect(0, 0, w, Math.max(0, dy) + dh * 0.26);
      const botEdge = dy + dh;
      const botBlend = g.createLinearGradient(0, botEdge - dh * 0.28, 0, botEdge);
      botBlend.addColorStop(0, 'rgba(5,5,8,0)');
      botBlend.addColorStop(1, '#050508');
      g.fillStyle = botBlend;
      g.fillRect(0, botEdge - dh * 0.28, w, h - (botEdge - dh * 0.28));
    }

    const topFade = g.createLinearGradient(0, 0, 0, h * 0.22);
    topFade.addColorStop(0, 'rgba(4, 5, 8, 0.58)');
    topFade.addColorStop(1, 'rgba(4, 5, 8, 0)');
    g.fillStyle = topFade;
    g.fillRect(0, 0, w, h * 0.24);

    const fade = g.createLinearGradient(0, mode === 'tiny' ? h * 0.22 : h * 0.48, 0, h);
    fade.addColorStop(0, 'rgba(5, 5, 8, 0)');
    fade.addColorStop(0.56, 'rgba(5, 5, 8, 0.78)');
    fade.addColorStop(1, 'rgba(4, 4, 6, 0.97)');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);

    if (w >= 370 && h >= 200) {
      g.strokeStyle = 'rgba(202, 158, 80, 0.30)';
      g.lineWidth = Math.max(1, Math.round(Math.min(w, h) * 0.0025));
      const inset = Math.round(Math.min(w, h) * 0.028);
      g.strokeRect(inset + 0.5, inset + 0.5, w - inset * 2 - 1, h - inset * 2 - 1);
    }

    const s = (w * share) / lw;
    const [logoW, logoH] = [lw * s, lh * s];
    if (mode === 'tiny') {
      g.imageSmoothingEnabled = false;
      g.drawImage(logo, (w - logoW) / 2, h * 0.14, logoW, logoH);
      g.imageSmoothingEnabled = true;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = `600 ${Math.round(h * 0.17)}px 'IM Fell English', Georgia, serif`;
      g.shadowColor = 'rgba(0, 0, 0, 0.95)';
      g.shadowBlur = 4;
      g.fillStyle = '#ead19c';
      g.fillText('BRASSBOUND MOTOR CAR', w / 2, h * 0.81);
    } else if (mode === 'compact') {
      const logoY = h - logoH - h * 0.23;
      g.imageSmoothingEnabled = false;
      g.drawImage(logo, (w - logoW) / 2, logoY, logoW, logoH);
      g.imageSmoothingEnabled = true;
      const ruleY = logoY + logoH + h * 0.035;
      const rule = g.createLinearGradient(w * 0.22, ruleY, w * 0.78, ruleY);
      rule.addColorStop(0, 'rgba(198,152,72,0)');
      rule.addColorStop(0.5, 'rgba(224,178,94,0.9)');
      rule.addColorStop(1, 'rgba(198,152,72,0)');
      g.fillStyle = rule;
      g.fillRect(w * 0.22, ruleY, w * 0.56, 1.5);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0, 0, 0, 0.95)';
      g.shadowBlur = 6;
      g.font = `400 ${Math.round(h * 0.092)}px 'IM Fell English', Georgia, serif`;
      g.fillStyle = '#f2e7d2';
      g.fillText('THE BRASSBOUND MOTOR CAR', w / 2, ruleY + h * 0.095);
    } else {
      const subSize = Math.max(13, Math.round(Math.min(w * 0.04, h * 0.048)));
      const tagSize = Math.max(9, Math.round(subSize * 0.44));
      const tagY = h - h * 0.052;
      const subY = tagY - tagSize * 1.95;
      const ruleY = subY - subSize * 0.88;
      const logoY = ruleY - logoH - Math.max(4, h * 0.014);
      g.imageSmoothingEnabled = false;
      g.drawImage(logo, (w - logoW) / 2, logoY, logoW, logoH);
      g.imageSmoothingEnabled = true;
      const ruleHalf = Math.min(w * 0.34, logoW * 0.56);
      const rule = g.createLinearGradient(w / 2 - ruleHalf, ruleY, w / 2 + ruleHalf, ruleY);
      rule.addColorStop(0, 'rgba(198, 152, 72, 0)');
      rule.addColorStop(0.2, 'rgba(198, 152, 72, 0.72)');
      rule.addColorStop(0.5, 'rgba(236, 194, 112, 0.96)');
      rule.addColorStop(0.8, 'rgba(198, 152, 72, 0.72)');
      rule.addColorStop(1, 'rgba(198, 152, 72, 0)');
      g.fillStyle = rule;
      g.fillRect(w / 2 - ruleHalf, ruleY, ruleHalf * 2, Math.max(1.5, h * 0.0026));
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.shadowColor = 'rgba(0, 0, 0, 0.95)';
      g.shadowBlur = Math.max(6, Math.round(subSize * 0.35));
      g.font = `400 ${subSize}px 'IM Fell English', Georgia, serif`;
      g.fillStyle = '#f2e7d2';
      g.fillText('THE BRASSBOUND MOTOR CAR', w / 2, subY);
      g.shadowBlur = 4;
      g.font = `500 ${tagSize}px monospace`;
      g.fillStyle = '#cfa760';
      g.fillText('OPTIONAL COSMETIC MOUNT DLC'.split('').join('\u200A'), w / 2, tagY);
    }
    files[name] = c.toDataURL('image/png');
  }
  return files;
}, { heroUri, CAR, TARGETS });

for (const [name, url] of Object.entries(made)) {
  const path = `${out}/covers/${name}.png`;
  writeFileSync(path, Buffer.from(url.split(',')[1], 'base64'));
  console.log(path);
}
await browser.close();

// A build for Steam must carry the app id Steamworks gave it (package.json `steam.appId`, 0 until there is one): packed
// without it, the game starts without the Steam relaunch, the overlay and its achievements, and no DLC check can ever pass,
// and the packed game's own smoke test does not notice (it asks only whether the binding loaded). CI runs this before it
// packs (2026-12-08).
// usage: node tools/check_release.mjs [--channel steam|itch] [--pkg package.json]
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const file = flag('--pkg') ?? 'package.json';
const pkg = JSON.parse(readFileSync(file, 'utf8'));
const channel = flag('--channel') ?? (pkg.channel === 'itch' ? 'itch' : 'steam');
const id = pkg.steam?.appId;

if (channel === 'steam' && !(Number.isInteger(id) && id > 0)) {
  console.error(`No Steam app id in ${file} (steam.appId is ${JSON.stringify(id)}): set the one Steamworks gave, or pack for itch.io with --channel itch.`);
  process.exit(1);
}
console.log(`${channel} build: ${channel === 'steam' ? `app id ${id}` : 'no app id needed'}`);

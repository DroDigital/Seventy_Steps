// Starts a packed build with --smoke-test and fails unless it reaches its title (desktop/main.js: `smoke`).
// usage: node tools/smoke_packaged.mjs [--app <path to the executable>] [--require steam,pads] [--arch x86_64] [--timeout seconds] [--hold seconds] [--verbose] [--channel itch] [--edition demo]
// --channel: the store the build must say it was packed for ("itch" or "steam"), or the check fails. --edition: "demo" or "full", the same way (round 56).
// --hold: how long the game stays open before it answers (it looks for controllers five seconds in: desktop/padRescan.js; at a title reached in two, no check had seen a game that had looked).
// --verbose: Chromium's own log on stderr, and on macOS what a start that never answers was doing (`sample`) when it was ended.
// A start that fails prints the last picture of its window, 480 px wide, as base64 (a JPEG): what stood on the screen of a machine nobody can look at.
// On a machine with no GPU (CI on Linux) set SMOKE_SOFTWARE_GL=1; under Linux's CI the Chromium sandbox is off (--no-sandbox).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const release = fileURLToPath(new URL('../release/', import.meta.url));
const defaults = {
  win32: join(release, 'win-unpacked', 'SeventySteps.exe'),
  linux: join(release, 'linux-unpacked', 'seventy-steps'),
  darwin: join(release, process.arch === 'arm64' ? 'mac-arm64' : 'mac', 'Seventy Steps.app', 'Contents', 'MacOS', 'Seventy Steps'),
};
const exe = flag('--app') ?? defaults[process.platform];
if (!exe || !existsSync(exe)) {
  console.error(`no packed build at ${exe} (npm run package first)`);
  process.exit(2);
}
const need = flag('--require') ?? (process.platform === 'linux' ? 'steam' : 'steam,pads'); // (a CI Linux box may have no SDL video or HID to start the worker on)
const arch = flag('--arch'); // macOS: `--arch x86_64` starts the Intel app under Rosetta (`arch -x86_64`: it needs no Intel node, only the app)
const shell = ['--smoke-test', ...(process.platform === 'linux' ? ['--no-sandbox'] : [])];
const verbose = args.includes('--verbose');
const limit = Number(flag('--timeout') ?? 240);
const kept = mkdtempSync(join(tmpdir(), 'smoke-')); // where the last picture of a start that failed is left
const picture = join(kept, 'last.jpg');
const child = spawn(arch ? 'arch' : exe, arch ? [`-${arch}`, exe, ...shell] : shell, { env: { ...process.env, SMOKE_REQUIRE: need, SMOKE_UNTIL: String(Date.now() + Math.max(30, limit - 30) * 1000), SMOKE_HOLD: flag('--hold') ?? '', SMOKE_PICTURE: picture, ...(verbose ? { ELECTRON_ENABLE_LOGGING: '1' } : {}) }, stdio: ['ignore', 'pipe', 'pipe'] });
const ENDING = 75; // seconds a start that says it failed has to end in: on macOS it then tells what its page was doing, which took `sample` up to a minute (desktop/main.js)
const endIn = (seconds, why) => setTimeout(() => {
  console.error(`SMOKE FAIL: ${why}`);
  if (verbose && process.platform === 'darwin') spawnSync('sample', [String(child.pid), '2'], { stdio: 'inherit' }); // where it was stuck
  child.kill('SIGKILL');
}, seconds * 1000);
let timer = endIn(limit, `no answer in ${limit} s`);
let ok = false;
let said = ''; // the channel the build reports
let edition = ''; // and its edition
let bundleEdition = ''; // and what dist/edition.json holds
for (const [stream, out] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
  stream.on('data', (d) => {
    const text = String(d);
    if (text.includes('SMOKE OK')) ok = true;
    if (text.includes('SMOKE FAIL')) {
      clearTimeout(timer);
      timer = endIn(ENDING, `it gave its answer, and had not ended ${ENDING} s later`);
    }
    said = text.match(/"channel":"(\w+)"/)?.[1] ?? said;
    edition = text.match(/"edition":"(\w+)"/)?.[1] ?? edition;
    bundleEdition = text.match(/"bundleEdition":"(\w+)"/)?.[1] ?? bundleEdition;
    out.write(text);
  });
}
child.on('exit', (code, signal) => {
  clearTimeout(timer);
  if (ok && code !== 0) console.error(`SMOKE FAIL: it reached its title, and then ended with ${code === null ? signal : `code ${code} (0x${(code >>> 0).toString(16)})`}`); // (a native fault as it closes says nothing itself: 2026-12-25)
  if (existsSync(picture)) console.log(`the last picture of its window: data:image/jpeg;base64,${readFileSync(picture, 'base64')}`);
  rmSync(kept, { recursive: true, force: true });
  const channelOk = !flag('--channel') || said === flag('--channel');
  if (!channelOk) console.error(`SMOKE FAIL: the build says channel "${said}", not "${flag('--channel')}"`);
  const editionOk = !flag('--edition') || edition === flag('--edition');
  if (!editionOk) console.error(`SMOKE FAIL: the build says edition "${edition}", not "${flag('--edition')}"`);
  const bundleOk = !flag('--edition') || bundleEdition === flag('--edition');
  if (!bundleOk) console.error(`SMOKE FAIL: the built bundle says edition "${bundleEdition}", not "${flag('--edition')}"`);
  process.exit(ok && code === 0 && channelOk && editionOk && bundleOk ? 0 : 1);
});

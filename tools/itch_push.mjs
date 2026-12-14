// Pushes the packed game to itch.io with butler (itch's uploader). docs/RELEASE.md.
//   node tools/itch_push.mjs                 checks the packs and says what would be sent (nothing is sent)
//   node tools/itch_push.mjs --run           and pushes them (butler uses BUTLER_API_KEY, or the login `butler login` keeps)
//   --only windows,osx,linux                 some platforms only
//   --get-butler                             downloads the pinned, verified butler release into .butler/ when it is not on the PATH
// The version the itch app and the page show for a build is `package.json`'s (a pack carries the same), or what ITCH_VERSION (or --version) says:
// bump it before a push (`1.0.0-rc.2`, then `-rc.3`...), or a new build wears the last one's name.
// Environment: ITCH_TARGET (or --target): "digitaldro/seventy-steps", your itch.io user and the project's URL name; BUTLER: the path to butler;
// ITCH_RELEASE: the folder the packs are in (release/). The channels are named windows, osx and linux, which is how the itch app tells the platforms apart.
// Every pack is checked to have been made for itch.io (`channel` "itch" in its package.json: desktop/steam.js): a Steam build, started
// outside Steam, would relaunch itself through Steam. Pack with `npm run package:win|linux -- -c.extraMetadata.channel=itch`
// or `npm run package:mac -- --universal --channel itch`.
// The demo (round 56: packed with `-c.extraMetadata.edition=demo`, or `--edition demo` on the Mac) goes to channels of its own,
// windows-demo, osx-demo and linux-demo, beside the full game's on the same page: mark its uploads "demo" in the page's editor.
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractFile } from '@electron/asar';

const root = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const release = process.env.ITCH_RELEASE || join(root, 'release');
const fail = (text) => {
  console.error(text);
  process.exit(2);
};

const target = flag('--target') ?? process.env.ITCH_TARGET ?? '';
if (!/^[\w.-]+\/[\w.-]+$/.test(target)) fail('Name the project: ITCH_TARGET=<your itch.io user>/<the project\'s URL name>, e.g. digitaldro/seventy-steps (or --target).');

const version = (flag('--version') ?? process.env.ITCH_VERSION ?? '').trim() || pkg.version; // the label butler gives each channel's build (the one the page shows)
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?(\+[0-9A-Za-z.-]+)?$/.test(version)) fail(`"${version}" is not a version (1.0.0-rc.2).`);

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const readJsonOpt = (file) => (existsSync(file) ? readJson(file) : null);
/** Reads `entry` out of an asar (a Windows or Linux pack). */
function inAsar(asar, entry, required = true) {
  let contents;
  try {
    contents = extractFile(asar, entry);
  } catch (error) {
    if (!required) return null;
    fail(`Could not read ${entry} from ${asar}: ${error.message}`);
  }
  return JSON.parse(contents.toString('utf8'));
}
const app = 'Seventy Steps.app';
const resources = (dir) => join(dir, app, 'Contents', 'Resources');
const macBundleEdition = (d) => {
  const arm = readJsonOpt(join(resources(d), 'app-arm64', 'dist', 'edition.json'))?.edition;
  const x64Path = join(resources(d), 'app-x64');
  if (existsSync(x64Path)) {
    const x64 = readJsonOpt(join(x64Path, 'dist', 'edition.json'))?.edition;
    if (arm !== x64) return `mismatch (${arm ?? 'missing'} vs ${x64 ?? 'missing'})`;
  }
  return arm ?? 'missing';
};
const asarEditionEntry = join('dist', 'edition.json');
const platforms = [
  { name: 'windows', os: 'Windows', dir: 'win-unpacked', play: 'SeventySteps.exe', pack: (d) => inAsar(join(d, 'resources', 'app.asar'), 'package.json'), bundle: (d) => inAsar(join(d, 'resources', 'app.asar'), asarEditionEntry, false)?.edition ?? 'missing' },
  { name: 'osx', os: 'macOS', dir: 'mac-universal', play: app, pack: (d) => readJson(join(resources(d), 'app-arm64', 'package.json')), bundle: macBundleEdition, hint: 'the universal app, for Intel Macs too: npm run package:mac -- --universal --channel itch' },
  { name: 'linux', os: 'Linux', dir: 'linux-unpacked', play: 'seventy-steps', pack: (d) => inAsar(join(d, 'resources', 'app.asar'), 'package.json'), bundle: (d) => inAsar(join(d, 'resources', 'app.asar'), asarEditionEntry, false)?.edition ?? 'missing' },
];
const only = flag('--only')?.split(',');
const todo = platforms.filter((p) => !only || only.includes(p.name));
if (!todo.length) fail('--only names windows, osx or linux.');

const plan = [];
for (const p of todo) {
  const dir = join(release, p.dir);
  if (!existsSync(dir)) {
    if (only) fail(`${p.os} is not packed: ${dir} is missing${p.hint ? ` (${p.hint})` : ''}.`);
    console.log(`${p.os}: not packed, left out`);
    continue;
  }
  const packed = p.pack(dir);
  const channel = packed.channel;
  if (channel !== 'itch') fail(`${p.os}: ${dir} was packed for ${channel ?? 'Steam'}, not itch.io: it would relaunch itself through Steam. Pack it again for itch (see this file's header).`);
  const wantEdition = packed.edition === 'demo' ? 'demo' : 'full';
  const gotBundle = p.bundle(dir);
  if (gotBundle !== wantEdition) {
    fail(`${p.os}: ${dir} says edition "${wantEdition}" in package.json, but its built dist/edition.json is "${gotBundle}". Pack the demo with npm run package:demo:${p.name === 'osx' ? 'mac' : p.name === 'windows' ? 'win' : 'linux'} (not npm run build).`);
  }
  // Linux: --no-sandbox for Ubuntu 23.10+ AppArmor (electron#41066); the packed launcher adds it too.
  const args = p.name === 'linux' ? 'args = ["--no-sandbox"]\n' : '';
  writeFileSync(join(dir, '.itch.toml'), `# what the itch app launches\n[[actions]]\nname = "play"\npath = "${p.play}"\n${args}`);
  const name = wantEdition === 'demo' ? `${p.name}-demo` : p.name; // the demo's own channel, never the full game's
  plan.push({ ...p, dir, name });
  console.log(`${p.os}: ${dir} → ${target}:${name} (version ${version}, bundle ${gotBundle})`);
}
if (!plan.length) fail('Nothing is packed for itch.io.');

/** butler: BUTLER, the PATH, or .butler/ (downloaded with --get-butler). */
async function butler() {
  const works = (cmd) => spawnSync(cmd, ['-V'], { encoding: 'utf8' }).status === 0;
  const plat = { win32: 'windows-amd64', linux: 'linux-amd64', darwin: process.arch === 'arm64' ? 'darwin-arm64' : 'darwin-amd64' }[process.platform];
  const dir = join(root, '.butler');
  const executable = process.platform === 'win32' ? 'butler.exe' : 'butler';
  // The pinned GitHub archives put the executable and its libraries in the platform directory.
  const local = plat && join(dir, plat, executable);
  for (const cmd of [process.env.BUTLER, 'butler', local, join(dir, executable)]) if (cmd && works(cmd)) return cmd;
  if (!args.includes('--get-butler')) fail('butler is not installed (https://itch.io/docs/butler/installing.html), or run this with --get-butler.');
  const butlerVersion = '15.32.0';
  const checksums = {
    'linux-amd64': '5db7b053fc9b578b86ffaf3520a12b952eb95c9225171cc5720dfbc9fe4574b3',
    'windows-amd64': '3b5b0ecbdc881fb5394a9094bce13dfcfc602e9c586224b44adc9f859eaf1222',
    'darwin-amd64': 'fe7607c6227cd735231e4a7376b8148666d84fba63b9e9e6a5e313c5da70466c',
    'darwin-arm64': 'b1983cd1d0460cd39f8e6f1d6858c14f49ea0352ae34f0d40a56ffc30007399e',
  };
  const expectedChecksum = checksums[plat];
  if (!expectedChecksum) fail(`butler is not available for ${process.platform}/${process.arch}.`);
  mkdirSync(dir, { recursive: true });
  const archiveName = `butler-${plat}.zip`;
  const res = await fetch(`https://github.com/itchio/butler/releases/download/v${butlerVersion}/${archiveName}`);
  if (!res.ok) fail(`butler's download answered ${res.status}.`);
  const archive = new Uint8Array(await res.arrayBuffer());
  const actualChecksum = createHash('sha256').update(archive).digest('hex');
  if (actualChecksum !== expectedChecksum) {
    fail(`butler's checksum did not match the pinned ${butlerVersion} release (expected ${expectedChecksum}, got ${actualChecksum}).`);
  }
  const zip = join(dir, archiveName);
  writeFileSync(zip, archive);
  const r = process.platform === 'win32' ? spawnSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Force -Path '${zip}' -DestinationPath '${dir}'`], { stdio: 'inherit' }) : spawnSync('unzip', ['-o', '-q', zip, '-d', dir], { stdio: 'inherit' });
  if (r.status !== 0) fail('Could not unpack butler.');
  if (!existsSync(local)) fail(`Could not find butler at ${local} after unpacking ${archiveName}.`);
  if (process.platform !== 'win32') chmodSync(local, 0o755);
  if (!works(local)) fail('The butler that was downloaded does not run.');
  return local;
}

const cmd = args.includes('--run') || args.includes('--get-butler') ? await butler() : null;
if (cmd) {
  const v = spawnSync(cmd, ['-V'], { encoding: 'utf8' });
  console.log(`butler: ${(v.stdout || v.stderr).trim()}`); // (it says its version on stderr)
}
if (!args.includes('--run')) {
  console.log('Nothing sent: run it again with --run to push.');
  process.exit(0);
}
for (const p of plan) {
  const r = spawnSync(cmd, ['push', p.dir, `${target}:${p.name}`, '--userversion', version, '--if-changed'], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

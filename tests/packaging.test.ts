/**
 * The release's packaging (round 49: Windows and Mac builds for Steam): what the `build` field of package.json must keep true for a packed
 * game to start, and what the tools around it refuse. The packed game itself is started by CI (.github/workflows/release-builds.yml).
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createPackage } from '@electron/asar';
import { describe, expect, it } from 'vitest';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')); // (the tests run from the project's root)
const read = (path: string): string => readFileSync(path, 'utf8');

describe('what is packed', () => {
  it('holds the built page and the shell, and keeps the native modules outside the archive, where they can be loaded', () => {
    expect(pkg.build.fileOptions.files).toEqual(expect.arrayContaining(['dist/**', 'desktop/**', 'package.json']));
    for (const m of ['steamworks.js', '@kmamal/sdl', 'gamepad-node']) expect(pkg.build.asar.unpack.join(' ')).toContain(m);
    expect(pkg.build.nativeModules.npmRebuild).toBe(false);
    expect(pkg.main).toBe('desktop/main.js');
  });

  it('every shell file the main process imports is in the package', () => {
    for (const [, file] of read('desktop/main.js').matchAll(/from '\.\/([\w.]+)'/g)) expect(existsSync(`desktop/${file}`), file).toBe(true);
    expect(pkg.build.fileOptions.files).not.toContain('!desktop/**'); // (and the exclusions are of what is not needed alone)
  });

  it('has a build for Windows, macOS and Linux, each a folder for a depot', () => {
    for (const os of ['win', 'mac', 'linux']) expect(JSON.stringify(pkg.build[os].target), os).toContain('"dir"');
    expect(pkg.build.win.executableName).toBe('SeventySteps'); // (what docs/STEAM.md and tools/smoke_packaged.mjs name)
    expect(pkg.build.linux.executableName).toBe('seventy-steps');
    expect(pkg.build.afterPack).toBe('./packaging/linuxLaunch.mjs'); // Ubuntu AppArmor: launcher adds --no-sandbox
    expect(read('packaging/linuxLaunch.mjs')).toMatch(/--no-sandbox/);
    expect(read('desktop/main.js')).toMatch(/platform === 'linux'.*no-sandbox/s);
    expect(JSON.stringify(pkg.build.mac.target)).toMatch(/arm64/);
    expect(JSON.stringify(pkg.build.mac.target)).toMatch(/x64/);
  });

  it('asks macOS for what the game needs and no more', () => {
    const plist = read('packaging/entitlements.mac.plist');
    const asked = [...plist.matchAll(/<key>([^<]+)<\/key>/g)].map((m) => m[1]);
    expect(asked.sort()).toEqual(['com.apple.security.cs.allow-dyld-environment-variables', 'com.apple.security.cs.allow-jit', 'com.apple.security.cs.allow-unsigned-executable-memory', 'com.apple.security.cs.disable-library-validation']);
    expect(pkg.build.mac.sign.entitlements).toBe('packaging/entitlements.mac.plist');
    expect(pkg.build.mac.sign.entitlementsInherit).toBe('packaging/entitlements.mac.plist');
    expect(pkg.build.mac.sign.hardenedRuntime).toBe(true);
  });
});

describe('the scripts', () => {
  it.skipIf(process.platform === 'win32')('flattens SDL symlink chains without following links outside the SDL directory', () => {
    const root = mkdtempSync(join(tmpdir(), 'seventy-sdl-links-'));
    try {
      const dir = join(root, 'dist');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'lib.dylib'), 'library');
      symlinkSync('lib.dylib', join(dir, 'lib.1.dylib'));
      symlinkSync('lib.1.dylib', join(dir, 'lib.2.dylib'));
      const run = () => spawnSync(process.execPath, ['--input-type=module', '-e',
        "import { flattenSdlLinks } from './tools/sdl_links.mjs'; await flattenSdlLinks(process.argv[1]);", dir], { env: process.env, encoding: 'utf8' });
      expect(run().status).toBe(0);
      expect(readlinkSync(join(dir, 'lib.2.dylib'))).toBe('lib.dylib');
      writeFileSync(join(root, 'outside'), 'outside');
      symlinkSync('../outside', join(dir, 'external'));
      const result = run();
      expect(result.status).not.toBe(0);
      expect(result.stderr).toContain('does not point to a file inside');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('every package script makes the icon first (build/ is not kept: the packaged game has none without it)', () => {
    for (const name of ['package', 'package:win', 'package:linux', 'package:mac', 'package:demo', 'package:demo:win', 'package:demo:linux', 'package:demo:mac']) {
      expect(pkg.scripts[name], name).toMatch(/npm run icon/);
    }
    for (const name of ['package:demo', 'package:demo:win', 'package:demo:linux', 'package:demo:mac']) {
      expect(pkg.scripts[name], name).toMatch(/npm run build:demo/);
      expect(pkg.scripts[name], name).toMatch(/edition[= ]demo/);
    }
  });

  it('packs individual taskbar and Dock sizes and reuses the 256 px image for the game window', () => {
    const root = mkdtempSync(join(tmpdir(), 'seventy-icons-'));
    try {
      // Run the real writer away from the developer's build and dist directories.
      mkdirSync(join(root, 'desktop'), { recursive: true });
      mkdirSync(join(root, 'dist'), { recursive: true });
      writeFileSync(join(root, 'package.json'), '{"type":"module"}');
      writeFileSync(join(root, 'dist/index.html'), '');
      for (const file of ['icon.js', 'seventyLights.js', 'makeIcon.js']) {
        writeFileSync(join(root, 'desktop', file), read(`desktop/${file}`));
      }
      const run = spawnSync(process.execPath, [join(root, 'desktop/makeIcon.js')], { env: process.env, encoding: 'utf8' });
      expect(run.status, run.stderr).toBe(0);
      const bytes = (file: string) => readFileSync(join(root, file));
      const view = (data: Uint8Array) => new DataView(data.buffer, data.byteOffset, data.byteLength);
      const ico = bytes(pkg.build.win.icon);
      const dir = view(ico);
      expect(dir.getUint16(2, true)).toBe(1);
      const widths: number[] = [];
      for (let i = 0; i < dir.getUint16(4, true); i++) {
        const entry = 6 + 16 * i;
        const width = ico[entry] || 256;
        const offset = dir.getUint32(entry + 12, true);
        const end = offset + dir.getUint32(entry + 8, true);
        expect(end).toBeLessThanOrEqual(ico.length);
        if (width === 256) expect(ico.subarray(offset, end)).toEqual(bytes('dist/window-icon.png'));
        else expect(dir.getUint32(offset + 4, true)).toBe(width); // DIB width
        widths.push(width);
      }
      expect(widths).toEqual([16, 20, 24, 32, 40, 48, 64, 96, 128, 256]);

      const mac = bytes(pkg.build.mac.icon);
      const data = view(mac);
      expect(String.fromCharCode(...mac.subarray(0, 4))).toBe('icns');
      expect(data.getUint32(4)).toBe(mac.length);
      const slots: Record<string, number> = {};
      for (let offset = 8; offset < mac.length;) {
        const size = data.getUint32(offset + 4);
        expect(size).toBeGreaterThan(32);
        expect(offset + size).toBeLessThanOrEqual(mac.length);
        const tag = String.fromCharCode(...mac.subarray(offset, offset + 4));
        slots[tag] = data.getUint32(offset + 8 + 16); // width in PNG's IHDR
        offset += size;
      }
      expect(slots).toEqual({ icp4: 16, icp5: 32, icp6: 64, ic07: 128, ic08: 256, ic09: 512, ic10: 1024, ic11: 32, ic12: 64, ic13: 256, ic14: 512 });
      expect(view(bytes(pkg.build.icon)).getUint32(16)).toBe(1024);
      expect(view(bytes('build/icon-mac.png')).getUint32(16)).toBe(1024);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses a Steam build that carries no app id, and lets an itch build through (2026-12-08)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'seventy-release-'));
    const [withId, without] = [join(dir, 'with-id.json'), join(dir, 'without.json')];
    writeFileSync(withId, JSON.stringify({ ...pkg, steam: { appId: 123456 } }));
    writeFileSync(without, JSON.stringify({ ...pkg, steam: { appId: 0 } }));
    const run = (...a: string[]) => spawnSync(process.execPath, ['tools/check_release.mjs', ...a], { env: { PATH: process.env.PATH ?? '' }, encoding: 'utf8' });
    const refused = run('--channel', 'steam', '--pkg', without);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toMatch(/No Steam app id/);
    expect(run('--channel', 'steam', '--pkg', withId).status).toBe(0);
    expect(run('--channel', 'itch', '--pkg', without).status).toBe(0);
  });

  it('the Steam app id is a number, 0 until Steamworks gives one', () => {
    expect(Number.isInteger(pkg.steam.appId)).toBe(true);
    expect(pkg.steam.appId).toBeGreaterThanOrEqual(0);
  });

  it('the upload tool sends nothing without an app id and a depot, and never to "default"', () => {
    const run = (env: Record<string, string>) => spawnSync(process.execPath, ['tools/steam_upload.mjs'], { env: { PATH: process.env.PATH ?? '', ...env }, encoding: 'utf8' });
    const bare = run({ STEAM_APP_ID: '480' });
    expect(bare.status).toBe(2);
    expect(bare.stderr).toMatch(/No depot/);
    const live = run({ STEAM_APP_ID: '480', STEAM_DEPOT_WINDOWS: '481', STEAM_BRANCH: 'default' });
    expect(live.status).toBe(2);
  });
});

describe('the itch.io release (round 51)', () => {
  const push = (env: Record<string, string>, ...args: string[]) => spawnSync(process.execPath, ['tools/itch_push.mjs', ...args], { env: { PATH: process.env.PATH ?? '', ...env }, encoding: 'utf8' });
  /** A release folder with a universal Mac app whose package.json holds `meta` and dist/edition.json holds `bundle`. */
  const fakeRelease = (meta: string, bundle: string | null = '{"edition":"full"}'): string => {
    const dir = mkdtempSync(`${tmpdir()}/itch-test-`);
    const resources = `${dir}/mac-universal/Seventy Steps.app/Contents/Resources/app-arm64`;
    mkdirSync(`${resources}/dist`, { recursive: true });
    writeFileSync(`${resources}/package.json`, meta);
    if (bundle !== null) writeFileSync(`${resources}/dist/edition.json`, bundle);
    return dir;
  };

  it('has a script, and asks for the project it sends to', () => {
    expect(pkg.scripts['itch:push']).toBe('node tools/itch_push.mjs');
    const bare = push({});
    expect(bare.status).toBe(2);
    expect(bare.stderr).toMatch(/ITCH_TARGET/);
    expect(push({ ITCH_TARGET: 'not a project' }).status).toBe(2);
  });

  it('refuses a pack made for Steam: it would relaunch itself through Steam', () => {
    const r = push({ ITCH_TARGET: 'digitaldro/seventy-steps', ITCH_RELEASE: fakeRelease('{"steam":{"appId":1234560}}') }, '--only', 'osx');
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/Steam, not itch\.io/);
  });

  it('accepts a pack made for itch.io, writes what the itch app launches, and sends nothing without --run', () => {
    const dir = fakeRelease('{"channel":"itch"}');
    const r = push({ ITCH_TARGET: 'digitaldro/seventy-steps', ITCH_RELEASE: dir }, '--only', 'osx');
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/digitaldro\/seventy-steps:osx/);
    expect(r.stdout).toMatch(/Nothing sent/);
    expect(readFileSync(`${dir}/mac-universal/.itch.toml`, 'utf8')).toContain('path = "Seventy Steps.app"');
  });

  it('reads the channel and edition in the ASAR used by Windows and Linux', async () => {
    const root = mkdtempSync(join(tmpdir(), 'itch-asar-'));
    try {
      const source = join(root, 'app');
      mkdirSync(join(source, 'dist'), { recursive: true });
      writeFileSync(join(source, 'package.json'), '{"channel":"itch","edition":"demo"}');
      writeFileSync(join(source, 'dist', 'edition.json'), '{"edition":"demo"}');
      const release = join(root, 'release');
      for (const dir of ['win-unpacked', 'linux-unpacked']) {
        const resources = join(release, dir, 'resources');
        mkdirSync(resources, { recursive: true });
        await createPackage(source, join(resources, 'app.asar'));
      }
      const result = push({ ITCH_TARGET: 'digitaldro/seventy-steps', ITCH_RELEASE: release }, '--only', 'windows,linux');
      expect(result.status, result.stderr).toBe(0);
      expect(result.stdout).toContain('digitaldro/seventy-steps:windows-demo');
      expect(result.stdout).toContain('digitaldro/seventy-steps:linux-demo');
      expect(result.stdout).toContain('Nothing sent');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('refuses a demo pack whose dist/edition.json is still the full game or missing, and accepts a real stripped demo pack', () => {
    const mismatched = push({ ITCH_TARGET: 'digitaldro/seventy-steps', ITCH_RELEASE: fakeRelease('{"channel":"itch","edition":"demo"}', '{"edition":"full"}') }, '--only', 'osx');
    expect(mismatched.status).toBe(2);
    expect(mismatched.stderr).toMatch(/dist\/edition\.json/);
    const missing = push({ ITCH_TARGET: 'digitaldro/seventy-steps', ITCH_RELEASE: fakeRelease('{"channel":"itch","edition":"demo"}', null) }, '--only', 'osx');
    expect(missing.status).toBe(2);
    expect(missing.stderr).toMatch(/dist\/edition\.json/);
    const ok = push({ ITCH_TARGET: 'digitaldro/seventy-steps', ITCH_RELEASE: fakeRelease('{"channel":"itch","edition":"demo"}', '{"edition":"demo"}') }, '--only', 'osx');
    expect(ok.status).toBe(0);
    expect(ok.stdout).toMatch(/digitaldro\/seventy-steps:osx-demo/);
  });

  it('the itch Linux play action passes --no-sandbox (Ubuntu AppArmor)', () => {
    const itch = read('tools/itch_push.mjs');
    expect(itch).toMatch(/p\.name === 'linux'/);
    expect(itch).toMatch(/args = \["--no-sandbox"\]/);
  });

  it('the Linux afterPack wraps the binary so a start without Steam launch options still passes --no-sandbox', () => {
    const out = mkdtempSync(`${tmpdir()}/linux-launch-`);
    writeFileSync(`${out}/seventy-steps`, 'ELF-fake');
    chmodSync(`${out}/seventy-steps`, 0o755);
    const run = (platform: string) =>
      spawnSync(process.execPath, ['--input-type=module', '-e', `import afterPack from './packaging/linuxLaunch.mjs'; await afterPack({ electronPlatformName: ${JSON.stringify(platform)}, appOutDir: ${JSON.stringify(out)} });`], {
        env: { PATH: process.env.PATH ?? '' },
        encoding: 'utf8',
      });
    expect(run('linux').status).toBe(0);
    expect(existsSync(`${out}/seventy-steps.bin`)).toBe(true);
    expect(readFileSync(`${out}/seventy-steps.bin`, 'utf8')).toBe('ELF-fake');
    const sh = readFileSync(`${out}/seventy-steps`, 'utf8');
    expect(sh.startsWith('#!/bin/sh')).toBe(true);
    expect(sh).toMatch(/exec \.\/seventy-steps\.bin --no-sandbox "\$@"/);
    expect(run('darwin').status).toBe(0); // other platforms leave the folder alone
    expect(readFileSync(`${out}/seventy-steps`, 'utf8')).toBe(sh);
  });

  it('the workflow packs for itch.io only when asked, builds the real demo when demo=true, checks channel/edition, and pushes with a secret it never prints', () => {
    const wf = read('.github/workflows/release-builds.yml');
    expect(wf).toMatch(/channel=itch/);
    expect(wf).toMatch(/--channel itch/);
    expect(wf).toMatch(/package:demo:win/);
    expect(wf).toMatch(/package:demo:mac/);
    expect(wf).toMatch(/package:demo:linux/);
    expect(wf).toMatch(/npm run check:demo/);
    expect(wf).toMatch(/secrets\.BUTLER_API_KEY/);
    expect(wf).toMatch(/itch_push\.mjs --only windows/);
    expect(wf).toMatch(/itch_push\.mjs --only osx/);
    expect(wf).toMatch(/itch_push\.mjs --only linux/);
  });
});

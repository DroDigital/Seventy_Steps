# Release

What stands between the game and Steam, for Windows and macOS (and Linux). Round 50. The first half is done and checked by a
machine of each platform; the second half is what only the author can do, because it needs an account or a device that is theirs.

## What is done

- **The desktop game** (`desktop/`, Electron 44): one window at a time (Steam launching it again only brings the first forward), its
  own id on the Windows taskbar, no menu bar and no developer tools in a release (macOS keeps the app menu a Mac needs: About, Hide,
  Quit, full screen; a tester can be asked to start it with `--devtools`), a crash report kept as a file, saves as files that Steam
  Auto-Cloud keeps (docs/STEAM.md), controllers read natively (SDL), Steam's overlay and achievements when Steam is there.
- **Packing**, one folder a platform, which is what a Steam depot is (`npm run package:win`, `package:mac`, `package:linux`: each
  makes the icon first, builds the page, and packs into `release/`):

  | Platform | Folder in `release/` | What Steam launches |
  | --- | --- | --- |
  | Windows (x64) | `win-unpacked` | `SeventySteps.exe` |
  | macOS, Apple Silicon | `mac-arm64` | `Seventy Steps.app` |
  | macOS, Intel | `mac` | `Seventy Steps.app` |
  | macOS, both in one | `mac-universal` (`npm run package:mac -- --universal`) | `Seventy Steps.app` |
  | Linux (x64) | `linux-unpacked` | `seventy-steps` (a shell that starts `seventy-steps.bin` with `--no-sandbox`) |

  A Mac build makes each architecture with its own copy of the controllers' SDL library (`@kmamal/sdl` downloads the one of the
  machine it is installed on; `tools/package_mac.mjs` fetches the other), so **a Mac build is made on a Mac**; Windows on Windows.
  The Mac apps are packed without an asar (`-c.asar=false`): the two architectures then differ only in their native files, which is
  what `@electron/universal` needs to merge them. The universal app holds both apps whole (`app-arm64`, `app-x64`) behind a small
  launcher, so it is about the size of the two together (on 2027-01-02, with the creatures in their original pictures, the three came to 4.3 GB zipped: half of it
  the universal one; a Windows build is 1.24 GB zipped, a Linux one 1.08) and starts the one that fits the Mac.
  Electron Builder 27 is currently a prerelease; its native-binary check warns because Steamworks deliberately includes binaries for
  several platforms. Review any warnings for other modules before shipping.
- **A packed game is started, not only packed** (`npm run smoke`, `tools/smoke_packaged.mjs`, the shell's `--smoke-test`): it must
  reach the title ("New game" stands with nothing over it, and its letters are seen in the picture: `desktop/atTitle.js`), find the shell's bridge, load the Steam binding and start the controllers' worker, or it fails. It runs against a
  temporary data folder, never a player's saves. On a Mac the game must also stand in the Dock alone (`desktop/dock.js`: what `lsappinfo` says of each of its processes; the controllers'
  worker once stood there beside it as "Seventy Steps Helper"). Its answer says what that worker costs (`helper`: wakings a second, and its share of the whole machine in a hundred, over the last second alone: too short to compare two builds by). An uncaught error in the shell ends it with the error printed instead of the
  error box nobody could click away. It says when the page last answered, when "New game" first stood and when
  the last picture of the window came, and a start that fails prints that picture. `--arch x86_64` starts an Intel app under Rosetta, `--timeout` and `--verbose` (Chromium's log,
  and on a Mac a stack sample of a start that never answers) are for finding out why one does not start. It gives up 30 seconds before `--timeout`, counted from when it was launched.
- **CI does both on a machine of each platform** (`.github/workflows/release-builds.yml`: runs when the shell or packaging changes,
  by hand, and on a `v*` tag) and keeps the depots as artifacts for seven days. On GitHub's hosted runners it has packed and started
  (title reached, bridge, Steam binding and the controllers' worker all found): Windows Server 2025 (x64); Ubuntu (x64, a virtual
  screen and software GL, so without the controllers' worker); macOS 26 on Apple Silicon: the Apple Silicon app, the Intel app
  under Rosetta (its first start takes minutes: Rosetta translates the Electron framework before the app runs) and the universal
  app on its Apple Silicon side, all signed ad hoc, the universal one passing `codesign --verify --deep --strict`. **Not run
  anywhere**: the universal app on its Intel side, a real Steam client (the binding loads and finds none), a controller, a GPU,
  a window kept open for more than the title, and Windows 10 / an older macOS.
- **Uploading**: `tools/steam_upload.mjs` writes the SteamPipe scripts for the folders above (`steam/build/`, not kept) and, with
  `--run`, sends them with `steamcmd`. It refuses to set a build live on `default`: that is done on the partner site.

## What only the author can do

1. **Steamworks**: an app (its id goes in `package.json` as `steam.appId`: until then a release started outside Steam is not sent
   through it), a depot for each platform, the launch options of the table above, Auto-Cloud (the roots of docs/STEAM.md), the 28
   achievements with their icons (docs/STEAM.md), the store page (docs/STORE_PAGE.md, and the capsules: `tools/store_shots.mjs`
   makes the header, small, main, vertical and library capsules and the page background; Steam also asks for a library hero
   (3840 × 1240), a library logo with a transparent ground, and the client and community icons: none made), the price, the age
   rating, and the Steam Deck review.
2. **A Mac that can open the game**: macOS only runs an app that is signed. The packed apps are signed *ad hoc* (what Steam itself
   needs to run them, and what makes them start on Apple Silicon), which is not enough for a player who downloads the app outside
   Steam. For a release: an Apple Developer account (99 USD a year), a "Developer ID Application" certificate in the keychain of the
   Mac that packs, then `MAC_SIGN_IDENTITY="Developer ID Application: Name (TEAMID)" APPLE_ID=… APPLE_APP_SPECIFIC_PASSWORD=…
   APPLE_TEAM_ID=… npm run package:mac -- --universal`: every app is signed with the hardened runtime and
   `packaging/entitlements.mac.plist`, and notarised. (CI does not do this: it would need the certificate as a secret.)
3. **Windows**: nothing is needed to run through Steam. `SeventySteps.exe` is not code-signed (CI reads its signature as
   `NotSigned`); a signed one (an EV or OV code-signing certificate) only matters for a build handed out outside Steam, where
   SmartScreen warns about an unsigned one.
4. **Try it on a real machine of each kind** before setting a build live: Windows 10 and 11, a Mac with Apple Silicon and an Intel
   Mac (or the Rosetta start), a controller on each, Steam's overlay (Shift+Tab), fullscreen (F11, Alt+Enter), alt-tab and back,
   a save, quitting and continuing, and Steam Cloud between two machines. CI proves a packed build starts and reaches its title on
   a runner with no controller and no Steam; it has not played the game.
5. **The version**: `package.json`'s (`1.5.0`) names the line being made: raise it (`1.6.0`) when a release earns a new one, with its `CHANGELOG.md` heading. A push to itch.io is labelled by the workflow's *itch_version* input (empty: `package.json`'s), and since 1.5.0 that label is stamped into `package.json` on each runner before packing (`npm version <label> --no-git-tag-version`), so the build, its crash report, its saves, the Windows exe and the macOS bundle carry the label the page shows (Apple wants digits only: `1.5.2`, not `1.5.2-beta`). A full game pushed is tagged `v<label>` at the commit it was built from (the workflow's `tag` job, made with the workflow's own token, so the tag starts no build of its own); a label already tagged is left where it is. By hand, `ITCH_VERSION` / `--version` for `tools/itch_push.mjs` labels the push and not the build: run `npm version <label> --no-git-tag-version` before packing. Steam's build ids are its own.
   when it is released. A push to itch.io takes another label if asked: the workflow's *itch_version* input, or `ITCH_VERSION` / `--version` for `tools/itch_push.mjs`. Steam's build ids are its own.

## Sending a build

```
npm ci
npm run package:win        # on Windows;  npm run package:mac -- --universal  on a Mac;  npm run package:linux  on Linux
npm run smoke              # it starts, and reaches its title
STEAM_APP_ID=… STEAM_DEPOT_WINDOWS=… STEAM_DEPOT_MACOS=… STEAM_DEPOT_LINUX=… STEAM_BRANCH=beta \
  STEAM_USER=<build account> npm run steam:upload -- --run
```

Without `--run` it only writes the scripts, so they can be read first. Each platform's folder is sent from the machine that
packed it (or from CI's artifacts, unzipped: a Mac's with `ditto -x -k`, a Linux's with `tar -xzf`, so that the links and the
executable bit are kept).

## itch.io (before Steam)

A build packed with `channel` set to `itch` in its package.json keeps off Steam altogether (no relaunch through Steam, no overlay,
nothing sent to Steam), whatever `steam.appId` holds: `desktop/steam.js`. `tools/itch_push.mjs` refuses a pack that is not marked,
because a Steam build started outside Steam would relaunch itself through it.

- **From CI (the way):** Actions › Release builds › Run workflow, tick *itch*. Each platform is packed for itch.io, started (`--channel itch`
  must show in its report) and pushed with butler to the channels `windows`, `osx` (the universal app) and `linux`, as version
  `package.json`'s. It needs the repository secret `BUTLER_API_KEY` (itch.io › Settings › API keys); without it only the plan is shown.
  The project is `digitaldro/seventy-steps` unless the *itch_target* input says another.
- **When the Mac does not come out:** GitHub looks for a free Mac for fifteen minutes and then gives the job up ("The job was not acquired by
  Runner of type hosted even after multiple attempts"): Windows and Linux are out by then, the Mac is not, and the version is not tagged.
  *Release builds, tried again* (`.github/workflows/release-again.yml`, `tools/release_retry.mjs`) begins that job again by itself, six attempts
  in all, about an hour and a half. It leaves alone a job that began and failed, a run somebody cancelled, and a release there is a newer one
  than, whose Mac would go out over the newer. After the sixth, or for a run from before this was in `main`: open the run, *Re-run failed jobs*.
  `GITHUB_REPOSITORY=<owner/name> node tools/release_retry.mjs <run id>` says what it would do. The game and the demo run side by side.
- **From a machine:** `npm run package:win -- -c.extraMetadata.channel=itch` (likewise `package:linux`; the Mac: `npm run package:mac --
  --universal --channel itch`), then `ITCH_TARGET=digitaldro/seventy-steps npm run itch:push -- --get-butler` (downloads a pinned,
  checksum-verified Butler release and shows the plan) and again
  with `--run` (sends it; `butler login` once, or `BUTLER_API_KEY`).
- **What a player meets.** *Windows:* the exe is not code-signed, so a download from the website can show SmartScreen's "unknown publisher"
  (More info › Run anyway). *macOS:* an app that is not notarised is stopped by Gatekeeper when it comes from a browser download ("cannot be
  opened" or "damaged"); the way round is System Settings › Privacy & Security › Open Anyway, or `xattr -dr com.apple.quarantine "Seventy Steps.app"`.
  Say both on the page, and point players to the itch app, whose installs I expect are not quarantined (not checked). To remove the Mac
  warning, get an Apple Developer ID ($99 a year) and set the secrets `MAC_CERT_P12_BASE64` (the Developer ID Application certificate exported
  as .p12, base64), `MAC_CERT_PASSWORD`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD` and `APPLE_TEAM_ID`: the Mac job then signs with the
  hardened runtime and notarises the universal app (written, not yet run: expect one round of fixing when the first certificate is used).
- **The page's pictures:** `node tools/itch_art.mjs frames` (the dev server running, and Playwright: see its header) photographs the title and
  five fights (the investigator walks into each horror's ring and strikes: Cthulhu's talons overhead, Shub-Niggurath's young, Yog-Sothoth's beam,
  Hastur, the Colossus) into `store/itch/frames/`, 1920 × 1080, with no sanity distortion and no hint over them; you choose the best by eye, and
  `node tools/itch_art.mjs pack --hero <the best> <the others...>` makes the set: numbered screenshots, the cover (630 × 500), the social image
  (1200 × 630), the wide cover (21:9), a transparent logo and the profile picture (the Elder Sign, 512 square). A software renderer is a minute a
  place and flatter than a GPU's: pictures of your own (photo mode, P) go through `pack` just as well. The [desktop icons](desktop-icons.png) put the Elder Sign
  inside the violet iris from the title. `npm run icon` draws each Windows and Mac size separately so the small strokes stay clear. CI prints
  what each shipped file carries. There is no .dmg: the Mac build is the `.app` (itch's app runs it; a browser download gets it zipped).
- **Not checked:** an actual push (it needs the key and the project), the itch app launching the universal `.app`, and a Mac download
  through a browser.

### Brassbound Motor Car for itch.io

1. Run **Actions → Release builds → Run workflow** from a ref containing DLC import. Enable `itch`, leave `demo`
   off, set `itch_target` to `digitaldro/seventy-steps`, and set `itch_version` to `1.4.4` for the first compatible
   release. Check that the Windows, macOS and Linux uploads all complete and are available on the base game page.
2. The buyer archive is `Brassbound-Motor-Car.zip`. It contains `brassbound-motor-car.seventysteps-dlc` and the
   [README.txt](../packaging/itch-dlc/README.txt) and [LICENSE.txt](../packaging/itch-dlc/LICENSE.txt) at the ZIP root.
   Keep the unlock file and archive in private release storage outside Git and public build artifacts.
3. In the standalone car project's itch editor, set the project to **Downloadable** and **Paid** with a **$1.00**
   minimum. Under **Uploads**, use **Upload files** to send the ZIP. Link the [base game](https://digitaldro.itch.io/seventy-steps)
   on the listing and state that it requires the full itch desktop release v1.4.4 or later. The
   [listing template](CAR_DLC_UPLOAD_TEMPLATE.md) includes the buyer instructions.
4. Keep the DLC page in draft while testing. Start the updated base game with a fresh OS user profile, confirm the
   car requires an import, and test using the ZIP downloaded from itch. Check that a valid import survives a restart,
   The Borrowed Reins still gates selection, and the car can be selected and summoned on clear ground after the quest.

## The demo (round 56; stripped bundle packaging fixed)

The demo is a stripped build of its own (`npm run build:demo`, `docs/DEMO_BUILD.md`) that leaves out the rest of the game's
code, data, pictures, music, voices and text, and writes `dist/edition.json` (`{"edition":"demo"}`). Packed desktop demos
use `npm run package:demo:win`, `npm run package:demo:mac -- --universal`, and `npm run package:demo:linux`, which run
`npm run build:demo` and set `edition: "demo"` in the packed `package.json`. Both `desktop/main.js` (`--smoke-test`) and
`tools/itch_push.mjs` verify that the packed `dist/edition.json` agrees with `package.json`'s `edition`, refusing to pass
smoke or push if a demo package accidentally holds the full bundle.

The demo covers Miskatonic University, Arkham and the Blasted Heath, ending when Keziah Mason falls (`src/systems/demo.ts`;
in a browser, `?demo`). Its title says DEMO under the name, and its end offers the game's page. Saves carry over to the full
game (the same save folder).

- **From CI:** Actions › Release builds › Run workflow, tick *itch* and *demo*. The Linux job runs `npm run check:demo`, and
  all three platforms pack with `package:demo:*` for itch.io, smoke-test (`--channel itch --edition demo`, verifying both
  `edition` and `bundleEdition` are `"demo"`), and push to `windows-demo`, `osx-demo` and `linux-demo` of the same project,
  beside the full game's channels. Run it once more without *demo* for the full game: the two are separate runs.
- **From a machine:** run `npm run package:demo:win -- -c.extraMetadata.channel=itch` (likewise `package:demo:linux`; the Mac:
  `npm run package:demo:mac -- --universal --channel itch`), then `npm run itch:push` as above: it checks `dist/edition.json`
  and names the `-demo` channels.
- **On the page (only you can):** in the project's editor, under Uploads, tick *This file is a demo* on each `-demo` upload, so itch.io
  shows a "Download demo" button beside the purchase.


# Press kit

## The game in a line

*Seventy Steps*: a Lovecraftian open-world soulslike in retro 3D, in which sanity is a second health bar and the world answers it.

## Facts

| | |
| --- | --- |
| Title | Seventy Steps |
| Developer | Digital Dro Studios (Alessandro A. Foddis) |
| Genre | Open-world action RPG, soulslike, horror |
| Platforms | PC: the desktop game for Windows, macOS (Apple Silicon and Intel) and Linux, for Steam (docs/RELEASE.md); runs in a browser too |
| Version | 1.0.0-rc.5 (a release candidate: `CHANGELOG.md`) |
| Players | Single player |
| Controls | Keyboard and mouse, or a pad (rebindable; the prompts follow the device in hand) |
| Interface languages | English, German, French, Spanish (voices and story: English) |
| Price, release date | to be set |
| Press contact | to be set (this file does not carry an address that is not the author's to give) |

## What it is, in numbers (counted from the data)

100 creatures · 47 horrors, each with an arena, a theme and a mechanic · 13 regions and 28 dungeons · 41 Elder Signs to rest at ·
5 weapons and a revolver · 28 achievements · 15 realm tracks and 48 boss themes · 3 difficulties · 3 endings and a second journey · 3 save slots.

## Descriptions

Short and long descriptions, tags and the content notes are in [`STORE_PAGE.md`](STORE_PAGE.md).

## Look and sound

Low-poly horrors in low-poly worlds, a low-resolution picture graded by realm, dithered and fogged; a lantern and a moon for light
at night; menus of drifting mist. The worlds' textures and the effects are made in code; most of the creatures' bodies, the investigator's and
the people's were generated with Tripo Studio, with the textures they wear, and were cut, rigged and animated for the game. The score is made with Suno,
the voices are synthetic (ElevenLabs), the sound effects CC0 recordings: disclosed on the store page ([`STORE_PAGE.md`](STORE_PAGE.md)).

## Pictures and a trailer

- **Stills and capsules, from the game itself:** with the dev server running (`npm run dev`), `node tools/store_shots.mjs` (it needs
  Playwright with a Chromium: see its header) writes `store/shots/` (1920 × 1080 stills of eight places) and `store/capsules/`
  (header, small, main, vertical, library and page background, the wordmark over a still). Run it on a real GPU for the final pictures:
  the first set was made with a software renderer, which is slow and flat.
- **Walking stills of the realms:** `node tools/scene_shots.mjs [name ...]` (the same needs) writes `store/scenes/`: 24 pictures of the
  investigator walking out from (or toward) an Elder Sign in each realm, lantern in hand, from the Miskatonic quad and Arkham's
  carriage to the Pale Lattice and the Shore of Hours, each in its own hour and weather, with no HUD or prompt. The list and what each
  shot's numbers mean are in its header; `W=1920 H=1080` sets the size.
- **The trailer's footage:** open the game with `?trailer` (the picture alone, no HUD, no hints, the camera turning about eight of the
  dream's places, each held for 14 seconds, for ever), and record it with OBS or the Steam recorder; `?trailer&hold=3` stays at the
  fourth place. Photo mode (P) keeps a picture of any moment as a PNG.
- **Logo:** the wordmark is drawn by code (`src/ui/logoArt.ts`); `store_shots.mjs` is where it is put over a picture. A separate
  transparent logo is not made yet.

## Credits and licences

`public/audio/CREDITS.md` (recorded sounds), `public/music/CREDITS.md` (music), `docs/VOICES.md` (voices), `THIRD_PARTY_NOTICES.md`,
and the in-game Credits. The source is viewable but not licensed for reuse (`LICENSE`).

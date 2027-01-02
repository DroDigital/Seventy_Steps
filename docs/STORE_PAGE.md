# Store page (Steam): the words

Copy to paste, from facts the repository holds. Numbers were counted from the data (100 creatures, 47 horrors, 13 regions, 28
dungeons, 41 Elder Signs, 28 achievements, 15 realm tracks, 48 boss themes); change them here when the game changes.

## Short description (Steam: 300 characters at most)

> Go down the Seventy Steps into a Lovecraftian open world in retro 3D. Fight in a soulslike with a sword-cane and a revolver,
> keep your sanity as the dream unravels it, and face forty-seven horrors, from Dunwich to R'lyeh to the court beyond the stars.

(about 270 characters)

## Long description

**Seventy Steps** is a Lovecraftian open-world soulslike in the look of the first 3D games: low-poly horrors in low-poly worlds,
dithered fog, a low-resolution picture, and a night that is meant to be dark.

You are an investigator in Arkham, October 1928. The dream is open to anyone who goes down the stairs. It is a world of thirteen
regions: Miskatonic University, Arkham and the Blasted Heath, Dunwich and the Round Hills, Innsmouth and Devil Reef, Providence and
Kingsport, the Vermont hills, the Mountains of Madness, the archives of Pnakotus, K'n-yan and N'kai, the Dreamlands, Mu and R'lyeh, Yuggoth,
and the gate beyond, with the court at the centre of everything.

- **A soulslike with a mind to lose.** Dodge, block, parry and riposte with a sword-cane; fire a six-shot revolver; heal with West's
  Reagent. Your sanity drains in the dark, at what you see and at what is said, and a failing mind changes the world: wrong stars,
  whispers, horrors that were never there. Laudanum and lamplight bring it back.
- **Forty-seven horrors.** From the Dunwich Horror and Dr. Muñoz to Cthulhu, Hastur, Yog-Sothoth and Azathoth, each in its own
  arena, with its own music and its own demand beyond striking: a blind god that hears you, a ship to drive, powder to scatter, a
  gaze to hide from.
- **An open world with places to rest.** Light Elder Signs, rest, grow stronger with the Echoes you carry (lose them at a fall and fetch
  them back), and travel between the signs. A candle before each horror's fog lets you rise beside it after a fall, or at the sign.
- **A hundred creatures, a hundred ways to die.** Packs that take turns, things that cannot be seen, things that wait in the ground.
- **People and what they know.** Quests, tomes and notes, and strangers who tell you a little, if you listen.
- **Three difficulties**, chosen once as a dream begins: Light Slumber, Deep Slumber, Nightmare. A second journey with harder
  horrors. Three endings.
- **Made to be read.** Rebindable keys, pad support with the prompts of the device in your hand, a cap on every effect of a failing
  mind, screen-shake and brightness settings, cutscenes you may skip, photo mode (P).

## Tags to suggest

Souls-like, Open World, Horror, Lovecraftian, Atmospheric, Dark Fantasy, Retro, Psychological Horror, Third Person, Action RPG,
Singleplayer, Difficult, Pixel Graphics, Low Poly.

## Languages

Interface: English, German, French, Spanish. Spoken lines (people and horrors): English only. Subtitles: the lines are shown as they are
said, in English. Say so in the store's language table (interface: yes in four; full audio: English; subtitles: English).

## Content notes (for the store's questionnaire)

Violence against creatures and people (stylised, low-resolution); cosmic and psychological horror; no blood-and-gore realism; no
nudity; no real-world gambling. Screen effects (warping, flashes of lightning, a failing mind's distortions) can be capped under
Settings › Play › FX intensity. Say it on the page.

## AI-generated content disclosure (Steam requires it for pre-generated content)

State on the store page, in the AI disclosure section:
- **Voices:** the spoken lines of the people and the horrors are synthetic speech, made with ElevenLabs (Eleven v4) from the game's
  own script (`docs/VOICES.md`). The intro narrator is a voice designed for the game in ElevenLabs' Voice Design; one speaker, Morgan, uses the ElevenLabs library voice Josef Hammer.
- **Music:** the fifteen realm tracks, the forty-eight boss themes and the title theme were made with Suno (`public/music/CREDITS.md`).
- **Code, text and dialogue:** written with the help of Claude (Anthropic).
- **Creature art:** the pictures of the creatures (`public/creatures`) were made with image-generation tools (ChatGPT's image
  generation; ElevenLabs' image model for some walks), with frames the author drew afterwards (`docs/CREATURE_ART.md`, `docs/DECISIONS.md`).
- **3D models:** the bodies and the textures of most of the creatures (`public/creatures/models/CREDITS.md`), of the investigator and the fourteen
  townspeople (`docs/FIGURE_MODELS.md`, `docs/PLAYER.md`), the draft horse and the motor car's coachwork (`docs/MOUNTS.md`) were generated with Tripo
  Studio (a 3D model from a text prompt), then cut, rigged and animated for the game with its own tools, and touched up where the tale asks for it.
- **Not AI:** all other textures, the effects, all other 3D shapes and the synthesised sound effects are generated by the game's own code; the
  investigator's animations are keyed in code and made from CC0 performances (`tools/player/motion/CREDITS.md`), the people's, the horse's
  and the car's are code; the arenas' models are free CC0 and CC BY 4.0 ones (`src/data/models/CREDITS.md`). The recorded
  sound effects are CC0 recordings (`public/audio/CREDITS.md`).
- This matches the disclosure on the itch.io page (Graphics, Sounds, Text & Dialog, Code): keep the two the same.

**Before release, check the licences yourself:** that the Suno plan used when each track was made allows commercial release; that the
ElevenLabs plan allows it; and the licence and notice period of the library voice Josef Hammer on its library page (the tools used
here could not show it). This file records what was used; it is not legal advice.

## System requirements

To fill in from `docs/PERFORMANCE.md` once `?bench` has been run on real machines. Until then, state only what is known: a graphics
card and browser engine with WebGL 2 (the desktop game carries its own), and a controller or a keyboard and mouse.

## Pictures Steam asks for

Header capsule 460 × 215, small capsule 231 × 87, main capsule 616 × 353, vertical capsule 374 × 448, library capsule 600 × 900,
library hero 3840 × 1240, library logo (transparent), page background 1438 × 810, at least five screenshots at 1920 × 1080, and a
trailer. `node tools/store_shots.mjs` makes stills and the capsules from the game (see `docs/PRESS_KIT.md`).

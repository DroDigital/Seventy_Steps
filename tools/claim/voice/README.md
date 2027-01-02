# How the voice in the night sky was made

These programs made `public/audio/claim/*.mp3` (what is heard, and why: [docs/SOUND.md](../../../docs/SOUND.md), "The voice in the night sky"; what it means: [docs/OUTSIDENESS.md](../../../docs/OUTSIDENESS.md) 4.5) and the thud and breath with
which Azathoth sinks back (`public/audio/places/azathoth/end1.mp3`). They are kept so that a word, a note or a level can be changed without singing all of it anew.

The tune and its times are those of `src/data/claimSong.ts`, and stand once more at the top of `voice.py`: whoever changes the one changes the other.

## What they need

- **The takes**, in `$CLAIM_VOICE/raw/`. They are not in the repository; the author has them in a zip (*the song in the sky, programs and takes*). Without them they can be asked for again, and will sound a little different:

  | Files | Asked for (ElevenLabs, 2 January 2027) |
  | --- | --- |
  | `lavinia`, `pth`, `eliza`, `ward`, `mazu`, `atal` `-1` to `-3` | voice design, `eleven_ttv_v4`, with the cast's own descriptions (`tools/voices/people.json`) and the seeds 1928, 1846, 1772, 1928, 1932, 1920: the first eight lines of the rhyme, three readings each |
  | `gilman-1`; `page`, `narr-sing` | speech, `eleven_v4`, in Gilman's voice and in the narrator's: the eight lines; the notebook's page; the first two lines, sung |
  | `m-woman1`, `m-man1`, `m-boy1` | music, `eleven_music_v2_5`, 32 to 40 seconds: *A single unaccompanied female voice, a cappella, one singer only, no instruments, no harmony, no backing voices. A very slow old lullaby sung under the breath, soft, straight tone with no vibrato at all, each syllable held long on one pure steady note, legato, low to middle register, close microphone in a completely dry room, no reverb, no echo. Free slow tempo, about 50 beats per minute, hushed, tender and even from beginning to end.* (and the same for *a deep gentle bass* and for a boy), with four lines of the rhyme |
  | `breath-1` to `-4` | sound effect, 1.5 s: a choir taking one breath |
  | `flute-1` to `-4` | sound effect, 4 s: *One single long held note on a small cracked flute made of bone, badly made, thin and breathy, the pitch a little unsteady, air hissing past the blow hole. Steady from beginning to end, close and dry, no melody, no second note, no reverb.* |
  | `his-in-2`, `his-in-3`, `his-out-1`, `his-out-3` | the narrator's voice, breathing |
  | `thud`, `sigh-1`, `sigh-2` | sound effects; their words are in `tools/place_sounds.json`, `azathoth`, `end` |

- **Python** with `numpy scipy librosa soundfile pyworld pyloudnorm` (pyworld wants `setuptools<81`); for `align.py` also `torch transformers huggingface_hub`; for `settle.py` what `tools/place_sounds.py` needs (`av`). And `ffmpeg`.

## In what order

```bash
export CLAIM_VOICE=/where/the/takes/lie        # holds raw/; work/ and out/ come beside it (about 3 GB when all of it is made)
export CLAIM_INTO=/tmp/try                     # only to look first: another root to write into, with a copy of src/data/claimSwell.ts in it. Without it: this repository
python3 align.py lavinia-1 lavinia-2 ...       # once for every take that is sung: where in it each syllable lies
python3 stems.py stars hum halo hi mid low slide                      # the layers of the scene, each where it is heard from...
python3 under.py; python3 heart.py; python3 hush.py; python3 after.py # ...what lies under it, and what comes after the silence
python3 mix.py                                 # the scene, seconds 0 to 75
python3 rest.py couplets steps flute           # the later songs and the three flutes
python3 export.py                              # the scene and those into the game, and how the picture swells by them
python3 answer.py; python3 flutes.py; python3 breaths.py; python3 settle.py                             # these put themselves in
```

| Program | What it makes |
| --- | --- |
| `voice.py` | one voice laid on the notes: a take is taken apart into pitch, spectrum and breath (WORLD) and put together again on the tune; the sky's long tail; the room into which voices are laid |
| `stems.py`, `under.py`, `heart.py`, `hush.py`, `after.py` | the stars, the note, the lines, the strange note; what turns over and mutters; his heart; the breath and the hush; what is left of it |
| `mix.py` | the scene out of its layers, and the silence in it, sample for sample |
| `rest.py` | four couplets, the first line by a hundred, twelve, three and one, the three flutes |
| `flutes.py` | the one flute at the Court, three times round, and its last couplet |
| `answer.py` | the low note with which it answers whoever looks up |
| `breaths.py` | his own two breaths, and the crickets |
| `settle.py` | Azathoth sinks back |
| `loud.py`, `game.py` | loudness (BS.1770); the one way into the game: a recording and its own row in the two tables of `src/data/claimSwell.ts`, nothing else |

Each take's chances are seeded: the same takes give the same recordings. Tried on the day this was written: the scene, the songs, the flutes and the sinking back came out as the game has them.

After a change: `npx vitest run tests/claimVoice.test.ts tests/claimSong.test.ts tests/samples.test.ts`, and `node tools/claim_hear.mjs <out>` or `node tools/court_hear.mjs <out>` to hear it in the running game.

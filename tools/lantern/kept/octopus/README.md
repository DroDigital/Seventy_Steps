# The lantern with the octopus's arms, kept (2026-12-30)

The investigator's lantern as it was before its tank was made plainer: eight arms with suckers about the glass, eight more on the cap, a scaled shoulder, barnacles on the foot. The author, of the
new one: "save a copy of the lamp so I can go back to it if I want". It is not in the game and does not ship: nothing reads this folder.

To have it back in the game, whole (the game's code reads either file as it is):

```bash
cp tools/lantern/kept/octopus/lantern.s7m tools/lantern/kept/octopus/CREDITS.md public/lantern/
```

To work on it again, put its builder back as well, and build:

```bash
cp tools/lantern/kept/octopus/{build,shapes,skin}.py tools/lantern/
```

- `lantern.s7m`: the model, byte for byte as it was in the game.
- `build.py`, `shapes.py`, `skin.py`: the parts of its builder that have changed since. The rest (`light.py`, `page.py`, `source.py`) is as it was. They do not run from here.
- `CREDITS.md`: where it comes from (Poly Haven's "Lantern 01", CC0) and what was made on top of it.

# Font credits

> Seventy Steps itself is © 2026 Alessandro A. Foddis (DigitalDro), all rights reserved (see `LICENSE`). This file credits the work of others:
> the licences named here (CC0, CC BY, OFL, Apache and the like) apply to that work only, never to the game.

The interface's typefaces (round 74; Vollkorn and the two of the game's own since 2026-12-23), set in `src/ui/hudKit.ts` and loaded by `src/ui/fonts.ts`. Their licences allow the fonts to be
embedded in a game and sold with it; the licence texts are beside the files. The files here are the fonts with their outlines and
features left as released, **cut down** to the Latin letters, punctuation and symbols the game prints (Basic Latin, Latin-1, Latin
Extended-A, œ, general punctuation, €, ™, the arrows, −, ≥, ▲, ◇) and packed as WOFF2. That is the change Apache 2.0 asks to be stated
for Special Elite. What else was changed is said at each font (Vollkorn's figures; Seventy Titling, which is a font made from another).

- `Vollkorn-Regular.woff2`, `Vollkorn-Italic.woff2`, `Vollkorn-SemiBold.woff2`: **Vollkorn**, by Friedrich Althausen. Copyright 2018 The Vollkorn
  Project Authors. Licence: SIL Open Font License 1.1, `OFL-Vollkorn.txt`. The game's text face. Changed: subset to the characters the game
  prints, its lining, tabular figures made the ones the digits are set in (oldstyle in the release), and the upright 3, flat-topped and at
  small sizes too near the 5, drawn round, after the italic's, from its own 2 and 3, by `tools/fonts/build_fonts.py`.
  Source: https://github.com/FAlthausen/Vollkorn-Typeface (the static fonts of the npm package `@fontsource/vollkorn`)
- `SeventyTitling-Regular.woff2`: **Seventy Titling**, the engraved capitals of the game's titles, made for it by `tools/fonts/build_fonts.py`
  from **IM Fell Double Pica SC**, a digitisation by Igino Marini of a type of the Fell collection. Copyright (c) 2010, Igino Marini.
  Licence, of the original and of this: SIL Open Font License 1.1, `OFL-SeventyTitling.txt`, which says what was changed (heavier capitals
  with an inline, small capitals a little heavier, a subset; and renamed). Source: https://github.com/google/fonts/tree/main/ofl/imfelldoublepicasc
  (the npm package `@fontsource/im-fell-double-pica-sc`)
- `SeventySigns-Regular.woff2`: **Seventy Signs**, the interface's marks (an Elder Sign, a star-stone, an Echo, a vial, a lantern, arrows,
  lozenges), drawn in code for the game (`tools/fonts/signs.py`): the game's own, `LICENSE-SeventySigns.txt`.
- `IMFellEnglish-Regular.woff2`, `IMFellEnglish-Italic.woff2`: **IM Fell English**, a digitisation by Igino Marini of the types of the
  Fell collection, cut in the seventeenth century. Copyright (c) 2010, Igino Marini. Licence: SIL Open Font License 1.1,
  `OFL-IMFellEnglish.txt`. It has one weight, oldstyle figures and no arrows, minus sign, ≥, ▲ or ◇, which the system serif behind it
  in `SERIF` supplies. Source: https://github.com/google/fonts/tree/main/ofl/imfellenglish
- `SpecialElite-Regular.woff2`: **Special Elite**, a worn typewriter face, set in the intro's telegram until round 101 (no card uses it now; the file stays loaded). Copyright (c) 2010 by Brian J.
  Bonislawsky DBA Astigmatic (AOETI). Licence: Apache License 2.0, `LICENSE-SpecialElite.txt`. It has no arrows, ≥, ▲ or ◇. Source:
  https://github.com/google/fonts/tree/main/apache/specialelite

- `EBGaramond-Regular.woff2`, `EBGaramond-Italic.woff2`: **EB Garamond**, by Georg Duffner and Octavio Pardo. Licence: SIL Open Font License 1.1, `OFL-EBGaramond.txt`. The variable originals were instantiated at weight 400, subset to Latin letters and the game's symbols, and packed as WOFF2. Source: https://github.com/google/fonts/tree/main/ofl/ebgaramond
  The same two files are registered a second time as `Fell Figures` for the digits and % alone (`src/ui/fonts.ts`), set ahead of IM
  Fell English, whose figures are oldstyle; the files are unchanged.

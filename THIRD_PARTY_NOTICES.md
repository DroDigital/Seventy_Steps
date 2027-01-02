# Third-party notices

This file lists third-party material only. The project's own licence is in `LICENSE`: Seventy Steps is
© 2026 Alessandro A. Foddis (DigitalDro), all rights reserved. The Creative Commons and other licences
named below apply to the third-party material they are listed against, never to the game.

Its effects, its synthesised sounds and most of its textures are made in code; the ground of the open land is laid from
photographs (below). Other parts are made with generative AI tools:
the bodies of most of the creatures (`public/creatures/models/CREDITS.md`), of the investigator and the
townspeople, the draft horse and the motor car's coachwork (Tripo Studio, then cut, rigged and animated for the
game), the pictures of the creatures (`public/creatures`: ChatGPT's image generation, and ElevenLabs' image
model for some walks, with frames the author drew afterwards), the voices (ElevenLabs, Eleven v4) and the music
(Suno), and the code and the text were written with the help of Claude (Anthropic). What it ships from others is listed here, with each licence as its authors require.

## three.js

The game's renderer, bundled into the build.

```
The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

## Atmospheric effects, physics and spatial audio

The game bundles three-custom-shader-material, three.quarks, quarks.core and three-mesh-bvh
under the MIT licence. Rapier 3D, Resonance Audio and Omnitone use Apache 2.0. See
[the bundled notices](public/RENDERER-LICENSES.txt) and the [Apache 2.0 text](public/fonts/LICENSE-SpecialElite.txt).

## Electron

The desktop shell. A packaged build also ships Electron's own `LICENSE` and `LICENSES.chromium.html`
(the notices of Chromium and the libraries it carries), which Electron's distribution includes; a
package must keep both beside the executable.

```
Copyright (c) Electron contributors
Copyright (c) 2013-2020 GitHub Inc.

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Recorded sounds

The recorded sounds in `public/audio` are from Freesound, every one dedicated to the public domain
under Creative Commons 0 (CC0 1.0 Universal). No notice is required; each file is credited anyway, with
its source recording and treatment, in [`public/audio/CREDITS.md`](public/audio/CREDITS.md).

## Baked models, flames, smoke and surface patterns

The 3D models stood in the arenas, boss places and dungeons are baked from free models into the game's own data (nothing is loaded as a source file at run
time); the pixel flames and the smoke are cut from two free animations, the quiet blows' small smear mark takes its fray from the mottle of a smoke of Kenney's CC0 Particle Pack, and the stone, flagstone and plank patterns from a PS1 dungeon pack. Each source, its author,
its licence (CC0 1.0 or Creative Commons Attribution 4.0, with the credit text the licence asks for) and what was changed are in
[`src/data/models/CREDITS.md`](src/data/models/CREDITS.md).

## The open land's grounds

The pictures in `public/ground` are made for the game (`tools/ground`) out of photographed surfaces from Poly Haven and ambientCG, all dedicated to the
public domain under Creative Commons 0 (CC0 1.0 Universal). No notice is required; every photograph is named anyway, with the grounds it is in, in
[`public/ground/CREDITS.md`](public/ground/CREDITS.md).

## The stars

`src/data/starCatalogue.ts`, the 1136 brightest stars as the sky shows them, is written by `tools/star_catalogue.mjs` from the data of d3-celestial 0.7.35
(Olaf Frohn), which has them from XHIP: An Extended Hipparcos Compilation (Anderson E., Francis C., 2012; VizieR V/137D). The text below also ships with the game, in
[the bundled notices](public/RENDERER-LICENSES.txt).

```
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
this list of conditions and the following disclaimer in the documentation
and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors
may be used to endorse or promote products derived from this software without
specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Title theme

`public/music/subterranean-pulse.mp3`. Its author and licence are not yet recorded; they must be
before a release.

## H. P. Lovecraft

The game is after the fiction of H. P. Lovecraft and the tales he revised or wrote with others. No
text of theirs is reproduced beyond names and brief allusions.

## Controllers in the desktop shell (gamepad-node, @kmamal/sdl, SDL2)

The desktop shell reads controllers natively (round 36) with `gamepad-node` (ISC licence, Luis Montes),
over `@kmamal/sdl` (MIT licence, Konstantinos Kamaras), which ships SDL2 (zlib licence, Sam Lantinga and
the SDL contributors). A packaged build must keep their licence texts (each package's `LICENSE`, and
SDL's, in the package's `dist`) with it.

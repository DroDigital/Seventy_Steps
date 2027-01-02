/**
 * node tools/film/sound/times.mjs   (2026-12-26)
 *
 * What the films' sound is laid to (mix.py), out of the films themselves, beside this file as times.json: how long each scene is, which of the narrator's recordings is said over it and
 * when, and how the hands that write go: a hundred times a second how fast the pen (the sign on Armitage's desk) and the chalk (Peaslee's stair) go over what they write on, metres a
 * second, 0 where they are lifted. Run it again when a scene's length, its words or either drawing has changed.
 */
import { writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const load = (path) => vite.ssrLoadModule(path);
  const { penGoes } = await load('/src/render/film/setDesk.ts');
  const { chalkGoes } = await load('/src/render/film/chalkBoard.ts');
  const { INTRO_FILM } = await load('/src/data/filmsIntro.ts');
  const { endingFilms } = await load('/src/data/filmsEnding.ts');
  const { lengthOf } = await load('/src/data/film.ts');
  const { clipOf } = await load('/src/data/speech.ts');
  const { NARRATOR } = await load('/src/data/intro.ts');
  const speeds = ({ at, secs }) => Array.from({ length: Math.ceil(secs * 100) }, (_, i) => {
    const [a, b] = [at(i / 100), at((i + 1) / 100)];
    return a.up > 0.001 && b.up > 0.001 ? 0 : Number((Math.hypot(b.x - a.x, b.y - a.y) * 100).toFixed(3));
  });
  const scenes = [INTRO_FILM, ...Object.values(endingFilms())].flatMap((film) => film.scenes);
  const out = {
    secs: Object.fromEntries(scenes.map((s) => [s.id, Number(lengthOf(s).toFixed(3))])),
    said: Object.fromEntries(scenes.filter((s) => s.say).map((s) => [s.id, { file: clipOf(NARRATOR, s.say), at: s.voice ?? 0, hush: s.hush }])),
    pen: speeds(penGoes()),
    chalk: speeds(chalkGoes()),
  };
  writeFileSync(new URL('./times.json', import.meta.url), `${JSON.stringify(out)}\n`);
  console.log(out.secs, out.said, `pen ${out.pen.length / 100} s, chalk ${out.chalk.length / 100} s`);
} finally {
  await vite.close();
}

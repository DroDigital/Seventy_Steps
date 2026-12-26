/** The films' lab (tools/film_shots.html; dev only): the stage and its sets, and a photograph of a scene at a moment. */

import { loadFonts } from '/src/ui/fonts.ts';
import { filmLength, lengthOf } from '../src/data/film';
import { FILMS } from '../src/data/films';
import { loadFigureModels } from '../src/render/figureModels';
import { loadFireBook } from '../src/render/fireBook';
import { loadModels } from '../src/render/modelKit';
import { createPipeline } from '../src/render/pipeline';
import { createFilmStage } from '../src/render/film/filmStage';
import { SETS } from '../src/render/film/sets';

export async function startFilmLab() {
  const params = new URLSearchParams(location.search);
  const pipeline = createPipeline(document.body);
  pipeline.resize(true, Number(params.get('res') ?? 2));
  await Promise.all([loadFonts(), loadModels(), loadFigureModels(), loadFireBook()]); // (its faces too, as the game has them before anything is written)
  const sets = {}; // each set there is so far, by its id (for a look at what stands in it)
  const makers = Object.fromEntries(Object.entries(SETS).map(([id, { make, things }]) => [id, { things, make: () => (sets[id] = make()) }]));
  const stage = createFilmStage(pipeline, makers, params.get('print') !== 'off');
  const find = (id) => {
    for (const f of Object.values(FILMS)) for (const s of f.scenes) if (s.id === id) return { film: f, scene: s };
    throw new Error(`no scene ${id}`);
  };
  const ready = new Set();
  return {
    pipeline,
    stage,
    sets,
    scenes: () => Object.fromEntries(Object.values(FILMS).map((f) => [f.id, { seconds: filmLength(f), scenes: f.scenes.map((s) => [s.id, lengthOf(s), s.shots.map((x) => x.dur)]) }])),
    /** Scene `id` at `t` seconds, as a PNG: the frames just before it are drawn too, so what eases is where it would be. */
    async shoot(id, t) {
      const { scene } = find(id);
      if (!ready.has(id)) {
        await stage.prepare({ id, scenes: [scene] });
        ready.add(id);
      }
      const t0 = performance.now();
      for (const back of [0.05, 0]) stage.draw(scene, Math.max(0, t - back), 10 + t - back, 0);
      return { ms: Math.round(performance.now() - t0), calls: pipeline.renderer.info.render.calls, png: pipeline.shot().toDataURL('image/png') };
    },
  };
}

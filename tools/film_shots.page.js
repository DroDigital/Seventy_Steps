/** The films' lab (tools/film_shots.html; dev only): the stage and its sets, and a photograph of a scene at a moment. */

import { loadFonts } from '/src/ui/fonts.ts';
import { filmAt, filmLength, lengthOf } from '../src/data/film';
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
  const makers = Object.fromEntries(Object.entries(SETS).map(([id, maker]) => [id, { ...maker, make: () => (sets[id] = maker.make()) }]));
  const stage = createFilmStage(pipeline, makers, params.get('print') !== 'off');
  const find = (id) => {
    for (const f of Object.values(FILMS)) for (const s of f.scenes) if (s.id === id) return { film: f, scene: s };
    throw new Error(`no scene ${id}`);
  };
  const done = new Set();
  /** Builds what a scene is played in, once. */
  const ready = async (id) => {
    if (done.has(id)) return;
    await stage.prepare({ id, scenes: [find(id).scene] });
    done.add(id);
  };
  return {
    pipeline,
    stage,
    sets,
    ready,
    scene: (id) => find(id).scene,
    scenes: () => Object.fromEntries(Object.values(FILMS).map((f) => [f.id, { seconds: filmLength(f), scenes: f.scenes.map((s) => [s.id, lengthOf(s), s.shots.map((x) => x.dur)]) }])),
    /** Scene `id` at `t` seconds, or a film at `t` seconds of its own (`intro`: with one scene going over into the next), as a PNG: the frame just before it is drawn too, so what eases is where it would be. */
    async shoot(id, t) {
      const film = FILMS[id];
      const now = film ? filmAt(film, t) : { scene: find(id).scene, t, ending: null };
      for (const scene of [now.ending?.scene, now.scene]) if (scene) await ready(scene.id);
      const t0 = performance.now();
      for (const back of [0.05, 0]) stage.draw(now.scene, Math.max(0, now.t - back), 0, now.ending && { ...now.ending, t: now.ending.t - back });
      return { ms: Math.round(performance.now() - t0), calls: pipeline.renderer.info.render.calls, png: pipeline.shot().toDataURL('image/png') };
    },
  };
}

import re, sys
R = '/home/user/Seventy_Steps/'
H = re.compile(r'<<<<<<< ours\n(.*?)\|\|\|\|\|\|\| base\n(.*?)=======\n(.*?)>>>>>>> theirs\n', re.S)
def go(path, *picks):
    s = open(R + path).read()
    found = list(H.finditer(s))
    assert len(found) == len(picks), (path, len(found), len(picks))
    out, at = [], 0
    for m, pick in zip(found, picks):
        out.append(s[at:m.start()]); at = m.end()
        o, b, t = m.groups()
        if callable(pick): new = pick(o, t)
        else: new = {'o': o, 't': t, 'ot': o + t, 'to': t + o}.get(pick, pick)
        out.append(new)
    out.append(s[at:])
    open(R + path, 'w').write(''.join(out))
def sub(a, b):
    def f(o, t):
        assert t.count(a) == 1, (a, t)
        return t.replace(a, b)
    return f
go('src/data/creatureFx.ts', 't')
go('src/main.ts',
   "import { MODEL_LOAD } from './render/models/modelLoad';\nimport { sheetsOf } from './render/models/modelSheet';\n",
   lambda o, t: t.replace(".then(() => pipeline.warm(scene, camera)).then(nextFrame); // (the far land stands there when the veil lifts, and the card has it)",
                          ".then(() => pipeline.warm(scene, camera)).then(() => sheetsOf(pipeline.renderer).behindVeil()).then(nextFrame); // (the far land stands there when the veil lifts, and the card has it)")
                 .replace("once near chunks stand and the GPU has caught up", "once near chunks stand, the GPU has caught up and whoever is in sight, the investigator first, wears the picture made for him"),
   sub("his.burst(id, s, time) }); // (made below)", "his.burst(id, s, time) }, pipeline.renderer); // (made below)"),
   sub("createGore(game, blood), blood, physics);", "createGore(game, blood), blood, physics, pipeline.renderer);"))
go('src/render/actorViews.ts', lambda o, t: t.replace("his: his blood", "his: his blood").replace("his?: HisBlood): ActorViews {", "his?: HisBlood, renderer?: THREE.WebGLRenderer): ActorViews {").replace("(struckWounds.ts). */", "(struckWounds.ts). `renderer`: whose graphics card the people's pictures are to be on, where they are sent for before anyone is seen. */"))
go('src/render/companionFigure.ts', sub('tintFittedPage(', 'tintFitted('))
go('src/render/creatureViews.ts', sub('physics?: PhysicsHost)', 'physics?: PhysicsHost, renderer?: THREE.WebGLRenderer)'), sub(', blood, physics);', ', blood, physics, renderer);'))
go('src/render/figureModels.ts', 'o')
go('src/render/finaleMan.ts', sub('tintFittedPage', 'tintFitted'))
go('src/render/models/modelBatch.ts', lambda o, t: o + t.replace("rawPage(matter, spilt, filter)", "rawPage(matter, spilt, filter, !!sheet)"))
go('src/render/models/modelViews.ts',
   "import { FAR_READ, MODEL_TONE_SHARE, PICTURE_LIGHT, PICTURE_TONE_SHARE, RISEN_ARMS } from '../../data/creatureFx';\nimport { EYE_LIGHT, eyeLightOf } from '../../data/eyeLights';\nimport { SIM } from '../../data/tuning';\n",
   sub("blood?: Blood, physics?: PhysicsHost): ModelViews {\n", "blood?: Blood, physics?: PhysicsHost, renderer?: THREE.WebGLRenderer): ModelViews { // (`renderer`: whose graphics card the sheets are to be on that are sent for before their bodies are drawn)\n"),
   lambda o, t: o[:o.index("  const batchOf = ")] + o[o.index("  const foresaw"):o.index("  if (MODELS.on) for")] + t[t.index("  for (const made of everyBatch"):])
go('src/render/playerBody.ts', lambda o, t: t + "import { readySheet, wearSheet } from './figureSheet';\n", 'ot', sub("fitted: true,\n", "fitted: true, model,\n"))
go('src/render/shaders/world.ts', "${LANTERN_POOL_GLSL}\n${PLAYER_SHADE_FRAG}${FIGURE_TINT_GLSL}\n${LAMPS_GLSL}\n")
go('src/render/showcase.ts', 'ot'.__class__("import { FIGURE_TINT_GLSL, PLAYER_EYES_FRAG } from './shaders/figureSkin';\nimport { HOLLOW_PLACE, LOOSE_COAT_PLACE, LOOSE_COAT_VERT } from './shaders/looseCoat';\n"),
   sub("'FIGURE_FORM', 'FIGURE_LIT', 'UNDER_COAT', 'LOOSE_COAT']", "'FIGURE_FORM', 'FORM_APART', 'FIGURE_LIT', 'UNDER_COAT', 'LOOSE_COAT', 'FIGURE_TINT']"), 'ot', 'to')
go('src/render/showpieces.ts', lambda o, t: t + "import type { Rgb } from './palette';\n", lambda o, t: t.replace("paintedIn(f.skin?.mesh)", "paintedIn(f.skin)"))
go('tests/figureModels.test.ts', lambda o, t: t.split("\n")[0] + "\n" + o)
go('tools/creatures/creatures/nameless_city_reptile_paint.py', lambda o, t: o.split("\n")[0] + "\n" + t)
go('tools/demo/assets.ts', lambda o, t: o + t.split("\n", 1)[1], lambda o, t: t.split("\n", 1)[1],
   lambda o, t: "  return /^creatures\\/(reviewed|allies)\\//.test(file) ? join(root, ART_ROOT, file) : join(root, 'public', file);\n")
go('tools/menu_shots.page.js', lambda o, t: t.replace("return { ERRAND_IDS,", "return { undressed: () => SHEETS.making > 0 || waitingInSight(), ERRAND_IDS,"))

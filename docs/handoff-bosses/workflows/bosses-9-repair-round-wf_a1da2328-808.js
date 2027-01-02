export const meta = {
  name: 'bosses-9-repair-round',
  description: 'Mend what the blind judges found: two engine causes, then the weakest bodies, then a second blind look',
  phases: [
    { title: 'Engine', detail: 'the onset of a wound; turn, sidestep and stagger' },
    { title: 'Together', detail: 'both mends in one tree, checked' },
    { title: 'Bodies', detail: 'the bodies the judges liked least, file by file' },
  ],
}
const S = '/tmp/claude-0/s/943920240105/scratchpad'
const HEAD = `Read the brief ${S}/brief/REPAIR2.md whole, and docs/BOSS_MOTION.md where your work touches it.`

const [onset, rows] = await parallel([
  () => agent(`You are a senior animation-systems programmer and an animator. ${HEAD} Yours is cause A, the onset of a wound, for all 56 bodies, in the git worktree /home/user/ss_e2 (branch work/e2). Notes: ${S}/notes/onset.md. Another mends cause B at the same time in another tree (gaze, carriage, footwork, hold): keep to hurt.ts, throw.ts, flesh.ts, guard.ts, made.ts, hinge.ts, modelKnock.ts, woundTuning.ts and what they call, so that the two can be joined. Your last message: the cause, the mend and why it won over other ways, files and commits, for every body the pixels the struck place has gone by frame 4 before and after (a table), the films, tests, what it costs, what is still not right, the texts for docs/DECISIONS.md and CHANGELOG.md.`,
    { label: 'engine: the onset of a wound', phase: 'Engine', effort: 'xhigh' }),
  () => agent(`You are a senior animation-systems programmer and an animator. ${HEAD} Yours is cause B, the turn on the spot, the sidestep and the stagger, for all 56 bodies, in the git worktree /home/user/ss_e3 (branch work/e3). Notes: ${S}/notes/clipsback.md. Another mends cause A at the same time in another tree (hurt.ts, throw.ts, flesh.ts, guard.ts, woundTuning.ts): leave those files, so that the two can be joined. If a body's own data file is at fault, mend it there too (src/data/motion/bosses/<id>.ts). Your last message: for each of the three its cause and the mend, files and commits, for every body named in tally.txt under these rows what became of it with its film, numbers (feet, snaps), tests, what is still not right, the texts for docs/DECISIONS.md and CHANGELOG.md.`,
    { label: 'engine: turn, sidestep, stagger', phase: 'Engine', effort: 'xhigh' }),
])
if (!onset || !rows) return { onset, rows }

const joined = await agent(`You are a senior engine programmer. ${HEAD} Two mends of the bosses' motion must become one: work/e2 (the onset of a wound) in /home/user/ss_e2, and work/e3 (turn, sidestep, stagger) in /home/user/ss_e3. Their makers' last words:\n\n<onset>\n${onset}\n</onset>\n\n<rows>\n${rows}\n</rows>\n\nIn /home/user/ss_e2 merge work/e3 into work/e2, settle clashes by understanding both, and check with a stranger's eye: film a dozen bodies of every build (wound onsets, turn:own, dodge, react:stagger, a wound in the midst of a blow) with --pair, look at every picture; mend what is not right; all of tests/boss*, model*, life* pass (two halves side by side in the background), npx tsc --noEmit clean. Commit on work/e2, do not push. Notes: ${S}/notes/join2.md. Your last message: what clashed, what you saw and mended, test results, what those who now go through single bodies should know (ten lines).`,
  { label: 'bring both mends together', phase: 'Together', effort: 'high' })
if (!joined) return { onset, rows, joined }

const GROUPS = [
  ['father_dagon', 'dunwich_horror', 'rhan_tegoth', 'ghatanothoa', 'nug', 'shub_niggurath', 'tsathoggua', 'bokrug'],
  ['nyarlathotep_eldritch', 'high_priest_eldritch', 'zkauba_eldritch', 'curwen_pit_thing', 'whisperer', 'whisperer_eldritch', 'the_outsider', 'shoggoth', 'shoggoth_boss'],
  ['azathoth', 'zann_window_thing', 'flying_polyp', 'flying_polyp_boss', 'martins_beach_horror', 'hastur', 'ancient_ones', 'black_man', 'haunter_of_the_dark'],
  ['yig', 'yeb', 'umr_at_tawil', 'terrible_old_man', 'other_gods', 'nyarlathotep', 'dr_munoz', 'daemon_pipers', 'simon_orne', 'keziah_mason', 'mother_hydra', 'yog_sothoth'],
]
const bodies = await parallel(GROUPS.map((g, i) => () => agent(
  `You are an animator of long standing who knows this game's bosses. ${HEAD} The two causes that ran through all bodies are mended in the git worktree /home/user/ss_e2 (branch work/e2); the one who joined them says:\n\n${joined}\n\nYours now are single bodies, one file each, src/data/motion/bosses/<id>.ts in that tree: ${g.join(', ')}. The judges liked these least, or named grave faults. For each: read judge/verdicts/<body>.md and what docs/BOSS_MOTION.md and grep -n "<name>" docs/DECISIONS.md say of it (the author's likes and dislikes stand above a judge's), film the rows named there as they now are (many will be mended already), and mend what a player can see: first every row in which the clips alone were better, then wounds that look alike or hardly answer, then faults of 3 and more, then a waiting that is stone and blows with one part moving over a still body (as far as the life may: not in the frames that strike, and not what is the clip's own by design: say so then). Three rounds of looking. Nothing generic: each after its own kind and tale. Another three work on other bodies in the same tree: edit only your bodies' files, commit only those, by name; an engine file (src/render/models/life/) only for a plain error, with a word in your answer, and never so that another body changes. Run tests/boss*.test.ts once at the end, in the background. Notes: ${S}/notes/round2_${i + 1}.md. Your last message: for each body what was wrong, what you did, its films (--was the old file), what is the clip's own and stays, and its changed line for the table in docs/BOSS_MOTION.md where that changed (do not edit that file: others would clash).`,
  { label: `bodies: ${g[0]} and ${g.length - 1} more`, phase: 'Bodies', effort: 'high' })))
return { onset, rows, joined, bodies }
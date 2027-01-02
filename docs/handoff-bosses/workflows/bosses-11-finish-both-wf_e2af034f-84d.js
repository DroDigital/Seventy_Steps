export const meta = {
  name: 'bosses-11-finish-both',
  description: 'Finish the cut-off work: the last bodies of the motion, the last shapes, then the solid parts joined and tried again',
  phases: [
    { title: 'Finish', detail: 'motion: open bodies and all its tests; shapes: last reds, tables, commits' },
    { title: 'Join', detail: 'rules and shapes in one tree, tried again' },
  ],
}
const S = '/tmp/claude-0/s/943920240105/scratchpad'
const HOUSE = `House: plain English comments that say why, one statement a line, no mention of any AI model; no threshold of a present test loosened, none skipped; mend causes, not symptoms. Commit every finished step by name on the branch of your tree, messages ending with exactly
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01U2DbPkix5vh58QXMQdbGxP
Do not push. Do not touch docs/DECISIONS.md or CHANGELOG.md: give their text in your answer.
A usage limit cut off those before you, and may cut you off at any moment: write notes as you go; no long waiting in the foreground, no file read twice, output cut short before it is printed. The container was restarted since: no process and no dev server of theirs runs any more. Four cores, one other helper on them: two heavy commands at most, each split so that it answers in about a minute; whole suites in two halves in the background.`
const SOLID = `Every part of a boss is solid to the investigator (docs/BOSS_SOLID.md is the design). The author's words: "Every part of the boss should have collision, so the investigator can't clip through." They were promised: nobody is trapped or shoved unfairly. 'Before' all this is /home/user/ss_check (read only).`

const [motion, solid] = await parallel([
  () => agent(`You are an animator and animation-systems programmer. In /home/user/ss_e2 (branch work/e2) the bosses' motion has been through a repair round after blind judges (brief ${S}/brief/REPAIR2.md; design docs/BOSS_MOTION.md; verdicts ${S}/judge/verdicts/<body>.md). Both engine causes are mended and joined; four helpers then went through 38 single bodies, and were cut off when nearly done. Their notes: ${S}/notes/round2_1.md to round2_4.md. Finish it:
1. Open and uncommitted: src/data/motion/bosses/ of dunwich_horror, rhan_tegoth, ghatanothoa, nug, shub_niggurath, tsathoggua, bokrug (round2_1.md; old files in ${S}/was1/). Look at a film of each, old against new (tools/motion_strips.mjs --was), mend what is not right, commit.
2. Whatever the notes leave open (round2_4: bossCloth 'stiff in its hand' red for Keziah, Orne, the Old Man: time or fault?; the polyps, the shoggoths, zann).
3. A stranger's look over all 38: one contact sheet per few bodies (a wound or two, turn:own, dodge, react:stagger, death) and mend only what is plainly wrong. What was preferred by the judges in the clips alone must now be at least as good: judge/tally.txt, 'lost to the clips alone'; where it still is not, take the life back there.
4. All of tests/boss*, model*, life* pass (a 30 s timeout under load is run again alone with --testTimeout 300000), npx tsc --noEmit and npm run check:shell clean. The table of bodies in docs/BOSS_MOTION.md brought up to date for every body whose motion changed (git diff 3ce657a3e..HEAD -- src/data/motion/bosses, and the commits' messages say what), and docs/MAP.md for new files.
${HOUSE}
Notes: ${S}/notes/round2_end.md. Last message: for every body of the 38 one line (what is different now), what is the clip's own and stays, what still falls short, tests, cost of a frame if it changed, and the final texts over the whole repair round for docs/DECISIONS.md and CHANGELOG.md (the second in a player's words).`,
    { label: 'motion: finish the repair round', phase: 'Finish', effort: 'high' }),
  async () => {
    const shapes = await agent(`You are a senior gameplay programmer and technical artist of soulslike games. ${SOLID} Yours are the SHAPES, in /home/user/ss_col (branch work/col): the capsules of every boss fitted to its drawn skin. The one before you had it nearly done, nothing is committed yet: ${S}/notes/col_shapes.md says everything (causes found, fitter, bakes, measures, draft texts; the findings it answers: ${S}/notes/col_truth_code_report.md 1, 3 to 8 and 11). First of all commit what stands, in sensible steps. Then finish: the four reds of tests/hurtShapes (last line of the notes) and the last bakes if any is missing (one at a time: memory), the measure after (s1.jsonl) and the table in docs/BOSS_SOLID.md, the audit tests/bossSkin.test.ts with its named exceptions, pictures from the running game of the worst six before and after, looked at by yourself, the cost of a frame and of loading. Fights that grew harder or easier by it (bands b0_* against b1): say so with numbers, the numbers in src/data are the next one's. Run tests/solid*, bossSolid*, hurt*, colossusStance, creature* and npx tsc --noEmit.
${HOUSE}
Notes: go on in ${S}/notes/col_shapes.md. Last message: cause, mend, the table for every boss of skin without a shape and of thin air before and after, cost, pictures (paths), tests, bands that moved, what still falls short, the texts for docs/DECISIONS.md and CHANGELOG.md.`,
      { label: 'solid: finish the shapes', phase: 'Finish', effort: 'xhigh' })
    if (!shapes) return { shapes }
    const joined = await agent(`You are a senior gameplay programmer and a hostile tester. ${SOLID} Two hands have mended what testers and GitHub's run had found. The RULES are on work/e1 in /home/user/ss_e1, all committed (the one who wrote them was cut off before the report: ${S}/notes/col_mend.md says everything, git log 1f8ba443b..work/e1 too). The SHAPES are on work/col in /home/user/ss_col; their maker says:\n\n${shapes}\n\nIn /home/user/ss_e1 merge work/col into work/e1, settling clashes by understanding both. Then do not trust either: run the testers' and the rules' scripts again over the joined tree (${S}/col/, truth_code/, fair_play/, mend/, shapes/) for what is said to be mended (skin without a shape, the same fight at 30/60/144, corners and rolls out, co-op, the shudder, being swept along, stoops, marked ground) and for what the one may have undone of the other; mend what is not right. Then the fights: node tools/bands.mjs for every horror against the bands tests/bands*.test.ts hold; those out of band are brought back by their numbers in src/data, as commit 1f8ba443b did (and the table in docs/BOSS_SOLID.md; with --try give what you change). Then tests/boss*, solid*, bands*, blowHints, foesStrike, stoneGaze, colossusStance, hurt*, mount*, coop*, fightRates in the background in halves, npx tsc --noEmit, npm run check:shell.
${HOUSE}
Notes: ${S}/notes/col_join.md. Last message: what clashed, what did not hold and became of it, final numbers before and after for every boss as a table, bands that were changed, tests, cost of a frame, what still falls short, and the final texts for docs/DECISIONS.md and CHANGELOG.md over all of the solid parts (the second in a player's words).`,
      { label: 'solid: join and try again', phase: 'Join', effort: 'xhigh' })
    return { shapes, joined }
  },
])
return { motion, solid }
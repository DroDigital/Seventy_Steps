export const meta = {
  name: 'bosses-8-blind-judges',
  description: 'Blind judges compare old and new motion of the bosses from film sheets, without knowing which is which',
  phases: [{ title: 'Judge', detail: 'eight bodies to a judge' }],
}
const J = '/tmp/claude-0/s/943920240105/scratchpad/judge'
const N = '/tmp/claude-0/s/943920240105/scratchpad/notes'
const SCHEMA = { type: 'object', required: ['bodies', 'common'], properties: {
  bodies: { type: 'array', items: { type: 'object', required: ['body', 'pairs', 'wounds', 'marks', 'faults', 'good'], properties: {
    body: { type: 'string' },
    pairs: { type: 'array', items: { type: 'object', required: ['sheet', 'row', 'better', 'sure', 'why'], properties: {
      sheet: { type: 'string', enum: ['life', 'acts'] }, row: { type: 'integer' }, better: { type: 'string', enum: ['a', 'b', 'same'] }, sure: { type: 'integer' }, why: { type: 'string' } } } },
    wounds: { type: 'array', items: { type: 'object', required: ['row', 'part', 'natural'], properties: { row: { type: 'integer' }, part: { type: 'string' }, natural: { type: 'integer' } } } },
    alike: { type: 'string' },
    marks: { type: 'object', required: ['life', 'weight', 'acts', 'wounds', 'blows'], properties: { life: { type: 'number' }, weight: { type: 'number' }, acts: { type: 'number' }, wounds: { type: 'number' }, blows: { type: 'number' } } },
    faults: { type: 'array', items: { type: 'object', required: ['sheet', 'row', 'frames', 'what', 'instead', 'bad'], properties: { sheet: { type: 'string' }, row: { type: 'string' }, frames: { type: 'string' }, what: { type: 'string' }, instead: { type: 'string' }, bad: { type: 'integer' } } } },
    good: { type: 'string' },
  } } },
  common: { type: 'string' },
} }
const groups = args.groups
const out = await parallel(groups.map((g, i) => () => agent(
  `Read the brief ${J}/../brief/JUDGE.md whole and follow it. Your bodies: ${g.join(', ')}. Their sheets are at ${J}/sheets/<body>/. Read each picture once, at full size; zoom only where a fault must be made sure of (one or two zooms a body at most). Your usage is shared and limited: judge a body as soon as you have seen its sheets, write its answer at once to ${N}/judge_${args.round}${i + 1}.md (one section a body: a usage limit may cut you off), and go on; if that file is there already, another was cut off before you: go on from it.\nAnswer with the structured output: for every pair of life and acts its row number, which way is better and how sure (1 to 5), in a few words why; for every row of wounds your guess of the struck part and how natural; the marks; the faults that a player would see, worst first ('bad' 1 to 5: 5 spoils the fight's look, 3 seen by who looks, 1 a trifle), at most six a body, none invented; what is good in a sentence. 'common': what you saw in several bodies alike.${args.note ?? ''}`,
  { label: `judge: ${g[0]} to ${g[g.length - 1]}`, phase: 'Judge', effort: 'high', schema: SCHEMA })))
return out
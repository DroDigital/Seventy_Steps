/**
 * What the hints read under UNMADE tell the reader to do (2026-12-29), found in their English by a list of plain phrases, and whether it held
 * when somebody did it (tests/hintLab.ts). A new hint keeps to these phrases, or a line is added to `ANSWERS` with somebody who does as it
 * says: tests/blowHints.test.ts asks for it. Pure: it reads words and compares numbers.
 */

import type { DoerId, Took } from './hintLab';

/** One thing a hint may tell the reader to do: the words it is told in, and who does so. Any one of them coming away well bears it out: a person finds the side and the moment. */
export interface Answer {
  name: string;
  words: RegExp;
  does: readonly DoerId[];
  share?: number; // of what one who stands loses: what it may still cost (else `CLEAR`)
}

const CLEAR = 0.12; // of what one who stands loses: what may be left to one who got out of a blow
const HELD = 0.45; // ... to one who guarded it
const BOTH = 0.3; // ... to one who guarded a chain and rolled its last
const LEFT = 0.35; // ... to one who got off ground that burns: it has them once as it opens
const MIND = 0.5; // of what the mind of one who stands loses, whatever they did
const SHAKEN = 0.25; // points of sanity a blow on the mind takes, below which there is nothing to measure

const ASIDE: readonly DoerId[] = ['rollL', 'rollR', 'rollLlate', 'rollLearly', 'onceL'];
const AWAY: readonly DoerId[] = ['rollB', 'rollBlate', 'rollBearly', 'onceB'];
const THROUGH: readonly DoerId[] = ['rollF', 'rollFlate', 'rollFearly', 'onceF'];
const STEPS: readonly DoerId[] = ['stepL', 'stepR', 'walkL', 'walkR', 'late', 'later']; // (at a walk: to run is another thing to say)
const GAPS: readonly DoerId[] = ['stand', 'gapA', 'gapB', 'gapC', 'gapD', 'gapE', 'gapF', 'stepL', 'stepR'];
const LEAVES: readonly DoerId[] = ['leave', 'leaveRun'];

/** The phrases, the more particular first: words once read are taken out before the next are looked for. */
export const ANSWERS: readonly Answer[] = [
  { name: 'guard, then roll the last', words: /\b(?:guard|block)\b[^.;:]*?(?:[;,:]| and| then)+ (?:then )?(?:brace or )?roll\b[^.;]*/i, does: ['guardRollL', 'guardRollB', 'guardRollF'], share: BOTH },
  { name: 'roll, then guard', words: /\broll\b[^.;]*?(?:[;,:]| and| then)+ (?:then )?guard\b[^.;]*/i, does: ['rollGuardL', 'rollGuardB', 'rollGuardF'], share: BOTH },
  { name: 'run, then roll', words: /\b(?:run|fight)\b[^.;]*?(?:[;,]| and| then)+ (?:then )?(?:be ready to )?roll\b[^.;]*/i, does: ['runRollB', 'walkRollB', 'runRollL'] },
  { name: 'keep moving, and roll', words: /\bkeep moving\b[^.;]*?(?:[;,]| and| then)+ (?:then )?roll\b[^.;]*/i, does: ['walkRollL', 'walkRollB', 'runRollL', 'runRollB'] },
  { name: 'step back', words: /\b(?:step|hop) (?:well |a pace |straight |right )*back\b|\bback off\b|\bout of (?:his|her|its|their) reach\b|\bbe (?:clear of|beyond)\b|\bkeep a pace (?:further )?off\b|\bstand (?:off|back|a pace (?:further )?off)\b|\bbe gone\b/i, does: ['hop', 'hopEarly', 'stepB', 'walkB'] },
  { name: 'step off the line', words: /\b(?:step|move|get|keep|be)\b[^.;]*?\b(?:off|out of|across|from)\b[^.;,]*?\bline\b|\bleave the (?:straight )?line\b|\bstep wide\b/i, does: STEPS },
  { name: 'walk out of it', words: /\bwalk\b[^.;,]*? (?:out|away|back)\b/i, does: ['walkB', 'leave'], share: LEFT },
  { name: 'draw back', words: /\b(?:draw|back|fall|move|go|start|get)\b[^.;,]*? (?:back|away|away from it)\b|\b(?:draw|back) off\b|\bkeep (?:far|your distance|ahead)\b|\bstay ahead\b|\bbreak range\b|\bget (?:far )?away\b/i, does: ['walkB', 'runB'], share: LEFT },
  { name: 'run', words: /\brun (?:out|from|clear|away|back|hard|for|aside|wide)\b/i, does: ['runB', 'runL', 'runR', 'lateRun'] },
  { name: 'roll off the mark', words: /\broll (?:straight |right |at once |clear )*(?:out|off|clear)\b(?: of)?(?: the mark| the circle| the ring| the pool| it| them)?/i, does: ['leaveRoll', ...AWAY, ...ASIDE], share: LEFT },
  { name: 'roll aside', words: /\broll (?:\w+ )?(?:aside|sideways|across|to (?:the|its|his|her|either|one) (?:side|left|right|empty hand)|past|wide)\b/i, does: ASIDE },
  { name: 'roll back', words: /\broll (?:\w+ )?back\b/i, does: AWAY },
  { name: 'roll away', words: /\broll (?:\w+ )?(?:away|from)\b/i, does: [...AWAY, ...ASIDE] },
  { name: 'roll through', words: /\broll (?:\w+ )?(?:through|in|into|toward|under|inside)\b/i, does: THROUGH },
  { name: 'roll', words: /\broll(?:ing)?\b|\bdodge\b/i, does: [...ASIDE, ...AWAY, ...THROUGH] },
  { name: 'guard', words: /\b(?:guard|block)\b/i, does: ['guard'], share: HELD },
  { name: 'stone', words: /\b(?:stone|wall) between\b|\bbehind (?:stone|anything|a pillar|a wall|a monolith|the stones?)\b|\bbreak (?:his|her|its|their|the|line of)?\s?(?:sight|line)\b|\bout of (?:his|her|its|their) sight\b/i, does: ['stone'] },
  { name: 'stand between them', words: /\bgaps?\b|\bbetween (?:them|the)\b|\bdark (?:quarter|ground)\b|\bkeep to the dark\b|\bstand in one\b/i, does: [...GAPS, ...LEAVES] },
  { name: 'leave the mark', words: /\b(?:leave|step off|step out|keep off|keep out|get out|into the open)\b/i, does: LEAVES, share: LEFT },
  { name: 'keep moving', words: /\bkeep (?:moving|walking|on)\b/i, does: ['walkL', 'walkR', 'walkB', 'runL', 'runR', 'circle'] },
  { name: 'step aside', words: /\b(?:step|go|move|slip|sidestep|turn aside|weave|get off)\b/i, does: STEPS },
  { name: 'close in', words: /\b(?:close in|come in|get in|stand in toward)\b/i, does: ['walkF', 'runF', ...THROUGH] },
  { name: 'get behind', words: /\b(?:behind (?:it|him|her|them)|(?:its|his|her) back)\b/i, does: ['circle', ...THROUGH] },
  { name: 'steady the mind', words: /\bsteady yourself\b|\blaudanum\b/i, does: ['dose'] },
  { name: 'break it off with a shot', words: /\ba shot\b|\bshoot (?:it|him|her|them)\b/i, does: ['shoot'] },
  { name: 'break it off', words: /\bstrike\b|\bcut (?:it|him|her|them) short\b|\binterrupt\b|\bstop it\b/i, does: ['strike', 'strikeRun', 'shoot'] },
];

/** What a hint warns against, and what is done once the blow is over: neither is an answer to it. */
const NOT_ANSWERS: readonly RegExp[] = [
  /\b(?:no|a|the) guard\b[^.;:,]*?\b(?:holds?|stops?|stands?|helps?|is no use|is nothing|will not|does not|cannot|against)\b[^.;:,]*/gi,
  /\bnothing\b[^.;:,]*/gi,
  /\b(?:do not|never|not|nor)\b[^.;:,]*/gi,
  /(?:, and| and|[;,] then|,? and then) (?:strike|go in|come back in|come in|close)\b[^.;]*/gi,
  /, and steady yourself after\b/gi,
  /\blet (?:it|him|her|them)\b[^.;:,]*/gi,
  /, and (?:keep|stay) (?:off|out of|clear of)\b[^.;]*/gi, // (what it leaves on the ground, once it has fallen)
  /(?<!or strike )\b(?:as|when|once|until|before|after|while|where|what|whatever)\b[^.;:,]*/gi, // (the moment for it, or the place, in the creature's own doings)
];

const FAR = /\bfrom afar\b|\bat a distance\b|\bfar off\b/i;
const NEAR = /\b(?:close|near) to (?:it|him|her|them)\b|\bnear (?:it|him|her|them)\b|\bup close\b|\bat close quarters\b/i;

/** An answer as a hint gives it: everywhere, or only far from the creature, or near it. */
export interface Said {
  answer: Answer;
  where?: 'near' | 'far';
}

const blank = (s: string): string => ' '.repeat(s.length); // (what is taken out keeps its place, so that a phrase's sentence can be found)

/** What the reader of a hint is told to do: its first sentence says what the blow is, and is read for an answer only where the others give none. */
export function read(hint: string): Said[] {
  const first = /^.*?[.!?]["']?\s+(?=["']?[A-Z])/.exec(hint)?.[0].length ?? 0;
  const said = first ? readFrom(blank(hint.slice(0, first)) + hint.slice(first), hint) : [];
  return said.length ? said : readFrom(hint, hint);
}

function readFrom(words: string, hint: string): Said[] {
  let left = NOT_ANSWERS.reduce((s, r) => s.replace(r, blank), words);
  const out: Said[] = [];
  for (const answer of ANSWERS) {
    const at = left.search(answer.words);
    if (at < 0) continue;
    const from = Math.max(...['.', ';', ':'].map((x) => hint.lastIndexOf(x, at))) + 1;
    const clause = hint.slice(from).split(/[.;:]/)[0];
    out.push({ answer, ...(FAR.test(clause) ? { where: 'far' as const } : NEAR.test(clause) ? { where: 'near' as const } : {}) });
    left = left.replace(new RegExp(answer.words.source, 'gi'), blank);
  }
  return out;
}

/** Whether a blow harms one who only stands: else there is nothing to hold a hint to. */
export const harms = (stood: Took): boolean => stood.hp > 0 || stood.mind > SHAKEN;

/** Whether one who did as they were told came away well, beside one who stood. */
export function spared(took: Took, stood: Took, answer: Pick<Answer, 'share'>): boolean {
  return stood.hp > 0 ? took.hp <= (answer.share ?? CLEAR) * stood.hp : took.mind <= MIND * stood.mind;
}

export interface Verdict {
  idle: boolean; // it harms nobody who stands, at any distance it is struck from
  told: { name: string; held: (boolean | undefined)[] }[]; // each answer at each distance: undefined where it was not said of it, or could not be tried
  faults: string[];
}

/**
 * Holds a hint to what `struck` measures at each of `gaps` (near, middling, far). It is at fault where one of its answers fails at half the
 * distances it is given for or more, or where at some distance none of them serves.
 */
export function judge(hint: string, gaps: readonly number[], struck: (gap: number, who: DoerId) => Took | undefined): Verdict {
  const stood = gaps.map((gap) => struck(gap, 'stand')!);
  const wounds = stood.some((s) => s.hp > 0);
  const matters = stood.map((s) => (wounds ? s.hp > 0 : harms(s))); // (where a blow that wounds falls short, what is left is the mind's own unease)
  if (!matters.some(Boolean)) return { idle: true, told: [], faults: [] };
  const last = matters.lastIndexOf(true);
  const first = matters.indexOf(true);
  const told = read(hint).map(({ answer, where }) => ({
    name: `${answer.name}${where ? ` (${where})` : ''}`,
    held: gaps.map((gap, k) => {
      if (!matters[k] || (where === 'near' && k !== first) || (where === 'far' && k !== last)) return undefined;
      let tried = false;
      for (const who of answer.does) {
        const took = struck(gap, who);
        if (took && spared(took, stood[k], answer)) return true;
        tried ||= !!took;
      }
      return tried ? false : undefined;
    }),
  }));
  const faults: string[] = [];
  for (const { name, held } of told) {
    const known = held.filter((x) => x !== undefined);
    if (known.length && known.filter((x) => !x).length * 2 >= known.length) faults.push(`"${name}" fails at ${gaps.filter((_, k) => held[k] === false).join(', ')} m`);
  }
  if (!told.length) faults.push('nothing in it could be read (tests/hintWords.ts)');
  else if (!faults.length) gaps.forEach((gap, k) => matters[k] && !told.some((a) => a.held[k] !== false) && faults.push(`nothing it says serves at ${gap} m`));
  return { idle: false, told, faults };
}

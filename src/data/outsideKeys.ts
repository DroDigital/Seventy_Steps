/**
 * What is kept of what was seen, asked, answered and done (2026-12-28; docs/OUTSIDENESS.md 11): every key of it in the overworld's `told`,
 * which is saved with the game, is made here and nowhere else, so that a condition (data/asks/types.ts) and the system that writes it can
 * never spell it two ways. (`said:` belongs to the hints, `thanks:` to the people's thanks.) Data only.
 */

import type { LostHow } from './careFolk/types';

/** The thing in the night sky has been seen. */
export const CLAIM = 'claim';
/** ...and it was looked away from. */
export const LOOKED_AWAY = 'claim.away';
/** ...and here he stood: the grass lies outward from it in a ring (render/claimRing.ts). To a tenth of a metre. */
export const RING_KEY = 'claim.at:';
export const ringKey = (x: number, z: number): string => `${RING_KEY}${x.toFixed(1)},${z.toFixed(1)}`;
/** Somebody has been told the truth of that night: from then on a sign mends the mind whole again (docs/OUTSIDENESS.md 7.2, 8). Nobody else asks. */
export const CONFIDED = 'claim.told';

/** The first rest after that night is behind him: he has tried to wake, and has written of it (data/claimPage.ts; docs/OUTSIDENESS.md 4.6). */
export const CLAIM_PAGE = 'claim.page';
/** Two lines of what is sung there were heard, and understood: the couplets by their number, 1 to 5 (data/claimSong.ts `RHYME`); and in which land, for whoever reads afterwards where that was. */
export const sungKey = (n: number | ''): string => `sung:${n}`;
export const sungAtKey = (n: number, realm = ''): string => `sung.at:${n}.${realm}`;
/** ...and only the first line of it, because somebody made a noise through the second (systems/claimSung.ts; docs/OUTSIDENESS.md 8.5): by what it was. */
export const drownedKey = (n: number, by = ''): string => `drowned:${n}.${by}`;
/** The first line of it alone, at a step nearer to the tall man: by a hundred, by twelve, by three, by one. */
export const stepSungKey = (n: number): string => `sung.step:${n}`;

/** The tall man has spoken with the investigator, once at the least (systems/tallMan.ts). */
export const HE_SPOKE = 'he.spoke';
/** One of the nine turnings of the silver key is known, by whose piece of it it is (data/turnings.ts; docs/OUTSIDENESS.md 9.3). */
export const turningKey = (from: string): string => `turning:${from}`;
/** The road to an ending that is followed from the journal, or was named to Randolph Carter; the one the main line has taken by itself, and keeps to; and whom or what on it was picked on the page (systems/roads.ts). At most one of each. */
export const roadKey = (id: string): string => `road:${id}`;
export const ledKey = (id: string): string => `led:${id}`;
export const pickedKey = (what: string): string => `picked:${what}`;
/** It has been said that there is more than one way out; that a road has all it wants; and how many voices have been told of, up to the seven that are asked for. */
export const ROADS_TOLD = 'roads.told';
export const wholeKey = (id: string): string => `whole:${id}`;
export const voiceKey = (n: number | ''): string => `voice:${n}`;
/** The key at the Court was tried, and did not turn. */
export const KEY_TRIED = 'key.tried';
/** The Guide has yielded, for good (docs/OUTSIDENESS.md 9.3). */
export const GUIDE_YIELDED = 'guide.yielded';
/** The night before the Court has been kept as a save of its own (docs/OUTSIDENESS.md 9.5). */
export const NIGHT_KEPT = 'court.night';

/** An inquiry has been put to somebody. */
export const askedKey = (who: string, inquiry: string): string => `asked:${who}.${inquiry}`;
/** Of a row that says its lines one at a time (`inTurn`: data/asks/types.ts): this one of them has been said. */
export const lineKey = (who: string, row: string, n: number): string => `line:${who}.${row}.${n}`;
/** A question of theirs was answered, so. */
export const replyKey = (who: string, question: string, reply: string): string => `reply:${who}.${question}.${reply}`;
/** A deed of the Tall Man's path is done, or was turned afterwards (data/deeds.ts). */
export const deedKey = (id: string): string => `deed:${id}`;
export const turnedKey = (id: string): string => `turned:${id}`;
/** Somebody was stood by. */
export const stoodKey = (who: string): string => `stood:${who}`;
/** ...and it has been said, once, that there is a page of them (systems/stoodPage.ts). */
export const STOOD_TOLD = 'stood.page';
/** A step of the road that is counted in those was taken on at a rest (data/standing.ts; systems/standing.ts). */
export const standingKey = (n: number): string => `standing:${n}`;
/** One of the three steps is taken; or was, and was undone. */
export const stepTaken = (n: number): string => `step:${n}`;
export const stepStruck = (n: number): string => `struck:${n}`;
/** ...and how: with his own hand (the leaf burnt, the name said), or it let go by itself, because the page no longer held it. */
export const byHandKey = (n: number): string => `undid:${n}`;
export const slippedKey = (n: number): string => `slipped:${n}`;
/** The tall man's fair copy of the page is what counts: nothing that was put right or done well before this stands in it. Its place among the rest is when that was said, or said again. */
export const HIS_COPY = 'copy:his';
/** A line has gone pale before, so nothing is said of it any more. */
export const PALED = 'book.paled';
/** He has walked north until it let go, and has not rested since. */
export const NORTH = 'north.walked';
/** He has said his own name at a sign, and no horror has fallen since: it still hurts. */
export const NAME_HURTS = 'name.hurts';
/** The tall man's courtesy in a land was taken, or turned down. */
export const courtesyKey = (realm: string): string => `courtesy:${realm}`;
export const declinedKey = (realm: string): string => `declined:${realm}`;
/** A white stone has had what is laid on it. */
export const bargainKey = (id: string): string => `bargain:${id}`;
/** A line of the voice was heard; a thing that was a little wrong was shown, or seen through. */
export const whisperKey = (id: string): string => `whisper:${id}`;
export const wrongKey = (id: string): string => `wrong:${id}`;
export const seenThroughKey = (id: string): string => `through:${id}`;
/** A thing was set down at one of the places it could be set down at (a quest's goal `lay`). */
export const laidKey = (thing: string, spot: string): string => `laid:${thing}.${spot}`;
/** A spot a quest sends one to was stood at (its goal `visit`). */
export const visitKey = (quest: string, spot: string): string => `visit:${quest}.${spot}`;
/** A thing somebody says once, before another takes its place (data/npcs.ts `Topic.keeps`). */
export const heardKey = (who: string, what: string): string => `heard:${who}.${what}`;
/** Rounds of silver were blessed for the investigator, by somebody who would like to hear what they did (data/placePeople/iwanicki.ts); and one of silver has been fired since (systems/revolver.ts). */
export const BLESSED = 'silver.blessed';
export const BLESSED_FIRED = 'silver.fired';
/** Something of theirs, with a use, given to whoever stood by them (data/asks/types.ts `Remark.token`; docs/OUTSIDENESS.md 8). */
export const tokenKey = (who: string): string => `token:${who}`;
/** A page somebody handed over (data/asks/types.ts `HandedPage`): it lies in the journal from then on (data/asks/pages.ts). */
export const handedKey = (who: string, title: string): string => `page:${who}.${title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`;
/** Somebody has put a place of interest on the map (data/asks/types.ts `Inquiry.marks`): its mark stands there, whether its ground has been walked or not. */
export const markedKey = (poi: string): string => `marked:${poi}`;
/** A place's own guard comes back no more: somebody there has been helped (data/placePeople/types.ts `quietAfter`). */
export const quietKey = (poi: string): string => `quiet:${poi}`;
/**
 * Somebody in the investigator's care (data/careFolk/; docs/IN_YOUR_CARE.md): that it has begun (`asked`) and which halts were reached; that they
 * were brought through; that they were lost, and what one did in their last minute; that they were given up; that what was left of them was brought
 * back, and in which words; and that what had come for somebody given up lets one pass in its land until the next rest.
 */
export const careKey = (id: string, what: string): string => `care:${id}.${what}`;
export const keptKey = (id: string): string => `kept:${id}`;
export const lostKey = (id: string, how?: LostHow): string => (how ? `lost:${id}.${how}` : `lost:${id}`);
export const gaveKey = (id: string): string => `gave:${id}`;
export const broughtKey = (id: string, how: 'true' | 'kind'): string => `brought:${id}.${how}`;
export const truceKey = (realm: string): string => `truce:${realm}`;

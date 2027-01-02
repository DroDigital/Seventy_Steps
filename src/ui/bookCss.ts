/**
 * How the page he does not remember writing looks (ui/bookPage.ts): the leaf of his notebook (waysCss.ts), a line to a deed. What was put right has
 * a stroke of the pen through it, drawn by hand and never twice alike over two rows; what has gone pale is the same hand in ink that has turned
 * brown and thin, from the end of the line back; what he signed is larger, with a flourish under it, and brown-red, for "He must sign in his own blood
 * the book of Azathoth" ("The Dreams in the Witch House"). A step that let go is struck out with a ruler, twice, and not by him. The foot stands
 * apart, under a rule drawn by hand.
 */

const svg = (w: number, h: number, colour: string, d: string): string => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='none'%3E%3Cpath fill='%23${colour}' d='${d}'/%3E%3C/svg%3E")`;
/** One pull of the pen: it sets down heavily, wavers, and lifts. */
const STROKE = svg(200, 12, '2b2030', 'M0 7.4C9 5.2 22 6.6 41 6 66 5.1 92 7.5 118 6.4 146 5.2 171 6.9 200 3.4L199 4.5C172 8.5 147 6.9 119 8.1 92 9.3 66 7.2 41 8.2 23 8.9 9 7.9 1 9.6Z');
/** A ruler, and two thin lines. */
const RULED = svg(200, 12, '4a1f1a', 'M0 3.4 200 3V3.9L0 4.3ZM0 7.9 200 7.5V8.3L0 8.7Z');
/** What a clerk's hand does under a name. */
const FLOURISH = svg(240, 20, '5a241c', 'M2 9C40 3 120 1 214 6.4 231 7.6 233 11.4 214 12.2 170 14 110 12.6 74 17.4 112 11.6 168 12.4 212 10.9 226 10.2 225 8.6 212 7.7 122 2.6 44 4.6 2 9Z');
const BLOOD = '#55211a';

export const bookCss = (): string => `
@keyframes ink-goes{from{color:var(--was)}}
@keyframes ink-says{from{opacity:0}}
@keyframes ink-strikes{from{background-size:0 .62em}}
[data-menu] .book .entry{padding-left:1.1em;text-indent:-1.1em}
[data-menu] :is(.entry,.paling) .goes{animation:ink-goes 1.5s ease-in-out backwards}
[data-menu] .book .fresh .since{animation:ink-says .9s ease-out calc(var(--late) + 1.4s) backwards}
[data-menu] .book .entry s{text-decoration:none;color:#372b29;padding:0 .18em;margin:0 -.18em;background:${STROKE} no-repeat 0 46%/100% .62em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
[data-menu] .book .fresh s{animation:ink-strikes .55s cubic-bezier(.5,.1,.4,1) var(--late) backwards}
[data-menu] .book .step{font-size:1.16em;line-height:calc(var(--rule)/1.16);color:${BLOOD};-webkit-text-stroke:.016em ${BLOOD}}
[data-menu] .book .step.stands>span{background:${FLOURISH} no-repeat 0 82%/100% .34em}
[data-menu] .book .step s{color:#6d3a30;-webkit-text-stroke:0}
[data-menu] .book .step.slipped s{padding:0 .5em;margin:0 0 0 -.5em;background-image:${RULED}}
[data-menu] .book .step small{font-size:.74em;-webkit-text-stroke:0}
[data-menu] .book .whose{margin-bottom:var(--rule)}
[data-menu] .book .pagefoot{margin-top:var(--rule);padding-top:.18em;border-top:.06em solid #2a2148a6;text-indent:0}
[data-menu] .book .pagefoot small{display:block}
[data-menu] .book .until{display:block;text-align:right;padding-right:.6em}
[data-menu] .book.small small{font-size:.9em}
@media (prefers-reduced-motion:reduce){[data-menu] :is(.book .entry,.paling) *{animation:none!important}}
@container menu (max-height:440px){[data-menu] .book{padding-bottom:.6em}[data-menu] .book .pagefoot{margin-top:.3em}[data-menu] .call .room{display:none}}`;

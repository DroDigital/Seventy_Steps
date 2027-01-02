/**
 * How the light under a chosen thing looks (2026-12-28, asked for: selectors with "subtle animations and seamless integration, replacing the
 * current pronounced styling"; before it a bar with a cut edge, two hairlines and a glowing lozenge). Two things, and no edge anywhere:
 * a pool of violet that breathes, brightest where the words begin, and under the words one thread of light that is never quite still, as
 * something thin and alive hangs in deep water. Only strings, so that the screen shown when all else has failed (ui/crashScreen.ts) can say
 * the same. Where the light lies, and how it swims from one thing to the next: ui/menuLight.ts.
 */

/** The pool's violet, and the thread's. */
export const GLOW = '#8f6fe4';
export const THREAD = '#cdbcff';
/** The words the light lies under. */
export const LIT_WORDS = `0 0 18px #a58be880,0 1px 2px #000`;

/** How long one wave of the thread is, and of the paler one that runs against it (px); how high both stand, and how high under a list's smaller lines. */
const [WAVE, COUNTER] = [190, 266];
export const [THREAD_HIGH, THREAD_LOW] = [9, 7];

/** A length of the thread, to be laid end to end. */
const wave = (hex: string): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${WAVE}' height='${THREAD_HIGH}' viewBox='0 0 ${WAVE} ${THREAD_HIGH}' preserveAspectRatio='none'><path d='M0 4.5C32 1.1 63 1.1 95 4.5S158 7.9 190 4.5' fill='none' stroke='${hex}' stroke-width='1.15'/></svg>`)}")`;

/** Its light, dying away from the middle to nothing before any edge. */
export const falloff = (hex = GLOW): string => `${hex}42,${hex}2b 34%,${hex}12 66%,transparent`;
/** The same light standing still, for what lights itself: about the middle of the thing. */
export const pool = (at = '50% 50%', hex = GLOW): string => `radial-gradient(closest-side at ${at},${falloff(hex)})`;

/** How a thread goes out toward its ends: about its middle, or from its beginning (words that stand at the left). */
const [ABOUT, FROM] = ['transparent,#000 36%,#000 64%,transparent', 'transparent,#000 9%,#000 44%,transparent'];
const fading = (stops: string): string => `-webkit-mask:linear-gradient(90deg,${stops});mask:linear-gradient(90deg,${stops})`;

/** The thread in a box of its own (`sel`), as long as that is: two waves that run against each other, so that no two moments of it are alike. */
export const threadIn = (sel: string, stops = ABOUT, hex = THREAD): string => `
${sel}{height:${THREAD_HIGH}px;overflow:hidden;pointer-events:none;text-decoration:none;${fading(stops)}}
${sel}::before,${sel}::after{content:'';position:absolute;top:0;bottom:0;left:0;width:calc(100% + ${COUNTER}px);background:${wave(hex)} 0 0/${WAVE}px 100% repeat-x;animation:light-run 13s linear infinite}
${sel}::after{opacity:.45;background-size:${COUNTER}px 100%;animation:light-against 19s linear infinite reverse}`;

/** The thread standing still, for a mark that has no light of its own to live by (the realm shown on the map). */
export const stillThread = (hex = THREAD): string => `height:${THREAD_HIGH}px;background:${wave(hex)} 50% 0/${WAVE}px 100% repeat-x;${fading('transparent,#000 22%,#000 78%,transparent')}`;

/** The same running, by itself: for the screen that has none of the menus' style sheet (`moves`: the name its keyframes are to have, said once). */
export const runningThread = (moves: string): string => `${stillThread()};animation:${moves} 13s linear infinite`;
export const threadMoves = (moves: string): string => `@keyframes ${moves}{to{background-position:calc(50% - ${WAVE}px) 0}}`;

export const LIGHT_MOVES = `
@keyframes light-run{to{transform:translateX(-${WAVE}px)}}
@keyframes light-against{to{transform:translateX(-${COUNTER}px)}}
@keyframes light-breath{from{opacity:.72;scale:.96 1}to{opacity:1;scale:1 1}}`;

/** The one light of a panel (ui/menuLight.ts puts its parts where they lie). The pool reaches past the line it lies in as ink, not as a box: a box there would give a list more to scroll. */
export const LIGHT = `
[data-menu] .glide{position:absolute;left:0;top:0;width:0;height:0;z-index:0;pointer-events:none;opacity:0;transition:opacity .28s ease,filter .5s ease}
[data-menu] .glide.on{opacity:1}
[data-menu] .glide.ash{filter:hue-rotate(104deg) saturate(1.15)}
[data-menu] .glide.dim{opacity:.62}
[data-menu] .glide b{position:absolute;display:block;width:0;animation:light-breath 6.5s ease-in-out infinite alternate}
[data-menu] .glide b::before,[data-menu] .glide b::after{content:'';position:absolute;top:0;bottom:0}
[data-menu] .glide b::before{right:0;width:var(--l,0);border-image:radial-gradient(100% 50% at 100% 50%,${falloff()}) 0 fill/0/var(--out,14px) 0}
[data-menu] .glide b::after{left:0;width:var(--r,0);border-image:radial-gradient(100% 50% at 0 50%,${falloff()}) 0 fill/0/var(--out,14px) 0}
[data-menu] .glide u{position:absolute;display:block;translate:0 -50%}
${threadIn('[data-menu] .glide u')}
[data-menu] .glide.from u{height:${THREAD_LOW}px;${fading(FROM)}}
[data-menu] .glide.dim u{visibility:hidden}
[data-menu] .title-lines .glide b{animation:none;opacity:calc(.62 + .38*var(--beat,0))}`; // (on the title it beats with what hangs behind it: ui/titleScreen.ts)

/** What of it is stilled under reduced motion: the light stands where it is put, and its thread hangs still. */
export const LIGHT_STILL = ['.glide b', '.glide u::before', '.glide u::after', '.tabs .under::before', '.tabs .under::after'];

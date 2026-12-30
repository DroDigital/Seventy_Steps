/**
 * How the page he does not remember writing looks (ui/bookPage.ts): the leaf of his notebook (waysCss.ts), a line to a deed. What was put right has
 * a stroke of the pen through it, a little uneven; what has gone pale is the same hand in ink that has turned brown and thin; what he signed is
 * larger; and the foot stands apart, under a rule drawn by hand.
 */

export const bookCss = (): string => `
[data-menu] .book .entry{padding-left:1.1em;text-indent:-1.1em}
[data-menu] .book .entry.pale{color:var(--ink)}
[data-menu] .book .entry.pale small{color:var(--ink)}
[data-menu] .book .entry s{text-decoration-line:line-through;text-decoration-thickness:.085em;text-decoration-color:#2b2030d9;text-decoration-skip-ink:none;color:#372b29}
[data-menu] .book .step{font-size:1.16em;line-height:calc(var(--rule)/1.16);-webkit-text-stroke:.012em #261f2c}
[data-menu] .book .step small{font-size:.74em;-webkit-text-stroke:0}
[data-menu] .book .whose{margin-bottom:var(--rule)}
[data-menu] .book .pagefoot{margin-top:var(--rule);padding-top:.18em;border-top:.06em solid #2a2148a6;text-indent:0}
[data-menu] .book .pagefoot small{display:block}
[data-menu] .book.small small{font-size:.9em}
@container menu (max-height:440px){[data-menu] .book{padding-bottom:.6em}[data-menu] .book .pagefoot{margin-top:.3em}[data-menu] .call .room{display:none}}`;

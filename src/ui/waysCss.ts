/**
 * How the page *Ways Out* looks (ui/waysOut.ts): a leaf out of the investigator's own notebook, of the same dim paper as a sheet somebody holds up
 * (menuCss.ts), ruled in faint blue with a margin down its left, and written on in his hand. What can be followed is underlined with the pen; what
 * is followed has a ring drawn about it. A road that wants nothing any more is one line in darker ink.
 */

/** The paper: machine-made and smooth, a little clouded. Its edges meet, so that no seam shows down a long leaf. */
const PAPER = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='p' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.0234 .0313' numOctaves='5' seed='11' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .27 0 0 0 0 .18 0 0 0 0 .09 0 0 0 .62 -.24'/%3E%3C/filter%3E%3Crect width='256' height='256' filter='url(%23p)'/%3E%3C/svg%3E")`;

/** A line of writing is `--rule` high, and stands on its rule. */
export const waysCss = (): string => `
[data-menu] .ways{--rule:1.42em;--margin:1.95em;position:relative;box-sizing:border-box;margin:2px 4px 14px;padding:.62em 1.5em 1.5em calc(var(--margin) + .75em);line-height:var(--rule);color:#261f2c;text-wrap:pretty;background:${PAPER},linear-gradient(90deg,#0000 calc(var(--margin) - .5px),#a2362e94 calc(var(--margin) - .5px) calc(var(--margin) + .7px),#0000 calc(var(--margin) + .7px)),repeating-linear-gradient(#0000 0 calc(var(--rule) - 1px),#4a628a52 calc(var(--rule) - 1px) var(--rule)) 0 .17em,radial-gradient(ellipse at 40% 22%,#c8bb99,#b2a482 58%,#93866a);box-shadow:inset 0 0 30px #5a462b66,0 10px 24px #0009;clip-path:polygon(0 1px,9% 0,21% 1.5px,38% .5px,52% 1.5px,69% 0,84% 1px,calc(100% - 1px) .5px,100% 22%,calc(100% - 1.5px) 47%,calc(100% - .5px) 71%,calc(100% - 2px) calc(100% - 1px),87% 100%,71% calc(100% - 1.5px),55% 100%,36% calc(100% - 1px),18% 100%,1.5px calc(100% - 1.5px),0 78%,1.5px 51%,.5px 24%)}
[data-menu] .ways.small{--margin:1.1em;padding-right:.9em}
[data-menu] .ways h2{margin:var(--rule) 0 0;font:inherit;font-size:1.16em;line-height:calc(var(--rule)/1.16);color:#241c28;text-shadow:none}
[data-menu] .ways h2:first-child{margin-top:0}
[data-menu] .ways p{margin:0}
[data-menu] .ways .names,[data-menu] .ways .turn{padding-left:1.1em}
[data-menu] .ways .whole{color:#150f18;-webkit-text-stroke:.028em #150f18}
[data-menu] .ways small{font-size:.86em;color:#3a2e27}
[data-menu] .ways .turn small{display:inline-block}
[data-menu] .ways button.pen{position:relative;display:inline;width:auto;margin:0;padding:0;font:inherit;letter-spacing:inherit;color:#2a2148;text-shadow:none;text-align:left;text-decoration:underline;text-decoration-thickness:.055em;text-decoration-color:#2a214899;text-underline-offset:.13em;text-decoration-skip-ink:none;transform:none;-webkit-box-decoration-break:clone;box-decoration-break:clone}
[data-menu] .ways button.pen::before{display:none}
[data-menu] .ways button.pen:hover:not(:disabled),[data-menu] .ways button.pen:focus{color:#1a0f3d;transform:none;text-shadow:none;text-decoration-color:#1a0f3d;text-decoration-thickness:.09em;padding:0 .22em;margin:0 -.22em;border-radius:.3em .2em .35em .25em;background:#5c439529;box-shadow:none}
[data-menu] .ways button.pen.led{text-decoration-color:#0000}
[data-menu] .ways .ring{position:relative;display:inline-block;margin-right:.24em;line-height:inherit}
[data-menu] .ways .ring::after{content:'';position:absolute;inset:.04em -.36em -.04em -.42em;border:.09em solid #2a2058e0;border-left-color:#2a2058a8;border-radius:48% 52% 55% 45%/62% 54% 46% 58%;transform:rotate(-1.4deg);pointer-events:none}`;

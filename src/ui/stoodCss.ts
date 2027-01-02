/**
 * How the page *Those I stood by* looks (ui/stoodPage.ts): the leaf of his notebook (waysCss.ts), but with a wider margin, for there is a drawing in it
 * beside every name; and written in pencil, which is grey, lies lightly on the paper and has been leant upon where the name is. A stalk of grass that
 * was pressed between the leaves lies up its edge under two strips of gummed paper. The slip at its foot is letterpress on a better paper, cut out with
 * a knife, and held by a pin. Nothing on it is gold and nothing shines but the pin.
 */

import { FELL_SERIF } from './hudKit';

const uri = (w: number, h: number, body: string): string => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'%3E${body.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23').replace(/"/g, "'")}%3C/svg%3E")`;

/** One pull of a pencil through a name. */
const STRUCK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 12' preserveAspectRatio='none'%3E%3Cpath fill='none' stroke='%232f2d36' stroke-width='1.5' stroke-linecap='round' d='M2 7.500C38 5 70 7.800 104 6.200 138 4.800 168 7 198 4.600'/%3E%3C/svg%3E")`;

/** A stalk of quaking grass, gone brown, with its seeds hanging; and what holds it. */
const seed = (x: number, y: number, turn: number, long = 7): string => `<g transform='translate(${x} ${y}) rotate(${turn})'><path d='M0 0c3 1 4 4 2 ${long}-1 2-3 2-4 0C-4 4-3 1 0 0z' fill='#6b5730' stroke='#473819' stroke-width='.5'/><path d='M-2 2.500h3.600M-2.600 4.500h4.400' stroke='#3d3016' stroke-width='.4'/></g>`;
const twig = (d: string): string => `<path d='${d}' fill='none' stroke='#5a4a26' stroke-width='.8' stroke-linecap='round'/>`;
const STALK = uri(70, 190, [
  `<path d='M30 188C27 150 33 112 36 76 38 54 40 34 46 12' fill='none' stroke='#5f5029' stroke-width='1.800' stroke-linecap='round'/>`,
  `<path d='M30.500 150C22 128 12 118 6 96 16 112 27 122 31.500 138z' fill='#6e6136' stroke='#4a3f20' stroke-width='.5'/>`,
  twig('M36 78C44 70 52 70 58 74'), twig('M37 68C30 60 24 58 18 62'), twig('M38.500 54C46 48 54 46 61 50'), twig('M39.500 46C33 38 27 36 22 39'), twig('M42 32C48 27 54 26 60 29'), twig('M43 25C38 19 34 17 29 19'), twig('M46 12C49 8 52 7 55 9'),
  seed(58, 74, -12), seed(18, 62, 14), seed(61, 50, -16), seed(52, 48, 6, 6), seed(22, 39, 18), seed(60, 29, -18), seed(29, 19, 20, 6), seed(55, 9, -24, 6), seed(46, 71, 4, 6), seed(28, 59, 2, 6),
  `<g transform='rotate(-7 31 158)'><rect x='18' y='153' width='27' height='9' fill='#cfc39f' fill-opacity='.86' stroke='#8d8160' stroke-width='.4'/></g>`,
  `<g transform='rotate(9 38 92)'><rect x='26' y='88' width='25' height='8.500' fill='#cfc39f' fill-opacity='.86' stroke='#8d8160' stroke-width='.4'/></g>`,
].join(''));

/** A button off somebody's coat, held by the thread it came with. */
const BUTTON = uri(40, 40, `<circle cx='21' cy='22.500' r='14' fill='#2a1d10' fill-opacity='.4'/><circle cx='20' cy='20' r='14' fill='#4d3a25' stroke='#2c1f12' stroke-width='1'/><circle cx='20' cy='20' r='10.300' fill='none' stroke='#35271a' stroke-width='1.300'/><path d='M9.500 14.500A12.300 12.300 0 0 1 17 8.200' fill='none' stroke='#8a7454' stroke-width='1.300' stroke-linecap='round'/><g fill='#1c130b'><circle cx='16.500' cy='16.500' r='1.700'/><circle cx='23.500' cy='16.500' r='1.700'/><circle cx='16.500' cy='23.500' r='1.700'/><circle cx='23.500' cy='23.500' r='1.700'/></g><path d='M16.500 16.500 23.500 23.500M23.500 16.500 16.500 23.500M24 24C31 27 30 34 37 35' fill='none' stroke='#8f3a30' stroke-width='1.100' stroke-linecap='round'/>`);

/** The head of a pin, and where it goes in. */
const PIN = uri(30, 30, `<path d='M13 15 26 24' stroke='#1b130c' stroke-opacity='.5' stroke-width='2.400' stroke-linecap='round'/><path d='M13 13 24 20' stroke='#9a9484' stroke-width='1.500' stroke-linecap='round'/><circle cx='12' cy='12.500' r='4.400' fill='#3b3022'/><circle cx='11.500' cy='11.500' r='4' fill='#a58a52'/><circle cx='10.200' cy='10.200' r='1.300' fill='#e5d6a8'/>`);

const LEAD = '#302e38';

export const stoodCss = (): string => `
[data-menu] .ways.stood{--margin:3.5em;color:${LEAD};padding-right:4.3em;min-height:12.5em}
[data-menu] .ways.stood.small{--margin:2.75em;padding-right:.9em;min-height:0}
[data-menu] .stood .pencils{position:absolute;width:0;height:0;overflow:hidden}
[data-menu] .stood .stalk{position:absolute;right:.35em;top:.9em;width:4em;height:10.9em;background:${STALK} no-repeat center/contain;transform:rotate(4deg);filter:drop-shadow(.05em .09em .05em #2a1d1066);pointer-events:none}
[data-menu] .stood.small .stalk{display:none}
[data-menu] .stood .who{position:relative;margin-bottom:var(--rule)}
[data-menu] .stood.small .who{margin-bottom:.35em}
[data-menu] .stood .thing{position:absolute;left:calc(-1*var(--margin) - .28em);top:.1em;width:2.72em;height:2.72em;color:#3a3843}
[data-menu] .stood.small .thing{left:calc(-1*var(--margin) - .4em);width:2.35em;height:2.35em}
[data-menu] .stood .thing svg{display:block;width:100%;height:100%;overflow:visible}
[data-menu] .stood .name{font-size:1.14em;line-height:calc(var(--rule)/1.14);color:#211f29;-webkit-text-stroke:.02em #211f29}
[data-menu] .stood s{text-decoration:none;padding:0 .22em;margin:0 -.22em;background:${STRUCK} no-repeat 0 54%/100% .6em;-webkit-box-decoration-break:clone;box-decoration-break:clone}
[data-menu] .stood .struck .thing{opacity:.6}
[data-menu] .stood .struck :is(.name,p){color:#413d46;-webkit-text-stroke:0}
[data-menu] .stood .unseen{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
[data-menu] .stood .stoodfoot{position:relative;margin:0 0 .1em}
[data-menu] .stood .slip{position:relative;display:table;box-sizing:border-box;max-width:100%;margin:.1em 0 calc(var(--rule)*.5) -.5em;padding:.34em 2.1em .36em .95em;font:italic 1.02em/1.25 ${FELL_SERIF};letter-spacing:.01em;color:#1f1913;background:linear-gradient(97deg,#d6cba9,#cabd98 60%,#bfb18b);box-shadow:0 .1em .28em #22170c80;transform:rotate(-.9deg);clip-path:polygon(-2% -20%,102% -20%,102% 140%,-2% 140%)}
[data-menu] .stood .slip::before{content:'';position:absolute;right:.35em;top:-.18em;width:1.5em;height:1.5em;background:${PIN} no-repeat center/contain}
[data-menu] .stood .slip::after{content:'';position:absolute;left:calc(-1*var(--margin) + .35em);top:-.1em;width:1.9em;height:1.9em;background:${BUTTON} no-repeat center/contain;transform:rotate(12deg)}
[data-menu] .stood.small .slip::after{left:calc(-1*var(--margin) + .2em);width:1.6em;height:1.6em}
@container menu (max-height:440px){[data-menu] .ways.stood{padding-bottom:.7em}}`;

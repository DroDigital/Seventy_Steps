/**
 * How *What Is Sung*, the pages that were read aloud, and what has come of it at an Elder Sign look (ui/sungPage.ts, ui/diaryPage.ts, ui/signRoadPage.ts): leaves of his notebook (waysCss.ts). The rhyme stands
 * in one column, its second lines set in, and where he was in the other, small, in the same hand; where a leaf has no room for both, and in the journal, under it.
 */

import { FELL_SERIF } from './hudKit';

export const sungCss = (): string => `
[data-menu] .sung .couplet{display:flex;flex-wrap:wrap;align-items:flex-start;column-gap:1.5em;margin-bottom:var(--rule)}
[data-menu] .sung .lines{flex:0 0 15em;max-width:100%}
[data-menu] .sung .couplet:last-child{margin-bottom:0}
[data-menu] .sung .skymap{width:12.6em;height:calc(var(--rule)*4);margin:0 auto var(--rule);color:#3a3843}
[data-menu] .sung .skymap svg{display:block;width:100%;height:100%;overflow:visible}
[data-menu] .sung .verse{white-space:nowrap}
[data-menu] .sung .verse+.verse{padding-left:1.5em}
[data-menu] .sung .verse .own{display:block;font-size:.8em;line-height:calc(var(--rule)/.8);color:#3c3029;white-space:normal}
[data-menu] .sung .blank .rule{display:inline-block;max-width:100%;height:.95em;box-sizing:border-box;border-bottom:.11em dotted #3b3340b8;vertical-align:baseline}
[data-menu] .sung .where{flex:1 1 9.5em;font-size:.84em;line-height:calc(var(--rule)/.84);color:#3a2e27}
[data-menu] .sung.small .couplet{display:block;margin-bottom:.4em}
[data-menu] .diary .entry{margin-top:var(--rule)}
[data-menu] .diary>:first-child{margin-top:0}
[data-menu] .diary h2{margin:0;font-size:.94em;line-height:calc(var(--rule)/.94);color:#4a2f27}
[data-menu] .diary .wire{position:relative;margin:.1em 0 0 -.5em;padding:.6em 1em .7em;font-family:${FELL_SERIF};font-size:.86em;line-height:1.42;color:#1f1913;background:linear-gradient(97deg,#d9cfae,#cdc19d 60%,#c2b58f);box-shadow:0 .1em .28em #22170c80;transform:rotate(-.5deg)}
[data-menu] .diary .wire h2{margin:0 0 .3em;padding-bottom:.3em;border-bottom:1px solid #3a2d1f73;font:inherit;font-size:.92em;letter-spacing:.03em;color:#3d2f20}
[data-menu] .comes{padding-left:4px}
[data-menu] .stats+.come{margin-top:22px}
[data-menu] .come+.come{margin-top:22px}
[data-menu] .come h3{margin:0;font-size:19px;line-height:1.35}
[data-menu] .come .said{margin:2px 0 10px;font-style:italic;font-size:15.5px;line-height:1.45;opacity:.86}
[data-menu] .come .both{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px 26px}
[data-menu] .come .side p{margin:3px 0 0;font-size:15.5px;line-height:1.45}
[data-menu] .sung.small .verse{white-space:normal}
@container menu (max-height:440px){[data-menu] .sung .skymap{height:calc(var(--rule)*3);margin-bottom:.1em}}`;

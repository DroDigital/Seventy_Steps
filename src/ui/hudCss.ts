/**
 * The HUD's style sheet and its colours (docs/HUD.md; 2026-12-29), in the menus' hand (ui/menuCss.ts): the same ink and brass, the same key cap, the same
 * way of coming and going, and like them no box, no frame and no plaque. What lies over the world has to be read over snow and over fog as in the dark, so every word
 * carries its own halo, and each cluster stands in a dark that has no edge (ui/softShade.ts). Sizes are pixels of a window 720 lines tall
 * (ui/uiScale.ts scales them); nothing that is read is set under 13. Everything is under `[data-hud]`.
 */

import { GAUGE_GOES } from '../data/gaugeTuning';
import { COMPASS } from '../data/hudTuning';
import { DISPLAY, SERIF, STRONG } from './hudKit';
import { shadeGround } from './softShade';

export const INK = '#e6dfce';
export const BRIGHT = '#f8f2e5';
export const DIM = '#bfb5a3';
export const BRASS = '#d8bd86';
export const LILAC = '#c3b3ec';
/** What favours the investigator, and what harms them or is wanting (the menus' two, a little lighter: they lie over the world and not on the dark). */
export const GOOD = '#9bdba9';
export const BAD = '#f0998a';
/** Who fights beside the investigator: a companion, an ally's plate. */
export const ALLY = '#a9dcd4';
/** What the Unmoored mind takes from the body, and what the mind has just lost. */
export const MAGENTA = '#b04a82';

export const EASE = 'cubic-bezier(.16,.84,.3,1)';

/** The empty part of a bar: dark, with a dark line about it and a thread of brass about that. */
const TRACK = 'background:linear-gradient(180deg,rgba(5,4,8,.9),rgba(24,18,24,.7));box-shadow:0 0 0 1px rgba(10,7,10,.82),0 0 0 1.7px rgba(196,166,110,.34),0 2px 6px rgba(0,0,0,.66)';

const LAYERS = `
[data-hud] .layer{position:absolute;inset:0;isolation:isolate;transition:opacity .22s}`;

/** The instrument itself is a canvas (ui/instrument.ts; data/instrumentTuning.ts has its measures); what is written beside it and carried under it stands here. */
const VITALS = `
[data-hud] .vitals{position:absolute;left:16px;top:14px;width:92px;height:92px}
[data-hud] .vitals .shade{position:absolute;left:-78px;top:-70px;width:500px;height:272px;pointer-events:none}
[data-hud] .mind{position:absolute;left:97px;top:54px;height:22px;display:flex;align-items:baseline;gap:7px;white-space:nowrap;font-size:16px;line-height:22px;letter-spacing:.2px}
[data-hud] .mind .band{font-style:italic;transition:color .5s}
[data-hud] .mind .n{${STRONG};font-size:16px;color:${INK}}
[data-hud] .mind .mends{font-size:13px;color:${GOOD};opacity:0;transition:opacity .4s}
[data-hud] .mind .mends[data-on='1']{opacity:1}`;

/** The quiet walk (ui/calm.ts): what is whole draws back into the case, one thing after another, and what wants looking after stays. At the first sign of trouble it is all there at once. */
const QUIET_WALK = `
[data-hud] .vitals .mind{transition:transform .28s ${EASE},opacity .22s}
[data-hud] .vitals .shade{transition:opacity .4s}
[data-hud] .vitals[data-quiet='1'] .shade{opacity:.4;transition:opacity 1.6s}
[data-hud] .vitals[data-quiet='1'] .thing:not([data-wants='1']),[data-hud] .vitals[data-quiet='1'] .mind{opacity:0;transition:transform 1s cubic-bezier(.5,0,.3,1),opacity .8s}
[data-hud] .vitals[data-quiet='1'] .thing:not([data-wants='1']){transform:translateX(-16px)}
[data-hud] .vitals[data-quiet='1'] .mind{transform:translateX(-14px);transition-delay:.14s}`;

const BELT = `
[data-hud] .belt{position:absolute;left:92px;top:80px;display:flex;align-items:flex-start;gap:15px}
[data-hud] .thing{position:relative;height:32px;display:flex;align-items:center;gap:5px;transition:transform .24s ${EASE},opacity .3s}
[data-hud] .thing[hidden]{display:none}
[data-hud] .thing svg{display:block;overflow:visible;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.95)) drop-shadow(0 0 4px rgba(0,0,0,.6));transition:filter .24s}
[data-hud] .thing .many{font-size:17px;line-height:1;${STRONG};color:${INK};display:flex;align-items:center;gap:7px;transition:color .24s}
[data-hud] .thing .many .other{display:inline-flex;align-items:center;gap:4px}
[data-hud] .thing[data-none='1'] svg{opacity:.62}
[data-hud] .thing[data-none='1'] .many{color:#a89c8a}
[data-hud] .thing[data-dry='1'] .many{color:${BAD}}
[data-hud] .thing[data-call='1']{transform:translateY(-2px) scale(1.07)}
[data-hud] .thing[data-call='1'] svg{filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.95)) drop-shadow(0 0 7px var(--glow,rgba(255,220,150,.7)))}
[data-hud] .thing[data-call='1'] .many{color:${BRIGHT}}
[data-hud] .thing .under{position:absolute;left:0;top:35px;display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:13px;line-height:16px;letter-spacing:.2px;color:${DIM};opacity:0;transition:opacity .28s}
[data-hud] .thing .under[data-on='1']{opacity:1}
[data-hud] .thing .rotor{transform-origin:16px 16px}
[data-hud] .thing .liquid{transform-box:fill-box;transform-origin:left center;transition:transform .45s ${EASE}}
[data-hud] .thing .plunger,[data-hud] .thing .level{transition:transform .45s ${EASE}}
[data-hud] .thing .round{transition:opacity .12s}
[data-hud] .thing .chamber[data-on='0'] .round{opacity:0}
[data-hud] .thing[data-silver='1']{--head-hi:#ffffff;--head:#c3d3e4;--head-lo:#5f7389}
[data-hud] .thing .lasts{position:absolute;left:0;top:33px;height:2px;border-radius:1px;transform-origin:left;box-shadow:0 0 0 1px rgba(0,0,0,.6),0 0 6px currentColor;background:currentColor;opacity:0;transition:opacity .3s}`;

/**
 * The middle of the picture, from the foot up, one thing over another (ui/centreColumn.ts): a slot opens to the height of what it holds, and what stands over it makes way. What is said there
 * lies on a dark with no edge, and has no plate and no line under it.
 */
const MIDDLE = `
[data-hud] .middle{position:absolute;left:50%;bottom:26px;width:min(760px,66%);transform:translateX(-50%);display:flex;flex-direction:column;align-items:stretch}
[data-hud] .slot{display:grid;grid-template-rows:0fr;grid-template-columns:100%;align-items:end;opacity:0;visibility:hidden;transition:grid-template-rows .34s ${EASE},opacity .24s,visibility 0s .34s}
[data-hud] .slot[data-on='1']{grid-template-rows:1fr;opacity:1;visibility:visible;transition:grid-template-rows .34s ${EASE},opacity .24s,visibility 0s}
[data-hud] .slot>.in{min-height:0;display:flow-root}
[data-hud] .slot .ground{position:absolute;z-index:-1;inset:-30px -84px;pointer-events:none}

[data-hud] .said{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;gap:13px;width:fit-content;max-width:100%;margin:0 auto;padding:7px 0 9px}
[data-hud] .said .mark{flex:none;font-size:27px;line-height:1;color:var(--tone,${BRASS});text-shadow:0 0 3px #000,0 1px 4px #000,0 0 14px var(--tone,${BRASS})}
[data-hud] .said .mark:empty{display:none}
[data-hud] .said .main{font-size:17px;line-height:1.35;color:${BRIGHT};text-wrap:balance}
[data-hud] .said .more{font-size:14px;line-height:1.45;color:${INK};text-wrap:pretty}
[data-hud] .said .more:empty{display:none}
[data-hud] .said:not([data-marked='1']) .words{text-align:center}
[data-hud] .said:not([data-more='1']) .mark{font-size:22px}
[data-hud] .said[data-tone='tale'] .main{font-size:18px;font-style:italic;color:#e3dbe9;letter-spacing:.2px}

[data-hud] .prompt{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;gap:10px;width:fit-content;max-width:100%;margin:0 auto;padding:6px 0 18px;font-size:16px;line-height:24px;color:${INK}}
[data-hud] .prompt .words{white-space:nowrap}
[data-hud] .prompt .name{color:${BRIGHT};${STRONG}}
[data-hud] .prompt .grade{font-size:14px}
[data-hud] .prompt .waits{color:${LILAC};font-size:14px;text-shadow:0 0 3px #000,0 0 9px rgba(176,144,232,.8)}

[data-hud] .heard{padding:0 6% 8px;text-align:center;font-style:italic;line-height:1.55;font-size:calc(var(--caption,1)*15px);color:${INK};text-wrap:balance}
[data-hud] .heard .who{font-style:normal;color:${BRASS};margin-right:9px;${STRONG}}

[data-hud] .builds{position:relative;width:fit-content;max-width:100%;margin:0 auto;padding:0 0 12px}

[data-hud] .hold{position:relative;isolation:isolate;display:grid;grid-template-columns:auto auto;align-items:center;justify-content:center;gap:9px 12px;width:fit-content;max-width:100%;margin:0 auto;padding:8px 0 20px;font-size:17px;line-height:24px;color:${BRIGHT}}
[data-hud] .hold .keys{display:flex;gap:7px}
[data-hud] .hold .keys kbd{transition:transform .09s,color .09s}
[data-hud] .hold .keys kbd[data-down='1']{transform:translateY(2px);color:#ffe9b8;box-shadow:inset 0 1px 0 #ffffff1f,0 0 0 1px #00000088,0 0 9px rgba(246,196,92,.5)}
[data-hud] .hold .grip{position:relative;grid-column:1/-1;justify-self:center;width:250px;height:6px;${TRACK}}
[data-hud] .hold .half{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#7c2a22,#c2503f)}
[data-hud] .hold .half+.half{left:auto;right:0;background:linear-gradient(270deg,#7c2a22,#c2503f)}
[data-hud] .hold .seam{position:absolute;left:50%;top:-3px;bottom:-3px;transform:translateX(-50%);box-shadow:-1.4px 0 0 #f3e6c4,1.4px 0 0 #f3e6c4,0 0 10px rgba(246,208,124,.75)}`;

/** The gauges of the afflictions (ui/ailSigns.ts): the investigator's in the middle column, one under another, each its sign on dark glass and its run beside it; and the small signs beside a foe's line of life, a
 * horror's name and the companion's instruments, where `--full` is how far the sign is filled and `--runs` how far the line under it goes (what has loaded, or, once it is lit, what is left of it). */
const AILS = `
@property --full{syntax:'<percentage>';inherits:true;initial-value:0%}
@property --runs{syntax:'<number>';inherits:true;initial-value:0}
[data-hud] .gauges{display:flex;flex-direction:column;align-items:flex-start}
[data-hud] .gauge{position:relative;display:flex;align-items:center;gap:0;height:30px;margin-top:5px;opacity:var(--seen,1);transition:opacity .4s ease,height .3s ease,margin .3s ease}
[data-hud] .gauge[data-goes='1']{opacity:0;height:0;margin-top:0;transition:opacity .24s ease var(--dry,0ms),height .28s ease calc(var(--dry,0ms) + .22s),margin .28s ease calc(var(--dry,0ms) + .22s)}
[data-hud] .gauge .medal{transition:box-shadow .3s;position:relative;z-index:1;flex:none;width:30px;height:30px;border-radius:50%;background:radial-gradient(circle at 50% 36%,#1e1a24,#07060b 78%);box-shadow:0 0 0 1px rgba(10,7,10,.9),0 0 0 2.2px rgba(150,122,72,.95),0 0 0 3.2px rgba(8,6,8,.85),0 2px 6px rgba(0,0,0,.8)}
[data-hud] .gauge .sign{transition:color .3s;font-size:20px;line-height:30px;text-align:center;color:var(--dull);text-shadow:0 0 2px #000}
[data-hud] .gauge .run{position:relative;height:9px;margin-left:-2px;border-radius:0 2px 2px 0;${TRACK}}
[data-hud] .gauge .run>*{position:absolute;left:0;top:0;bottom:0;border-radius:0 1.5px 1.5px 0;transition:width .22s ease-out}
[data-hud] .gauge[data-goes='1'] .run>*{transition:width ${GAUGE_GOES.drains}ms ease-in-out}
[data-hud] .gauge .fill{background:linear-gradient(180deg,var(--lit),var(--tone) 38%,var(--dark));box-shadow:1.5px 0 0 -.2px var(--lit),0 0 7px -1px var(--tone)}
[data-hud] .gauge .fill[style*='width: 0']{box-shadow:none}
[data-hud] .gauge .rest{background:linear-gradient(180deg,var(--lit),var(--tone));box-shadow:0 0 10px var(--tone)}
[data-hud] .gauge .rest[style*='width: 0']{box-shadow:none}
[data-hud] .gauge[data-over='1'] .rest{background:var(--dark);box-shadow:none}
[data-hud] .gauge[data-lit='1'] .medal{background:radial-gradient(circle at 50% 60%,var(--tone),var(--dark) 76%);box-shadow:0 0 0 1px rgba(10,7,10,.9),0 0 0 2.2px var(--lit),0 0 0 3.2px rgba(8,6,8,.85),0 0 12px 2px var(--tone)}
[data-hud] .gauge[data-lit='1'] .sign{color:#fff6e4}
[data-hud] .builds[data-drawn='1'] .medal{background:none;box-shadow:none}
[data-hud] .builds[data-drawn='1'] .run{visibility:hidden}
[data-hud] .builds[data-drawn='1'] .sign{color:var(--etched);text-shadow:0 0 1.5px #000,0 0 3px rgba(0,0,0,.9),0 1px 2px #000}
[data-hud] .builds[data-drawn='1'] .gauge[data-lit='1'] .sign{color:#fffaf0}
[data-hud] .builds[data-drawn='1'] .gauge[data-matter='delirium'] .sign{opacity:0}
[data-hud] .gauge .what{position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:12px;white-space:nowrap;font-size:16px;line-height:20px;color:var(--lit);opacity:0;${STRONG}}
[data-hud] .gauge .what[data-always='1']{opacity:1}
[data-hud] .marks{position:absolute;display:flex;gap:3px}
[data-hud] .ail{--full:0%;--runs:0;opacity:var(--seen,1);transition:opacity .4s ease,--full .22s ease-out,--runs .22s ease-out;position:relative;width:calc(var(--size) + 2px);height:calc(var(--size) + 4px);filter:drop-shadow(0 0 1px #000) drop-shadow(0 1px 1.5px #000)}
[data-hud] .ail[data-goes='1']{opacity:0;transition:opacity .4s ease var(--dry,0ms),--full ${GAUGE_GOES.drains}ms ease-in-out,--runs ${GAUGE_GOES.drains}ms ease-in-out}
[data-hud] .ail .sign{font-size:var(--size);line-height:var(--size);letter-spacing:0}
[data-hud] .ail .runs{position:absolute;left:1px;right:1px;bottom:0;height:calc(var(--size)*.14);min-height:2px;border-radius:1px;background:linear-gradient(90deg,var(--bright) calc(var(--runs)*100%),rgba(0,0,0,.68) 0)}
[data-hud] .ail .sign{text-align:center;text-shadow:none;color:transparent;background:linear-gradient(0deg,var(--bright) var(--full),var(--dull) 0);-webkit-background-clip:text;background-clip:text}
[data-hud] .ail[data-lit='1'] .sign{background:var(--lit);-webkit-background-clip:text;background-clip:text}
[data-hud] .plate .marks{right:100%;bottom:-1px;margin-right:7px}
[data-hud] .horror .marks{left:2px;bottom:5px;gap:5px}
[data-hud] .second .marks{right:0;top:68px}`;

/** What lies on the world itself: the mark on the foe locked on, the foes' plates, a blow from out of sight, what a blow did, who has something to ask. */
const SCENE = `
[data-hud] .reticle{position:absolute;left:0;top:0;width:0;height:0}
[data-hud] .reticle svg{position:absolute;left:-32px;top:-32px;overflow:visible}
[data-hud] .reticle .under{stroke:rgba(4,3,6,.8);stroke-width:4.4;stroke-linecap:round}
[data-hud] .reticle .over{stroke:#f3ead6;stroke-width:1.9;stroke-linecap:round}
[data-hud] .reticle .point{fill:#f8f2e5;stroke:rgba(4,3,6,.8);stroke-width:1.2}
[data-hud] .reticle[data-empty='1'] .point{fill:rgba(4,3,6,.55);stroke:#f3ead6;stroke-width:1.1}
[data-hud] .reticle .whole{fill:rgba(255,214,120,.14);stroke:#f6d07c;stroke-width:2;stroke-linejoin:round;opacity:0;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 5px rgba(255,190,80,.8))}
[data-hud] .reticle[data-open='1'] .whole{opacity:1}
[data-hud] .reticle[data-open='1'] .four{opacity:0}

[data-hud] .threats{position:absolute;left:50%;top:50%;width:0;height:0}
[data-hud] .threat{position:absolute;left:0;top:0;width:0;height:0}
[data-hud] .threat svg{position:absolute;overflow:visible}
[data-hud] .threat path{fill:#f2a48c;filter:drop-shadow(0 0 1.5px rgba(0,0,0,.9)) drop-shadow(0 0 6px rgba(226,96,70,.7))}

[data-hud] .callout{position:absolute;left:0;top:0;display:none;white-space:nowrap;font-size:18px;line-height:1.2;letter-spacing:.3px;${STRONG};color:${BRIGHT};text-shadow:0 0 2px #000,0 0 4px #000,0 1px 5px #000,0 0 14px rgba(0,0,0,.7)}
[data-hud] .callout[data-tone='good']{color:#f7d488}
[data-hud] .callout[data-tone='ill']{color:${BAD}}

[data-hud] .plate{position:absolute;left:0;top:0;display:none;min-width:74px;text-align:center;font-size:13px;line-height:17px;letter-spacing:.2px;color:#ded6c4}
[data-hud] .plate .name{white-space:nowrap}
[data-hud] .plate .life{position:relative;width:74px;height:4px;margin:2px auto 0;background:rgba(7,5,9,.86);box-shadow:0 0 0 1px rgba(8,5,8,.88),0 1px 4px rgba(0,0,0,.8)}
[data-hud] .plate .life i{position:absolute;left:0;top:0;bottom:0}
[data-hud] .plate .fill{background:linear-gradient(180deg,#e08a78,#b04a3e 45%,#7a2a28)}
[data-hud] .plate .ghost{background:rgba(236,214,186,.62)}
[data-hud] .plate .worn{position:relative;width:74px;height:2px;margin:2px auto 0}
[data-hud] .plate .worn i{position:absolute;left:50%;top:0;bottom:0;transform:translateX(-50%);background:linear-gradient(90deg,transparent,${BRASS} 16%,#fbe7b6 50%,${BRASS} 84%,transparent)}
[data-hud] .plate .sum{position:absolute;left:100%;bottom:0;margin-left:7px;font-size:16px;line-height:18px;${STRONG};white-space:nowrap;transform-origin:0 100%}
[data-hud] .plate[data-held='1']{color:${BRIGHT};z-index:1}
[data-hud] .plate[data-held='1'] .name{${STRONG}}
[data-hud] .plate[data-held='1'] .life{height:5px;box-shadow:0 0 0 1px rgba(8,5,8,.88),0 0 0 1.8px rgba(214,186,126,.5),0 1px 4px rgba(0,0,0,.8)}
[data-hud] .plate[data-ally='1']{color:${ALLY}}
[data-hud] .plate[data-ally='1'] .fill{background:linear-gradient(180deg,#a5ddd3,#569a90 45%,#2f625c)}
[data-hud] .plate[data-open='1'] .life{box-shadow:0 0 0 1px rgba(8,5,8,.88),0 0 0 2px #f2cc74,0 0 9px 2px rgba(246,196,92,.6)}
[data-hud] .plate[data-open='1'] .worn i{background:#f6d07c;box-shadow:0 0 5px rgba(246,196,92,.8)}

[data-hud] .asks{position:absolute;left:0;top:0;width:0;height:0;display:none}
[data-hud] .asks svg{position:absolute;left:-14px;top:-14px;overflow:visible;filter:drop-shadow(0 0 4px rgba(106,40,173,.8));animation:hud-asks 2.6s ease-in-out infinite alternate}
[data-hud] .asks .under{stroke:rgba(4,3,8,.78);stroke-width:3.6}
[data-hud] .asks .over{stroke:#d3c2ec;stroke-width:1.35}
[data-hud] .asks[data-mark='answer'] .over{stroke:#f3ead6}
[data-hud] .asks circle{fill:#fff3d8;filter:drop-shadow(0 0 3px #ffd98c)}
@keyframes hud-asks{from{transform:none;opacity:.82}to{transform:translateY(-3px);opacity:1}}`;

/** A horror's bar (ui/bossBar.ts): `--hi`, `--mid` and `--lo` are its blood's or its light's own colours; `--fray`, how far it has come apart. */
const HORROR = `
[data-hud] .horror{position:relative;isolation:isolate;width:min(640px,96%);margin:0 auto;padding:0 0 8px}
[data-hud] .horror[hidden]{display:none}
[data-hud] .horror::before{content:'';position:absolute;z-index:-1;inset:-26px -110px -34px;background:${shadeGround(0.5)}}
[data-hud] .horror .head{position:relative;text-align:center;padding-bottom:3px}
[data-hud] .horror .name{font:400 27px/34px ${DISPLAY};letter-spacing:.05em;color:${BRIGHT};white-space:nowrap;text-shadow:0 0 3px #000,0 1px 5px #000,0 0 16px rgba(0,0,0,.8)}
[data-hud] .horror .sum{position:absolute;right:2px;bottom:4px;font-size:18px;line-height:22px;${STRONG};white-space:nowrap;transform-origin:100% 100%}
[data-hud] .vein{position:relative;height:10px;${TRACK}}
[data-hud] .vein::before,[data-hud] .vein::after{content:'';position:absolute;top:-2px;bottom:-2px;width:3px;border-radius:1px;background:linear-gradient(180deg,#e2c892,#a5854f 45%,#4f3c22);box-shadow:0 0 0 1px rgba(8,6,8,.85)}
[data-hud] .vein::before{left:-3px}
[data-hud] .vein::after{right:-3px}
[data-hud] .vein>i{position:absolute;left:0;top:0;bottom:0;display:block}
[data-hud] .vein .fill{background:linear-gradient(180deg,var(--hi) 0,var(--mid) 26%,var(--mid) 56%,var(--lo) 100%);transition:width .12s linear,filter 1.2s}
[data-hud] .vein .fill::before{content:'';position:absolute;left:0;right:0;top:1.8px;height:1.4px;background:linear-gradient(90deg,rgba(255,244,226,0),rgba(255,244,226,.4) 40px)}
[data-hud] .vein .fill::after{content:'';position:absolute;right:0;top:0;bottom:0;width:2px;background:#fff1dc;box-shadow:0 0 7px 1px var(--hi)}
[data-hud] .vein .ghost{background:linear-gradient(180deg,rgba(248,232,206,.78),rgba(206,180,148,.6))}
[data-hud] .vein .run{width:96px;opacity:0;margin-left:-48px;background:radial-gradient(closest-side,rgba(255,248,230,.95),rgba(255,248,230,0));mix-blend-mode:screen}
[data-hud] .vein .notch{position:absolute;top:-3px;bottom:-3px;width:1.6px;margin-left:-.8px;background:#f3e6c4;box-shadow:0 0 0 .9px rgba(8,5,8,.9)}
[data-hud] .vein .notch[data-past='1']{top:4px;bottom:-4px;background:#a08f6c;transform:rotate(24deg);opacity:.75}
[data-hud] .horror[data-deep='1'] .vein .fill{filter:brightness(.92) saturate(1.06)}
[data-hud] .horror[data-deep='2'] .vein .fill{filter:brightness(.84) saturate(1.12)}
[data-hud] .horror[data-deep='3'] .vein .fill{filter:brightness(.76) saturate(1.18)}
[data-hud] .vein[data-frays='1']{--at:calc(var(--fray,0)*52%);-webkit-mask:linear-gradient(90deg,transparent var(--at),#000 calc(var(--at) + 9%),#000 calc(91% - var(--at)),transparent calc(100% - var(--at))),repeating-linear-gradient(97deg,#000 0 calc(11px - var(--fray,0)*8px),transparent calc(11px - var(--fray,0)*8px) 11px);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,transparent var(--at),#000 calc(var(--at) + 9%),#000 calc(91% - var(--at)),transparent calc(100% - var(--at))),repeating-linear-gradient(97deg,#000 0 calc(11px - var(--fray,0)*8px),transparent calc(11px - var(--fray,0)*8px) 11px);mask-composite:intersect}
[data-hud] .horror .stance{position:relative;height:3px;margin-top:5px}
[data-hud] .horror .worn{position:absolute;left:50%;top:0;height:2px;transform:translateX(-50%);background:linear-gradient(90deg,rgba(216,189,134,0),${BRASS} 10%,#fbe7b6 50%,${BRASS} 90%,rgba(216,189,134,0));filter:drop-shadow(0 0 1px #000)}
[data-hud] .horror .stance[data-open='1'] .worn{height:3px;background:#f8d788;box-shadow:0 0 5px #f6c45c,0 0 14px 2px rgba(246,186,74,.7)}
[data-hud] .horror .status{font-size:14px;line-height:21px;text-align:center;color:${INK};padding-top:1px;text-wrap:balance}
[data-hud] .horror .status:empty{display:none}`;

/** What has been gathered (ui/counters.ts), as the menus show a purse: the word small, the figure large, the game's own mark after it. */
const COUNTS = `
[data-hud] .counts{position:absolute;right:16px;bottom:13px;isolation:isolate;display:flex;flex-direction:column;align-items:flex-end;transition:opacity .35s}
[data-hud] .counts::before{content:'';position:absolute;z-index:-1;inset:-46px -74px -60px -96px;background:${shadeGround(0.5)}}
[data-hud] .counts[data-quiet='1']{opacity:0;transition:opacity 1.2s}
[data-hud] .count{display:flex;align-items:baseline;gap:8px;line-height:26px}
[data-hud] .count .word{font-size:13px;letter-spacing:.3px;color:${INK}}
[data-hud] .count .n{font-size:20px;${STRONG};color:${BRIGHT}}
[data-hud] .count .mark{width:20px;font-size:17px;text-align:center;color:${BRASS}}
[data-hud] .count.insight .mark{color:${LILAC}}
[data-hud] .count .gain{font-size:16px;${STRONG};color:${GOOD};margin-right:2px}
[data-hud] .counts .near{position:relative;width:138px;height:2px;margin:2px 0 3px;background:linear-gradient(90deg,rgba(10,8,12,.2),rgba(10,8,12,.85) 20%);box-shadow:0 0 0 1px rgba(8,6,9,.35)}
[data-hud] .counts .near i{position:absolute;right:0;top:0;bottom:0;background:linear-gradient(270deg,${BRASS},rgba(216,189,134,.5))}
[data-hud] .counts[data-ready='1'] .echoes .n,[data-hud] .counts[data-ready='1'] .echoes .mark{color:${GOOD};text-shadow:0 0 2px #000,0 0 3px #000,0 0 12px rgba(120,220,150,.6)}
[data-hud] .counts[data-ready='1'] .near i{background:${GOOD};box-shadow:0 0 6px rgba(120,220,150,.7)}`;

/** The compass and the hour under it (ui/minimap.ts paints the compass itself, about its middle). */
const COMPASS_CARD = `
[data-hud] .compass{position:absolute;right:${COMPASS.rim + 16}px;top:${COMPASS.night.at + COMPASS.night.moon + 10}px;width:0;height:0}
[data-hud] .compass canvas{position:absolute;display:block}
[data-hud] .compass .hour{position:absolute;left:-90px;width:180px;top:${COMPASS.rim + 6}px;text-align:center;font-size:14px;line-height:18px;font-style:italic;color:${INK}}`;

/** The quest followed (ui/questTracker.ts), under the compass: what is asked is a line in a journal, crossed out when it is done and the next one written in. */
const QUEST = `
[data-hud] .track{position:absolute;right:16px;top:${COMPASS.night.at + COMPASS.night.moon + 10 + COMPASS.rim + 6 + 18 + 12}px;width:min(250px,34%);isolation:isolate;text-align:right;opacity:0;transition:opacity .7s}
[data-hud] .track::before{content:'';position:absolute;z-index:-1;inset:-30px -70px -34px -56px;background:${shadeGround(0.42)}}
[data-hud] .track .title{font-size:15px;line-height:20px;${STRONG};color:${BRASS};transition:color 1.2s}
[data-hud] .track .rule{height:1px;margin:4px 0 5px;transform:scaleX(.5);transform-origin:right;transition:transform 1.2s ${EASE};background:linear-gradient(270deg,${BRASS},rgba(216,189,134,0))}
[data-hud] .track .goal{font-size:15px;line-height:21px;color:${INK};text-wrap:balance}
[data-hud] .track .goal .line{background:linear-gradient(currentColor,currentColor) 0 56%/0 1px no-repeat;transition:background-size .5s ${EASE},opacity .4s .5s}
[data-hud] .track .goal[data-done='1'] .line{background-size:100% 1px;opacity:0}
[data-hud] .track .way{display:flex;justify-content:flex-end;align-items:center;gap:7px;margin-top:3px;font-size:14px;line-height:19px;color:${DIM}}
[data-hud] .track .way svg{display:block;flex:none;overflow:visible;fill:currentColor;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 2px #000)}
[data-hud] .track[data-new='1'] .title{color:${BRIGHT}}
[data-hud] .track[data-new='1'] .rule{transform:none}
[data-hud] .track .other{margin-top:12px}
[data-hud] .track .other .heading{font-size:13px;line-height:18px;color:${GOOD}}
[data-hud] .track .other .name{font-size:14px;line-height:20px;color:${INK}}`;

/** What was picked up (ui/lootFeed.ts): one dark with no edge under the whole list, there while a line of it is. */
const LOOT = `
[data-hud] .loot{position:absolute;right:16px;isolation:isolate;display:flex;flex-direction:column;align-items:flex-end;gap:2px}
[data-hud] .loot::before{content:'';position:absolute;z-index:-1;inset:-30px -70px -26px -90px;background:${shadeGround(0.46)};opacity:0;transition:opacity .5s}
[data-hud] .loot[data-on='1']::before{opacity:1}
[data-hud] .loot .row{display:none;align-items:baseline;justify-content:flex-end;gap:8px;line-height:22px;white-space:nowrap}
[data-hud] .loot .whose{font-size:13px;${STRONG};color:${ALLY}}
[data-hud] .loot .sign{width:20px;align-self:center;font-size:17px;line-height:1;text-align:center}
[data-hud] .loot .name{font-size:15px;color:${INK}}
[data-hud] .loot .many{font-size:15px;${STRONG};color:${BRIGHT};margin-left:-3px}
[data-hud] .loot .tail{font-size:13px;color:${DIM}}
[data-hud] .loot .row[data-refused='1'] .name{color:${DIM}}
[data-hud] .loot .row[data-refused='1'] .tail{color:${BAD}}`;

/** The companion (ui/coopHud.ts): the investigator's instruments at four fifths of their size, over the counts; their mark over their head, and the one on the foe they have locked on to. */
const COMPANION = `
[data-hud] .second{position:absolute;right:16px;bottom:88px;height:88px;isolation:isolate;transition:opacity .3s}
[data-hud] .second::before{content:'';position:absolute;z-index:-1;inset:-40px -70px -34px -50px;background:${shadeGround(0.44)}}
[data-hud] .second .says{position:absolute;left:79px;right:0;top:41px;display:flex;align-items:baseline;gap:8px;white-space:nowrap;font-size:14px;line-height:19px;color:${INK}}
[data-hud] .second .arm{overflow:hidden;text-overflow:ellipsis}
[data-hud] .second .state{color:${BAD}}
[data-hud] .second .state[data-calm='1']{color:${ALLY}}
[data-hud] .second .state:empty{display:none}
[data-hud] .second .belt{left:76px;top:61px;transform:scale(.82);transform-origin:0 0}
[data-hud] .tag{position:absolute;left:0;top:0;width:0;height:0;display:none;color:${ALLY}}
[data-hud] .tag .two{position:absolute;left:-20px;width:40px;top:-11px;text-align:center;font-size:15px;line-height:22px;${STRONG};letter-spacing:1px}
[data-hud] .tag[data-down='1']{color:${BAD}}
[data-hud] .tag svg{position:absolute;left:-22px;top:-22px;overflow:visible;fill:none;stroke-width:2.6}
[data-hud] .tag .bed{stroke:rgba(6,4,8,.78);stroke-width:5}
[data-hud] .tag .time{stroke:currentColor;stroke-linecap:round;transform:rotate(-90deg)}
[data-hud] .tag .time[data-raised='1']{stroke:${GOOD}}
[data-hud] .tag .points{position:absolute;left:0;top:0}
[data-hud] .tag .points svg{left:0;top:0;fill:currentColor;filter:drop-shadow(0 0 1.5px #000)}
[data-hud] .theirs{position:absolute;left:0;top:0;width:0;height:0;display:none}
[data-hud] .theirs svg{position:absolute;left:-12px;top:-12px;overflow:visible;fill:none;stroke-linejoin:round}`;

/** The first steps' card, at the lower left (ui/tipCard.ts). */
const CARD = `
[data-hud] .card{position:absolute;left:16px;bottom:40px;max-width:min(360px,40%);isolation:isolate;opacity:0;transform:translateY(6px);transition:opacity .45s,transform .45s ${EASE}}
[data-hud] .card[data-on='1']{opacity:1;transform:none}
[data-hud] .card::before{content:'';position:absolute;z-index:-1;inset:-36px -80px -40px -60px;background:${shadeGround(0.48)}}
[data-hud] .card .head{font-size:15px;line-height:20px;${STRONG};color:${BRASS}}
[data-hud] .card .step{display:flex;align-items:center;gap:10px;margin-top:7px;font-size:15px;line-height:20px;color:${INK}}
[data-hud] .card .step[data-done='1']{color:${DIM}}
[data-hud] .card .step kbd{gap:5px;flex:none}
[data-hud] .card .step kbd svg{display:block;flex:none}
[data-hud] .card .tick{font-size:15px;color:${GOOD}}`;

/** A picture under `UI.hudNarrow` across (ui/uiScale.ts): a phone, a small window, the interface set large. The first steps' card stands over the prompt's line instead of beside it, what is said has the
 * width between the corners, the quest is set closer, makes way for a notice and for the list of what was picked up and leaves the other, nearer one to the journal, and a companion's instruments stand under the investigator's own. */
const NARROW = `
[data-narrow]{--narrow:1}
[data-narrow] [data-hud][data-words] :is(.track,.loot,.card,.hour,.said,.heard){opacity:0!important;transition:opacity .3s}
[data-narrow] [data-hud] .card{bottom:118px;max-width:218px}
[data-narrow] [data-hud] .card .step{line-height:18px}
[data-narrow] [data-hud] .middle{width:62%;bottom:16px}
[data-narrow] [data-hud] .horror{width:100%}
[data-narrow] [data-hud] .horror .name{font-size:24px;line-height:30px}
[data-narrow] [data-hud] .track{width:min(210px,32%);margin-top:-9px}
[data-narrow] [data-hud] .track .title{font-size:14px;line-height:18px}
[data-narrow] [data-hud] .track .rule{margin:3px 0}
[data-narrow] [data-hud] .track .goal{font-size:14px;line-height:18px}
[data-narrow] [data-hud] .track .way{margin-top:1px;font-size:13px;line-height:17px}
[data-narrow] [data-hud]:has(.slot[data-on='1'] :is(.said,.heard)) .track{opacity:0!important;transition:opacity .2s}
[data-narrow] [data-hud] .track .other{display:none!important}
[data-narrow] [data-hud]:has(.loot[data-on='1']) .track{opacity:0!important;transition:opacity .2s}
[data-narrow] [data-hud] .loot{gap:0;bottom:78px!important}
[data-narrow] [data-hud] .loot .row{line-height:21px}
[data-narrow] [data-hud] .loot .row:nth-last-child(n+5){display:none!important}
[data-narrow] [data-hud] .second{right:auto;left:16px;bottom:auto;top:146px}
[data-narrow] [data-hud][data-two='1'] .card{bottom:62px}`;

const KEYS = `
[data-hud] kbd{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:26px;height:24px;padding:0 7px 1px;font-family:inherit;font-size:14px;line-height:1;letter-spacing:0;font-style:normal;${STRONG};color:${BRIGHT};background:linear-gradient(180deg,#2a2633,#1a1722);border-radius:4px;box-shadow:inset 0 1px 0 #ffffff1f,0 2px 0 #0b0910,0 0 0 1px #00000088,0 1px 7px rgba(0,0,0,.6);text-shadow:none;white-space:nowrap}
[data-hud] kbd.pad{border-radius:12px;background:linear-gradient(180deg,#24303a,#171f27);color:#dfe8ea}
[data-hud] kbd.small{min-width:22px;height:20px;padding:0 6px 1px;font-size:13px}`;

const ROOT = `
[data-hud]{--halo:0 0 2px #000,0 0 3px #000,0 1px 3px #000,0 0 8px rgba(0,0,0,.85),0 0 18px rgba(0,0,0,.6);pointer-events:none;font:400 15px/1.4 ${SERIF};font-synthesis:none;font-variant-numeric:lining-nums tabular-nums;font-kerning:normal;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;color:${INK};text-shadow:var(--halo)}`;

/** With *Reduced motion* (the game's own switch, or the system's where that has not been set) nothing slides or grows: it comes and goes where it is. */
const still = (rules: string): string => `${rules.replace(/&/g, ":root[data-motion='still'] [data-hud]")}
@media (prefers-reduced-motion:reduce){${rules.replace(/&/g, ":root:not([data-motion='full']) [data-hud]")}}`;

const STILL = still(`
& .vitals[data-quiet] .health,& .vitals[data-quiet] .breath,& .vitals[data-quiet] .mind,& .vitals[data-quiet] .thing{transform:none;transition:opacity .4s}
& .slot,& .slot[data-on]{transition:opacity .24s}
& .card,& .card[data-on]{transform:none;transition:opacity .45s}
& .track .rule{transition:none}
& .gauge[data-goes='1']{transition:opacity .24s ease var(--dry,0ms),height 0s calc(var(--dry,0ms) + .24s),margin 0s calc(var(--dry,0ms) + .24s)}
& .asks svg{animation:none}`);

/** Puts the sheet on the page, once. */
export function hudCss(): void {
  if (document.getElementById('hud-css')) return;
  const sheet = document.createElement('style');
  sheet.id = 'hud-css';
  sheet.textContent = [ROOT, KEYS, LAYERS, SCENE, VITALS, BELT, QUIET_WALK, MIDDLE, AILS, HORROR, COMPASS_CARD, QUEST, COUNTS, LOOT, COMPANION, CARD, NARROW, STILL].join('\n');
  document.head.append(sheet);
}

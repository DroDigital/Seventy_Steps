/**
 * The menus' style sheet and their colours (2026-12-23, asked for: "make every menu look significantly better in every way"; before it
 * the sheet stood in menuParts.ts). One look for every page: its name large in the game's engraved capitals at the head of the panel, what is
 * carried at the right of it, the tabs under a hairline, a list at the left and the leaf at the right with the picture of the chosen thing and
 * what it does, and one light that glides from row to row. No box, no frame and no plaque (rounds 35 and 38): what parts things is space, a
 * hairline that fades and the dark under the words. Sizes are pixels of a window 720 tall (ui/uiScale.ts scales them); nothing read is set under 13.
 * A panel follows the room it is given, not the window's (`@container menu`), so a large UI scale lays it out as a small window does.
 */

import { DISPLAY, PERIOD, SERIF, STRONG } from './hudKit';
import { bookCss } from './bookCss';
import { waysCss } from './waysCss';

/** The menus' colours (round 38): ash for the print and the ground, and the haunt's eldritch purple for what is lit. */
export const INK = '#d2ccc0';
export const BRIGHT = '#f3eee2';
export const DIM = '#a39c90';
export const ACCENT = '#9a83cc';
/** The accent as print: light enough to be read small on the dark. */
export const LILAC = '#b9a8e4';
/** Old brass, for what is the investigator's own: a price, a count, what is in hand. */
export const BRASS = '#d2b67e';
/** A gift and a price (round 52): what favours the investigator is green, what costs them red, wherever a number is shown (a relic's effects, a cost that cannot be met). */
export const GOOD = '#8fcf9d';
export const BAD = '#ea8b7b';

/** A line that comes out of the dark and goes back into it. */
const hair = (hex: string, from = '16%', to = '84%'): string => `linear-gradient(90deg,transparent,${hex} ${from},${hex} ${to},transparent)`;
const EASE = 'cubic-bezier(.16,.84,.3,1)';
/** How high a leaf's picture stands: by the height its page has, so that what is said of the thing stays in sight under it. */
const high = (share: number, less: number, most: number, least = 104): string => `min(var(--widest,${most}px),clamp(${least}px,calc(${share}cqh - ${less}px),${most}px))`;

const TYPE = `
[data-menu] .crown{display:flex;align-items:flex-end;justify-content:space-between;gap:28px;min-height:69px;box-sizing:border-box;padding:0 4px 11px;margin:0 0 14px;background:linear-gradient(90deg,${BRASS}80,${ACCENT}66 38%,transparent) 0 100%/100% 1px no-repeat}
[data-menu] .crown .names{min-width:0}
[data-menu] .crown h1{margin:0;font:400 34px/1.08 ${DISPLAY};letter-spacing:1.6px;color:${BRIGHT};text-shadow:0 2px 6px #000,0 0 30px ${ACCENT}3a;text-wrap:balance}
[data-menu] .crown.centre{display:block;min-height:0;text-align:center;background:${hair(`${ACCENT}77`, '22%', '78%')} 0 100%/100% 1px no-repeat}
[data-menu] .crown.plain{background:none;margin-bottom:4px}
[data-menu] .crown.small h1{font-size:27px}
[data-menu] .kicker{font-size:13px;line-height:1.3;${STRONG};letter-spacing:2.2px;text-transform:uppercase;color:${BRASS}}
[data-menu] .crown .kicker{margin-bottom:5px}
[data-menu] .crown:not(.centre) .kicker{width:max-content}
[data-menu] .count{font-size:14px;letter-spacing:.3px;color:${DIM};font-variant-numeric:lining-nums tabular-nums}
[data-menu] .head{display:flex;align-items:center;gap:14px;margin:20px 0 6px;padding:0 4px;font-size:13px;line-height:1.35;${STRONG};letter-spacing:1.9px;text-transform:uppercase;color:${LILAC}}
[data-menu] .head::after{content:'';flex:1;min-width:20px;height:1px;background:linear-gradient(90deg,${ACCENT}55,transparent)}
[data-menu] .head:first-child,[data-menu] .glide:first-child+.head{margin-top:2px}
[data-menu] .head.mid::before{content:'';flex:1;min-width:20px;height:1px;background:linear-gradient(270deg,${ACCENT}55,transparent)}
[data-menu] .prose{font-size:16px;line-height:1.62;color:${INK};text-wrap:pretty}
[data-menu] .call{margin:0 0 12px}
[data-menu] .call .head{margin-top:0}
[data-menu] .call>.prose,[data-menu] .call>.fine,[data-menu] .scroll>.fine,[data-menu] .scroll>.prose{padding:0 34px 0 4px}
[data-menu] .fine{font-size:14px;line-height:1.5;color:${DIM};text-wrap:pretty}
[data-menu] .strong{${STRONG};color:${BRIGHT}}
[data-menu] .mid{text-align:center;text-wrap:balance}
[data-menu] .row-chips{display:flex;flex-wrap:wrap;gap:3px 20px;font-size:16px;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .row-chips .good{color:${GOOD}}
[data-menu] .row-chips .bad{color:${BAD}}
[data-menu] .row-chips .dim{color:${DIM}}
[data-menu] .found{display:grid;grid-template-columns:minmax(0,.84fr) minmax(0,1fr);align-items:center;gap:30px;min-height:100%}
[data-menu] .found>.art{height:320px;margin:0}
[data-menu] .found .sanctuary-astrolabe{z-index:-1}
[data-menu] .found .crown{min-height:0;margin:0;padding:0 4px}
[data-menu] .found .words>.under{padding:0 4px;margin-top:3px;font-size:15px;color:${BRASS}}
[data-menu] .found .words>.prose,[data-menu] .found .words>.row-chips,[data-menu] .found .words>.fine{padding:0 4px;margin-top:11px}
[data-menu] .found .does{margin-top:16px}`;

const PURSE = `
[data-menu] .purse{display:flex;flex:none;align-items:flex-end;flex-wrap:wrap;justify-content:flex-end;gap:4px 26px;padding-bottom:1px}
[data-menu] .purse>span{display:flex;align-items:baseline;gap:8px;white-space:nowrap;color:${DIM};font-variant-numeric:lining-nums tabular-nums}
[data-menu] .purse b{font-size:20px;line-height:1;${STRONG};color:${INK};transition:color .2s}
[data-menu] .purse .mark{font-size:16px;line-height:1;color:${DIM}}
[data-menu] .purse .what{font-size:13px;letter-spacing:.3px}
[data-menu] .purse .hot b{color:${BRIGHT};text-shadow:0 0 16px ${ACCENT}aa}
[data-menu] .purse .hot .mark{color:${BRASS}}
[data-menu] .purse .hot .what{color:${INK}}
[data-menu] .purse.alone{justify-content:center;margin:-2px 0 14px}`;

const ROWS = `
[data-menu] button{position:relative;z-index:1;display:block;width:100%;margin:0;padding:9px 16px 9px 34px;text-align:left;font:400 17px/1.32 ${SERIF};letter-spacing:.2px;color:${INK};background:none;border:0;border-radius:0;cursor:pointer;text-shadow:0 1px 2px rgba(0,0,0,.8);transition:color .16s ease,transform .22s ${EASE},letter-spacing .22s ${EASE},text-shadow .2s ease,opacity .2s ease}
[data-menu] button::before{content:'';position:absolute;left:13px;top:50%;width:6px;height:6px;margin-top:-4px;border:1px solid ${LILAC};transform:rotate(45deg) scale(.3);opacity:0;transition:opacity .16s ease,transform .24s ${EASE},background .18s ease,box-shadow .2s ease}
[data-menu] button[hidden]{display:none}
[data-menu] button:disabled{opacity:.45;cursor:default}
[data-menu] button .sub{display:block;margin-top:2px;font-size:14px;line-height:1.42;letter-spacing:.1px;color:${DIM};transition:color .16s ease}
[data-menu] button:focus .sub,[data-menu] button:hover:not(:disabled) .sub{color:${INK}}
[data-menu] button:focus,[data-menu] button:hover:not(:disabled),[data-menu] label:focus-within,[data-menu] label:hover{outline:none;color:${BRIGHT};text-shadow:0 0 14px ${ACCENT}77,0 1px 2px #000}
[data-menu] button:focus:not(.tab):not(.quiet):not(.tag):not(.card):not(.tile),[data-menu] button:hover:not(:disabled):not(.tab):not(.quiet):not(.tag):not(.card):not(.tile){transform:translateX(4px)}
[data-menu] button:focus::before,[data-menu] button:hover:not(:disabled)::before{opacity:1;transform:rotate(45deg) scale(1);background:${LILAC};box-shadow:0 0 10px ${ACCENT},0 0 3px ${LILAC}}
[data-menu] .glide{position:absolute;left:0;top:0;z-index:0;pointer-events:none;opacity:0;background:${hair(`${LILAC}73`, '9%', '46%')} 0 0/100% 1px no-repeat,${hair(`${LILAC}4a`, '9%', '46%')} 0 100%/100% 1px no-repeat,radial-gradient(ellipse 62% 130% at 9% 50%,${ACCENT}3d,${ACCENT}18 56%,transparent 100%);transition:transform .24s ${EASE},width .24s ${EASE},height .24s ${EASE},opacity .18s ease}
[data-menu] .glide.on{opacity:1}
[data-menu] .glide.ash{background:${hair('#e0846f73', '9%', '46%')} 0 0/100% 1px no-repeat,${hair('#e0846f4a', '9%', '46%')} 0 100%/100% 1px no-repeat,radial-gradient(ellipse 62% 130% at 9% 50%,#c0614f3a,#c0614f16 56%,transparent 100%)}
[data-menu] .glide.mid{background:${hair(`${LILAC}73`, '26%', '74%')} 0 0/100% 1px no-repeat,${hair(`${LILAC}4a`, '26%', '74%')} 0 100%/100% 1px no-repeat,radial-gradient(ellipse 50% 120% at 50% 50%,${ACCENT}38,${ACCENT}14 56%,transparent 100%)}
[data-menu] .glide.mid.ash{background:${hair('#e0846f73', '26%', '74%')} 0 0/100% 1px no-repeat,${hair('#e0846f4a', '26%', '74%')} 0 100%/100% 1px no-repeat,radial-gradient(ellipse 50% 120% at 50% 50%,#c0614f38,#c0614f14 56%,transparent 100%)}
[data-menu] button .icon{display:flex;align-items:center;justify-content:center;flex:none;object-fit:contain;margin:-3px 0}
[data-menu] button .icon.view{width:80px;height:45px;margin:0;background-size:cover;background-position:50% 45%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent),linear-gradient(transparent,#000 18%,#000 82%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 16%,#000 84%,transparent),linear-gradient(transparent,#000 18%,#000 82%,transparent);mask-composite:intersect}
[data-menu] button.pictured{display:flex;align-items:center;gap:14px;min-height:44px;box-sizing:border-box;padding-top:7px;padding-bottom:7px}
[data-menu] button .go{position:absolute;right:16px;top:50%;margin-top:-16px;font-size:24px;line-height:30px;color:${LILAC};opacity:.6;transition:opacity .18s,transform .22s ${EASE}}
[data-menu] button:focus .go,[data-menu] button:hover:not(:disabled) .go{opacity:1;transform:translateX(3px)}
[data-menu] button.pictured .words{flex:1;min-width:0}
[data-menu] button .mark{flex:none;width:26px;text-align:center;font-size:20px;line-height:1;color:${DIM};transition:color .16s,text-shadow .2s}
[data-menu] button:focus .mark,[data-menu] button:hover:not(:disabled) .mark{color:${LILAC};text-shadow:0 0 12px ${ACCENT}}
[data-menu] button .gap{word-spacing:5px}
[data-menu] button .of{white-space:nowrap;font-size:14.5px;color:${DIM};font-variant-numeric:lining-nums tabular-nums}
[data-menu] button .of b{${STRONG};font-size:17px;color:${BRIGHT}}
[data-menu] button .meter{position:relative;display:block;height:2px;margin-top:5px;background:linear-gradient(90deg,${INK}2e,${INK}14)}
[data-menu] button .meter i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,${ACCENT}99,${LILAC});transition:width .3s ${EASE}}
[data-menu] button.off{color:${DIM}}
[data-menu] button.off .icon,[data-menu] button.off .mark{opacity:.6}
[data-menu] button.off:focus,[data-menu] button.off:hover{color:${INK}}
[data-menu] button .chips{display:flex;flex-wrap:wrap;gap:0 14px;margin-top:2px;font-size:14px;line-height:1.42;letter-spacing:.1px;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .chips .good{color:${GOOD}}
[data-menu] .chips .bad{color:${BAD}}
[data-menu] .chips .dim{color:${DIM}}
[data-menu] button.priced{padding-right:108px}
[data-menu] button .cost{position:absolute;right:16px;top:50%;transform:translateY(-50%);text-align:right;font-size:16px;${STRONG};letter-spacing:.2px;color:${BRASS};font-variant-numeric:lining-nums tabular-nums;transition:color .18s,text-shadow .18s}
[data-menu] button.pictured.priced{padding-right:16px}
[data-menu] button.pictured.priced .cost{position:static;order:9;flex:none;max-width:46%;margin-left:14px;transform:none}
[data-menu] button .cost .mark{display:inline;width:auto;margin-right:6px;font-size:13px;color:inherit;opacity:.85}
[data-menu] button:focus .cost,[data-menu] button:hover:not(:disabled) .cost{text-shadow:0 0 12px ${BRASS}66}
[data-menu] button .cost.no{color:${BAD}}
[data-menu] button .cost.max{color:${DIM};font-size:14px}
[data-menu] button.quiet{display:inline-block;width:auto;padding:3px 0;color:${INK};text-shadow:0 0 6px #000,0 1px 2px #000}
[data-menu] button.quiet::before{display:none}
[data-menu] button.quiet:focus,[data-menu] button.quiet:hover:not(:disabled){color:${BRIGHT};transform:none}
[data-menu] button.exit:focus,[data-menu] button.exit:hover:not(:disabled){color:#f4cbc1;text-shadow:0 0 14px #c0614fb0,0 1px 2px #000}
[data-menu] button.exit::before,[data-menu] button.exit::after{border-color:#e0846f}
[data-menu] button.exit:focus::before,[data-menu] button.exit:hover:not(:disabled)::before,[data-menu] button.exit:focus::after,[data-menu] button.exit:hover:not(:disabled)::after{background:#e0846f;box-shadow:0 0 10px #c0614f}
[data-menu] button .held{margin-left:auto;font-size:15px;color:${BRASS}}
[data-menu] button .new-dot{display:inline-flex;align-items:center;gap:7px;margin-left:auto;font-size:13px;${STRONG};letter-spacing:1.2px;text-transform:uppercase;color:${LILAC}}
[data-menu] button .new-dot::before{content:'';width:6px;height:6px;border-radius:50%;background:${LILAC};box-shadow:0 0 9px ${ACCENT};animation:menu-breathe 2.4s ease-in-out infinite}
@keyframes menu-breathe{50%{opacity:.45;transform:scale(.8)}}`;

/** Choices that stand on the middle of the page, one under another (the title's, a card's): a lozenge at each side of the one chosen. */
const MIDDLE = `
[data-menu] .pause{position:relative;display:flex;flex-direction:column;align-items:center}
[data-menu] .pause button{display:block;width:auto;min-width:330px;margin:0;padding:9px 56px;text-align:center;font-size:19px}
[data-menu] .pause button::before{left:28px}
[data-menu] .pause button::after{content:'';position:absolute;right:28px;top:50%;width:6px;height:6px;margin-top:-4px;border:1px solid ${LILAC};transform:rotate(45deg) scale(.3);opacity:0;transition:opacity .16s,transform .24s ${EASE},box-shadow .2s}
[data-menu] .pause button:focus,[data-menu] .pause button:hover:not(:disabled){transform:none!important;letter-spacing:1px}
[data-menu] .pause button:focus::after,[data-menu] .pause button:hover:not(:disabled)::after{opacity:1;transform:rotate(45deg) scale(1);background:${LILAC};box-shadow:0 0 10px ${ACCENT},0 0 3px ${LILAC}}
[data-menu] .pause button.exit{font-size:16px;color:${DIM}}
[data-menu] .cards{display:flex;justify-content:center;align-items:stretch;gap:14px;padding-bottom:10px}
[data-menu] button.card{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0;padding:16px 18px 20px;text-align:center;text-wrap:balance;font-size:20px}
[data-menu] button.card::before{left:50%;top:auto;bottom:4px;margin:0 0 0 -3px}
[data-menu] button.card::after{content:'';position:absolute;z-index:-1;inset:-14px -10px -10px;opacity:0;background:radial-gradient(ellipse 50% 50% at 50% 46%,${ACCENT}40,${ACCENT}16 55%,transparent);transition:opacity .28s ease}
[data-menu] button.card:focus::after,[data-menu] button.card:hover:not(:disabled)::after{opacity:1}
[data-menu] button.card .mark{width:auto;font-size:52px;color:${DIM}}
[data-menu] button.card .sub{margin-top:0;font-size:14.5px;line-height:1.5}
[data-menu] .tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin:2px 0 4px}
[data-menu] button.tile{display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;min-height:126px;padding:7px 6px 8px;text-align:center;font-size:14px;line-height:1.24;text-wrap:balance;overflow-wrap:anywhere}
[data-menu] button.tile::before{left:50%;top:auto;bottom:1px;margin:0 0 0 -3px;width:5px;height:5px}
[data-menu] button.tile::after{content:'';position:absolute;z-index:-1;inset:0;opacity:0;background:${hair(`${LILAC}73`, '20%', '80%')} 0 0/100% 1px no-repeat,${hair(`${LILAC}4a`, '20%', '80%')} 0 100%/100% 1px no-repeat,radial-gradient(ellipse 54% 58% at 50% 42%,${ACCENT}42,${ACCENT}16 58%,transparent);transition:opacity .2s ease}
[data-menu] button.tile:focus::after,[data-menu] button.tile:hover:not(:disabled)::after{opacity:1}
[data-menu] button.tile .icon{margin:0}
[data-menu] button.tile.off{color:${DIM}}
[data-menu] button.tile .worn{position:absolute;right:9px;top:9px;width:8px;height:8px;transform:rotate(45deg);background:${BRASS};box-shadow:0 0 9px ${BRASS}aa}
[data-menu] button.tile .new-dot{position:absolute;left:5px;top:6px;margin:0;gap:5px;letter-spacing:.5px}`;

const TABS = `
[data-menu] .tabs{position:relative;display:flex;flex-wrap:nowrap;gap:4px;margin:0 0 14px;padding:0}
[data-menu] button.tab{display:inline-block;width:auto;flex:0 1 auto;white-space:nowrap;margin:0;padding:5px 14px 8px;font-size:15.5px;letter-spacing:.5px;color:${DIM};transition:color .18s ease,text-shadow .2s ease}
[data-menu] button.tab:first-child{margin-left:-10px}
[data-menu] button.tab::before{display:none}
[data-menu] button.tab.on{color:${BRIGHT};${STRONG};text-shadow:0 0 16px ${ACCENT}aa,0 1px 2px #000}
[data-menu] button.tab:focus,[data-menu] button.tab:hover:not(:disabled){color:${BRIGHT};transform:none}
[data-menu] .tabs .under{position:absolute;left:0;bottom:0;height:2px;width:40px;pointer-events:none;background:linear-gradient(90deg,transparent,${LILAC} 22%,${LILAC} 78%,transparent);box-shadow:0 0 12px ${ACCENT};transform-origin:0 50%}
[data-menu] .tabs.focus .under::after{content:'';position:absolute;left:50%;bottom:-3px;width:6px;height:6px;margin-left:-4px;transform:rotate(45deg);background:${LILAC};box-shadow:0 0 10px ${ACCENT}}`;

const CONTROLS = `
[data-menu] button.tag{display:inline-block;width:auto;margin:1px 0;padding:5px 14px 6px;font-size:15px;text-align:center;color:${INK};background:${hair(`${ACCENT}88`, '10%', '90%')} 0 100%/100% 1px no-repeat;transition:color .18s,background .18s,text-shadow .18s}
[data-menu] button.tag::before{display:none}
[data-menu] button.tag:focus,[data-menu] button.tag:hover:not(:disabled){color:${BRIGHT};background:${hair(LILAC, '6%', '94%')} 0 100%/100% 1px no-repeat,radial-gradient(ellipse 60% 100% at 50% 100%,${ACCENT}44,transparent);text-shadow:0 0 12px ${ACCENT}aa}
[data-menu] button.action{display:flex;justify-content:space-between;align-items:center;gap:16px}
[data-menu] button.action .act-right{display:flex;align-items:center;gap:10px;font-size:15.5px;color:${BRASS};white-space:nowrap}
[data-menu] button.toggle{display:flex;justify-content:space-between;align-items:center;gap:16px}
[data-menu] .seg{display:inline-flex;align-items:center;gap:16px;font-size:15.5px;white-space:nowrap}
[data-menu] .seg i{position:relative;font-style:normal;padding:0 1px 2px;color:${DIM};opacity:.78;transition:color .18s,opacity .18s,text-shadow .18s}
[data-menu] .seg i::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:2px;background:linear-gradient(90deg,transparent,${LILAC} 20%,${LILAC} 80%,transparent);transform:scaleX(0);transition:transform .22s ${EASE}}
[data-menu] .seg i.on{color:${BRIGHT};opacity:1;text-shadow:0 0 12px ${ACCENT}aa}
[data-menu] .seg i.on::after{transform:scaleX(1)}
[data-menu] .reel{display:flex;align-items:flex-start;gap:10px;font-size:15.5px;white-space:nowrap}
[data-menu] .reel .turn{font-style:normal;padding:0 3px;color:${LILAC};transition:opacity .18s,transform .18s}
[data-menu] .reel .turn.end{opacity:.28}
[data-menu] .reel .turn:not(.end):hover{transform:scale(1.35)}
[data-menu] .reel .now{display:flex;flex-direction:column;align-items:center;min-width:132px;text-align:center}
[data-menu] .reel .now b{${STRONG};color:${BRASS}}
[data-menu] .reel .pips{display:flex;gap:6px;margin-top:3px;height:5px}
[data-menu] .reel .pips i{width:4px;height:4px;transform:rotate(45deg);background:${INK}38}
[data-menu] .reel .pips i.on{background:${LILAC};box-shadow:0 0 6px ${ACCENT}}
[data-menu] label{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(116px,43%) 64px;gap:14px;align-items:center;margin:0;padding:9px 16px 9px 34px;font-size:17px;line-height:1.32;color:${INK};transition:color .16s}
[data-menu] label::before{content:'';position:absolute;left:13px;top:50%;width:6px;height:6px;margin-top:-4px;border:1px solid ${LILAC};transform:rotate(45deg) scale(.3);opacity:0;transition:opacity .16s ease,transform .24s ${EASE},background .18s}
[data-menu] label:focus-within::before,[data-menu] label:hover::before{opacity:1;transform:rotate(45deg) scale(1);background:${LILAC};box-shadow:0 0 10px ${ACCENT}}
[data-menu] label>span:last-child{text-align:right;${STRONG};font-size:15.5px;color:${BRASS};white-space:nowrap;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .track-wrap{position:relative;display:flex;align-items:center;min-width:0}
[data-menu] .track-wrap .def-tick{position:absolute;top:50%;width:1px;height:12px;margin-top:-6px;background:${INK}88;pointer-events:none}
[data-menu] input[type=range]{flex:1;min-width:0;-webkit-appearance:none;appearance:none;height:22px;margin:0;background:transparent;cursor:pointer;position:relative;z-index:1}
[data-menu] input[type=range]::-webkit-slider-runnable-track{height:3px;background:linear-gradient(90deg,${ACCENT}88,${LILAC} var(--fill,50%),${INK}2e var(--fill,50%))}
[data-menu] input[type=range]::-moz-range-track{height:3px;background:${INK}2e}
[data-menu] input[type=range]::-moz-range-progress{height:3px;background:${LILAC}}
[data-menu] input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;margin-top:-5px;transform:rotate(45deg);background:#14111c;border:1.5px solid ${LILAC};box-shadow:0 0 0 2px #08070c;transition:background .18s,box-shadow .18s,transform .18s}
[data-menu] input[type=range]::-moz-range-thumb{width:10px;height:10px;transform:rotate(45deg);border-radius:0;background:#14111c;border:1.5px solid ${LILAC}}
[data-menu] input[type=range]:focus{outline:none}
[data-menu] input[type=range]:focus::-webkit-slider-thumb{background:${LILAC};box-shadow:0 0 14px ${ACCENT};transform:rotate(45deg) scale(1.12)}
[data-menu] input[type=range]:focus::-moz-range-thumb{background:${LILAC};box-shadow:0 0 14px ${ACCENT}}
[data-menu] kbd{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:28px;height:26px;padding:0 8px 1px;font:inherit;font-size:14px;line-height:1;${STRONG};color:${BRIGHT};background:linear-gradient(180deg,#2a2633,#1a1722);border-radius:4px;box-shadow:inset 0 1px 0 #ffffff1f,0 2px 0 #0b0910,0 0 0 1px #00000066;text-shadow:none;white-space:nowrap}
[data-menu] kbd.pad{border-radius:13px;background:linear-gradient(180deg,#24303a,#171f27);color:#dfe8ea}`;

const BODY = `
[data-menu]:has(>.scroll),[data-menu]:has(>.sanctuary-split){display:flex;flex-direction:column;overflow:hidden}
[data-menu]:has(>.scroll)>:not(.scroll),[data-menu]:has(>.sanctuary-split)>:not(.sanctuary-split){flex:none}
[data-menu] .scroll{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;margin:0 -10px;padding:0 10px;scrollbar-width:thin;scrollbar-color:${ACCENT}66 transparent}
[data-menu] .scroll::-webkit-scrollbar{width:6px}
[data-menu] .scroll::-webkit-scrollbar-thumb{background:${ACCENT}58;border-radius:3px}
[data-menu] .scroll{scroll-padding:36px 0}
[data-menu] [data-more=below]{-webkit-mask-image:linear-gradient(#000 calc(100% - 34px),transparent);mask-image:linear-gradient(#000 calc(100% - 34px),transparent)}
[data-menu] [data-more=above]{-webkit-mask-image:linear-gradient(transparent,#000 34px);mask-image:linear-gradient(transparent,#000 34px)}
[data-menu] [data-more=both]{-webkit-mask-image:linear-gradient(transparent,#000 34px,#000 calc(100% - 34px),transparent);mask-image:linear-gradient(transparent,#000 34px,#000 calc(100% - 34px),transparent)}
[data-menu] .foot{position:relative;display:flex;align-items:flex-start;justify-content:space-between;gap:28px;margin-top:12px;padding:10px 4px 0;background:${hair(`${ACCENT}44`, '10%', '90%')} 0 0/100% 1px no-repeat}
[data-menu] .hint{flex:1;min-width:0;min-height:2.9em;white-space:pre-line;font-size:14.5px;line-height:1.45;color:${INK};text-wrap:pretty}
[data-menu] .hint.why-only{min-height:1.45em;color:${BAD}}
[data-menu] .hint.short{min-height:1.45em}
[data-menu] .hint.refused{color:${BAD}}
[data-menu] .back{flex:none;margin-left:auto;padding:0 2px 6px 14px;font-size:15.5px;line-height:1.36;letter-spacing:.4px;color:${INK};cursor:pointer;transition:color .18s,text-shadow .2s}
[data-menu] .back::before{content:'←';margin-right:9px;color:${LILAC};display:inline-block;transition:transform .22s ${EASE}}
[data-menu] .back:hover{color:${BRIGHT};text-shadow:0 0 14px ${ACCENT}}
[data-menu] .back:hover::before{transform:translateX(-4px)}
[data-menu] .back.on::before{display:none}
[data-menu] .back.on::after{content:'→';margin-left:9px;color:${LILAC};display:inline-block;transition:transform .22s ${EASE}}
[data-menu] .back.on:hover::after{transform:translateX(4px)}
[data-menu]{scrollbar-width:thin;scrollbar-color:${ACCENT}66 transparent}
[data-menu]::-webkit-scrollbar{width:6px}
[data-menu]::-webkit-scrollbar-thumb{background:${ACCENT}58}
[data-menu]::-webkit-scrollbar-track{background:transparent}`;

/** A list at the left and the leaf at the right: each keeps its own height, and only the list scrolls. */
const LEAF = `
[data-menu] .sanctuary-split{position:relative;flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);grid-template-rows:minmax(0,1fr);gap:36px}
[data-menu] .sanctuary-split>.scroll{margin:0 -10px 0 -10px;height:100%;box-sizing:border-box}
[data-menu] .sanctuary-inspector{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden auto;scrollbar-width:thin;scrollbar-color:${ACCENT}55 transparent}
[data-menu] .sanctuary-inspector.beside{flex-direction:row;gap:22px;overflow:hidden}
[data-menu] .sanctuary-inspector.beside>.art{flex:0 0 40%;height:100%;margin:0}
[data-menu] .sanctuary-inspector.beside>.says{flex:1;min-width:0;max-height:100%;overflow:hidden auto;padding-top:14px}
[data-menu] .sanctuary-inspector .kicker{color:${LILAC}}
[data-menu] .sanctuary-inspector h2{margin:3px 0 0;font:400 27px/1.14 ${DISPLAY};letter-spacing:.9px;color:${BRIGHT};text-shadow:0 2px 6px #000,0 0 24px ${ACCENT}33;text-wrap:balance}
[data-menu] .sanctuary-inspector .under{margin-top:3px;font-size:15px;color:${BRASS}}
[data-menu] .sanctuary-inspector .note{margin-top:12px;font-size:16px;line-height:1.56;white-space:pre-line;color:${INK};text-wrap:pretty}
[data-menu] .quote{margin-top:12px;font-size:16px;line-height:1.56;font-style:italic;color:${DIM};text-wrap:pretty}
[data-menu] .sanctuary-inspector .chips{display:flex;flex-wrap:wrap;gap:3px 18px;margin-top:10px;font-size:16px;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .sanctuary-inspector .warn{margin-top:12px;font-size:15px;line-height:1.5;color:${BAD}}
[data-menu] .stats{display:flex;flex-direction:column;gap:12px;margin-top:14px}
[data-menu] .stats.two{display:grid;grid-template-columns:1fr 1fr;align-items:end;gap:12px 26px}
[data-menu] .beside .stats.two{grid-template-columns:1fr}
[data-menu] .stats .line{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:0 12px;font-size:15px;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .stats .line span:first-child{color:${INK}}
[data-menu] .stats .line span:last-child{margin-left:auto;white-space:nowrap}
[data-menu] .stats .line b{${STRONG};font-size:17px;color:${BRIGHT}}
[data-menu] .stats .line i{font-style:normal;${STRONG}}
[data-menu] .facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:5px 18px;margin-top:12px;font-size:15.5px;line-height:1.4;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .facts span{color:${DIM}}
[data-menu] .facts b{${STRONG};color:${BRIGHT}}
[data-menu] .stat-bar{position:relative;height:5px;background:rgba(255,255,255,.09);overflow:hidden;margin-top:6px}
[data-menu] .stat-bar i{position:absolute;top:0;bottom:0;left:0;display:block;transition:width .3s ${EASE}}
[data-menu] .sanctuary-split{--art:${high(65, 236, 232)}}
[data-menu] .art{position:relative;flex:none;height:var(--art,232px);margin:0 0 12px;pointer-events:none}
[data-menu] .art.turns{pointer-events:auto;cursor:grab;touch-action:none}
[data-menu] .art.turns:active{cursor:grabbing}
[data-menu] .art>*{position:absolute;inset:0;width:100%;height:100%}
[data-menu] .art canvas{object-fit:contain}
[data-menu] .art .plate{background-size:cover;background-position:50% 45%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 11%,#000 89%,transparent),linear-gradient(transparent,#000 14%,#000 86%,transparent);-webkit-mask-composite:source-in;mask-image:linear-gradient(90deg,transparent,#000 11%,#000 89%,transparent),linear-gradient(transparent,#000 14%,#000 86%,transparent);mask-composite:intersect}
[data-menu] .art .pool{background:radial-gradient(ellipse 40% 52% at 50% 54%,${ACCENT}2e,${ACCENT}10 58%,transparent)}
[data-menu] .art .sigil{display:flex;align-items:center;justify-content:center;font-size:min(128px,calc(var(--art,232px)*.88));line-height:1;color:${ACCENT};opacity:.62;text-shadow:0 0 44px ${ACCENT}88}
[data-menu] .art .sigil svg{max-width:80%;max-height:92%}
[data-menu] .art .sigil.won{color:${BRASS};opacity:.86;text-shadow:0 0 44px ${BRASS}77}
[data-menu] .icon.shape{width:42px;height:42px}
[data-menu] .icon.face{width:42px;height:42px;-webkit-mask:radial-gradient(closest-side,#000 74%,transparent);mask:radial-gradient(closest-side,#000 74%,transparent)}
[data-menu] .emblems button .mark{width:42px;font-size:28px}
[data-menu] .emblems button .icon+.words,[data-menu] .emblems button .mark+.words{padding-right:8px}
[data-menu] .emblems button .held{flex:none;font-size:14.5px;${STRONG};font-variant-numeric:lining-nums tabular-nums}
[data-menu] .emblems button.off .held{color:${DIM};font-weight:400}
[data-menu] button.past{color:${DIM}}
[data-menu] button.past .mark{color:${BRASS};opacity:.75}
[data-menu] button .held.on{color:${LILAC}}
[data-menu] .icon.view.unseen{display:flex;align-items:center;justify-content:center;font-size:24px;font-style:normal;color:${ACCENT};opacity:.5;background:radial-gradient(closest-side,${ACCENT}30,transparent)}
[data-menu] .nothing{align-self:center;justify-self:center;max-width:440px;text-align:center;text-wrap:balance;font-size:18px;line-height:1.6;font-style:italic;color:${DIM}}
[data-menu] .nothing .to-come{margin-bottom:18px;font-size:min(96px,20cqh);line-height:1;font-style:normal;color:${ACCENT};opacity:.5;text-shadow:0 0 44px ${ACCENT}88}
[data-menu] .steps{display:flex;flex-direction:column;gap:7px;margin-top:16px;font-size:15px;line-height:1.4}
[data-menu] .steps div{position:relative;padding-left:22px;color:${DIM}}
[data-menu] .steps div::before{content:'';position:absolute;left:4px;top:7px;width:6px;height:6px;transform:rotate(45deg);background:${BRASS};opacity:.85}
[data-menu] .steps div:not(:last-child)::after{content:'';position:absolute;left:7px;top:17px;bottom:-11px;width:1px;background:${ACCENT}55}
[data-menu] .steps .now{color:${BRIGHT}}
[data-menu] .steps .now::before{background:none;box-shadow:inset 0 0 0 1px ${LILAC},0 0 9px ${ACCENT};opacity:1}
[data-menu] .leaf{margin-top:14px;font:17px/1.62 ${PERIOD};color:${INK};text-wrap:pretty}
[data-menu] .leaf p{margin:0 0 12px}
[data-menu] .leaf p:first-child::first-letter{float:left;font:400 50px/.82 ${DISPLAY};color:${BRASS};padding:5px 9px 0 0}
[data-menu] .aside{margin-top:9px;font-size:15.5px;line-height:1.5;color:${DIM};text-wrap:pretty}
[data-menu] .aside.weak{color:${BRASS}}
[data-menu] .aside.where{font-size:14px;font-style:italic}
[data-menu] .stair{padding:2px 0 6px}
[data-menu] .stair button{margin-left:calc(var(--n)*20px);width:calc(100% - var(--n)*20px)}
[data-menu] .stair button .mark{width:30px;text-align:right;font:400 17px/1 ${DISPLAY};letter-spacing:1px;color:${DIM}}
[data-menu] .stair button.done{color:${DIM}}
[data-menu] .stair button.done .mark,[data-menu] .stair button.done .held{color:${BRASS}}
[data-menu] .stair button.now{color:${BRIGHT}}
[data-menu] .stair button.now .mark{color:${LILAC};text-shadow:0 0 14px ${ACCENT}}
[data-menu] .stair button.ahead{color:#827b71}`;

const ASTROLABE = `
[data-menu] .sanctuary-astrolabe{position:absolute;left:0;right:0;top:0;height:100%;display:flex;justify-content:center;align-items:center;pointer-events:none;opacity:.19}
[data-menu] .sanctuary-astrolabe svg{flex:none;width:auto;height:calc(var(--art,232px)*var(--ring,1.42))}
[data-menu] .sanctuary-split>.sanctuary-astrolabe{grid-area:1/2;height:var(--art);transition:opacity .3s ease}
[data-menu] .sanctuary-split:has(>.beside)>.sanctuary-astrolabe{right:60%;height:100%}
[data-menu] .sanctuary-split:has(>.beside)>.sanctuary-astrolabe svg{width:114%;height:auto}
[data-menu] .crown+.sanctuary-split>.sanctuary-astrolabe{--ring:1.18}
[data-menu] .sanctuary-split:has(.art>.plate)>.sanctuary-astrolabe{opacity:0}
[data-menu] .sanctuary-astrolabe .astro-spin{transform-origin:0 0;animation:menu-astro-spin 72s linear infinite}
[data-menu] .sanctuary-astrolabe .astro-spin-rev{transform-origin:0 0;animation:menu-astro-spin 108s linear infinite reverse}
@keyframes menu-astro-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`;

const PAUSED = `
[data-menu] .pause-stage{position:relative;display:grid;grid-template-columns:minmax(290px,372px) minmax(0,1fr) minmax(290px,346px);grid-template-rows:minmax(0,1fr);align-items:center;gap:0 14px;box-sizing:border-box;width:100%;height:100%;padding:clamp(12px,3%,34px) clamp(34px,6.4%,96px);overflow:hidden}
[data-menu] .pause-left{max-height:100%;display:flex;flex-direction:column;min-height:0}
[data-menu] .pause-left .crown{min-height:0}
[data-menu] .pause-left .crown h1{font-size:42px}
[data-menu] .pause-rail{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;padding:2px 4px 14px 0;scrollbar-width:thin;scrollbar-color:${ACCENT}55 transparent}
[data-menu] .pause-rail .gap{height:15px}
[data-menu] .pause-rail button{display:flex;align-items:center;gap:13px;min-height:0;padding:7px 18px 7px 34px;font-size:19.5px}
[data-menu] .pause-rail button .mark{font-size:19px}
[data-menu] .pause-rail button.primary{font-size:24px;color:${BRIGHT}}
[data-menu] .pause-rail button.secondary{font-size:17px;color:${DIM};padding-top:5px;padding-bottom:5px}
[data-menu] .pause-rail button.secondary .mark{font-size:16px;opacity:.75}
[data-menu] .pause-rail button .side{margin-left:auto;font-size:14.5px;letter-spacing:.1px;color:${DIM};font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}
[data-menu] .pause-rail button.secondary:focus,[data-menu] .pause-rail button.secondary:hover{color:${BRIGHT}}
[data-menu] .pause-figure{justify-self:end;width:min(300px,100%);height:min(580px,94%);margin:0}
[data-menu] .pause-ledger{max-height:100%;overflow-y:auto;overflow-x:hidden;padding:2px 2px 10px;scrollbar-width:thin;scrollbar-color:${ACCENT}55 transparent}
[data-menu] .pause-ledger h2{margin:4px 0 0;font:400 29px/1.12 ${DISPLAY};letter-spacing:.9px;color:${BRIGHT};text-shadow:0 2px 6px #000,0 0 24px ${ACCENT}33;text-wrap:balance}
[data-menu] .pause-ledger .prose{margin-top:9px;font-size:15.5px;line-height:1.5}
[data-menu] .pause-ledger .stats{margin-top:20px}
[data-menu] .pause-figures{display:grid;grid-template-columns:1fr 1fr;gap:13px 18px;margin-top:22px}
[data-menu] .pause-figures>div{display:grid;grid-template-columns:24px minmax(0,1fr);align-items:baseline;align-content:start;gap:0 8px;font-variant-numeric:lining-nums tabular-nums}
[data-menu] .pause-figures .mark{font-size:17px;line-height:1;color:${DIM};text-align:center}
[data-menu] .pause-figures b{font-size:18.5px;line-height:1.2;${STRONG};color:${BRIGHT}}
[data-menu] .pause-figures .what{grid-column:2;font-size:13.5px;line-height:1.3;color:${DIM}}
[data-menu] .pause-figures .across{grid-column:1/-1;grid-template-columns:24px auto minmax(0,1fr)}
[data-menu] .pause-figures .across .what{grid-column:3}
[data-menu] .pause-figures .hot .mark{color:${BRASS}}
[data-menu] .pause-figures .hot .what{color:${GOOD}}
[data-menu] .pause-held{display:grid;gap:2px;margin-top:18px;padding-top:12px;background:linear-gradient(90deg,${ACCENT}55,transparent) 0 0/100% 1px no-repeat;font-size:15.5px;color:${INK}}
[data-menu] .pause-held>div{display:flex;align-items:center;gap:12px;min-height:32px}
[data-menu] .pause-held .icon{flex:none;width:54px!important;object-fit:contain}`;

/** The title's own pages, over its black (the lines, the slots, how hard the dream is), and the credits. */
const TITLED = `
[data-menu] .title-lines button{font-size:21px;padding-top:7px;padding-bottom:7px}
[data-menu] .title-lines button.primary{font-size:27px;color:${BRIGHT};padding-bottom:13px;margin-bottom:5px}
[data-menu] .title-lines button.primary .sub{margin-top:3px;font-size:15px;letter-spacing:.2px}
[data-menu] .title-lines button.secondary{font-size:18px;color:${DIM};padding-top:5px;padding-bottom:5px}
[data-menu] .title-lines button.secondary:focus,[data-menu] .title-lines button.secondary:hover{color:${BRIGHT}}
[data-menu] .title-lines .gap{height:13px}
[data-menu] .card .name{font:400 22px/1.16 ${DISPLAY};letter-spacing:.7px;color:${BRIGHT};text-wrap:balance}
[data-menu] .card .name:empty{display:none}
[data-menu] .slot{gap:5px;font-size:15px;color:${DIM}}
[data-menu] button.slot{padding:8px 10px 24px}
[data-menu] .slot .view{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:16/9;margin-bottom:5px;background:center/cover no-repeat;-webkit-mask:linear-gradient(90deg,transparent,#000 13%,#000 87%,transparent),linear-gradient(transparent,#000 15%,#000 85%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,transparent,#000 13%,#000 87%,transparent),linear-gradient(transparent,#000 15%,#000 85%,transparent);mask-composite:intersect;transition:filter .3s ease,transform .7s ${EASE}}
[data-menu] button.slot .view{filter:brightness(.66) saturate(.8)}
[data-menu] button.slot:focus .view,[data-menu] button.slot:hover:not(:disabled) .view{filter:none;transform:scale(1.03)}
[data-menu] .slot.empty .view{font-size:64px;line-height:1;color:${DIM};opacity:.42;filter:none}
[data-menu] .slot.empty:focus .view,[data-menu] .slot.empty:hover:not(:disabled) .view{color:${LILAC};opacity:.9;text-shadow:0 0 26px ${ACCENT}}
[data-menu] .slot.empty .name{color:${INK}}
[data-menu] .slot .sub{line-height:1.4}
[data-menu] .slot .sub::first-letter{text-transform:uppercase}
[data-menu] .depths button.card{padding:14px 22px 26px}
[data-menu] .depths button.card .name{font-size:25px;margin-top:6px}
[data-menu] .depths button.card .mark{font-size:60px}
[data-menu] .anew{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:30px;align-items:center;padding:6px 4px}
[data-menu] .anew .card{display:flex;flex-direction:column;align-items:center;text-align:center}
[data-menu] .anew .prose{padding:0 8px 14px;text-align:center;text-wrap:balance}
[data-menu] .rolls{padding:min(150px,18vh) 20px 70px;text-align:center}
[data-menu] .rolls>.mark{font:400 74px/1 ${SERIF};color:${LILAC};text-shadow:0 0 34px ${ACCENT}}
[data-menu] .rolls>.game{margin:20px 0 120px;font:400 58px/1.05 ${DISPLAY};letter-spacing:3px;color:${BRIGHT};text-shadow:0 0 44px ${ACCENT}66}
[data-menu] .roll{max-width:820px;margin:0 auto 66px}
[data-menu] .roll .kicker{display:block;margin-bottom:12px;color:${BRASS}}
[data-menu] .roll .studio{font:400 40px/1.15 ${DISPLAY};letter-spacing:1.6px;color:${BRIGHT}}
[data-menu] .roll .name{font-size:20px;line-height:1.55;color:${BRIGHT};text-wrap:balance}
[data-menu] .roll .names{display:flex;flex-wrap:wrap;justify-content:center;gap:3px 30px}
[data-menu] .roll .tells{margin:12px auto 10px;max-width:640px;font-size:15.5px;line-height:1.55;font-style:italic;color:${DIM};text-wrap:balance}
[data-menu] .roll.thanks .name{font:400 32px/1.2 ${DISPLAY};letter-spacing:1.4px}
[data-menu] .roll.quiet .kicker{color:${LILAC}}
[data-menu] .roll.quiet .name{font-size:14.5px;line-height:1.6;color:${DIM};margin:3px 0}`;

/** The companion's page: what is said at the left, and at the right the companion as they stand. */
const COMPANION = `
[data-menu] .companion{display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,330px);gap:34px;align-items:stretch;min-height:100%}
[data-menu] .companion>.words{display:flex;flex-direction:column;justify-content:center;min-width:0}
[data-menu] .companion>.words>.prose{padding:0 4px;max-width:620px}
[data-menu] .companion>.words>.fine{padding:0 4px;margin-top:12px}
[data-menu] .companion>.art{height:auto;min-height:360px;margin:0}
[data-menu] .companion>.art .sigil{height:min(100%,56cqh)}
[data-menu] .companion button{margin:16px 0 4px;font-size:21px}
[data-menu] .companion .waits{display:flex;align-items:center;gap:16px;margin:20px 0 6px;padding:0 4px;font-size:18px;line-height:1.45;color:${BRIGHT}}
[data-menu] .companion .waits::before{content:'';flex:none;width:14px;height:14px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%);background:${LILAC};animation:menu-breathe 1.6s ease-in-out infinite}
[data-menu] .companion .lost{margin-top:14px;padding:0 4px;font-size:16px;line-height:1.5;color:${BAD}}
[data-menu] .pad-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(268px,1fr));gap:9px 22px;padding:4px}
[data-menu] .pad-keys>div{display:grid;grid-template-columns:78px minmax(0,1fr);gap:12px;align-items:center;font-size:15px;line-height:1.3;color:${INK}}
[data-menu] .pad-keys kbd{justify-self:end;font-size:13px;height:25px}`;

/** The settings' leaf, whose pictures are larger, and the controls: a line for each act, its key and its button in two columns. */
const SETTINGS = `
[data-menu] .sanctuary-split.shown{--art:${high(95, 418, 266, 98)}}
[data-menu] .sanctuary-split.tall{--art:${high(100, 390, 330)}}
[data-menu] .sample{font-size:calc(max(13px,min(19px,var(--art,232px)*.095))*var(--caption,1))}
[data-menu] .sanctuary-split.beasts{grid-template-columns:minmax(0,1fr) minmax(0,2.16fr);gap:26px}
[data-menu] .beasts>.sanctuary-inspector.beside{gap:26px}
[data-menu] .beasts>.sanctuary-inspector.beside>.art{flex-basis:51%}
[data-menu] .beasts>.sanctuary-inspector.beside>.says{padding-top:46px}
[data-menu] .caution{margin:2px 16px 8px 34px;color:${BRASS}}
[data-menu] .binds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 24px}
[data-menu] .bind-head{padding:0 6px 7px 30px;margin-bottom:4px;color:${LILAC};background:linear-gradient(90deg,transparent,${ACCENT}66 14%,transparent) 0 100%/100% 1px no-repeat}
[data-menu] .bind{display:grid;grid-template-columns:minmax(0,1fr) minmax(66px,auto) 76px;align-items:center;gap:0 5px}
[data-menu] button.bind,[data-menu] .bind.fixed{min-height:36px;box-sizing:border-box;padding:3px 6px 3px 30px;font-size:15.5px;line-height:1.18}
[data-menu] button.bind::before{left:11px}
[data-menu] .bind.fixed{color:${DIM}}
[data-menu] .bind kbd{justify-self:center;font-size:13px;min-width:30px;height:25px}
[data-menu] .bind.fixed kbd{opacity:.72}
[data-menu] .bind .way{justify-self:center;max-width:104px;text-align:center;font-size:13px;line-height:1.18;color:${DIM}}
[data-menu] .bind.waits{color:${BRIGHT}}
[data-menu] .bind.waits kbd:not(.pad){color:#0b0a10;background:${LILAC};box-shadow:0 0 18px ${ACCENT};animation:menu-breathe 1.4s ease-in-out infinite}
[data-menu] .bind-tools{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-top:10px;padding:10px 6px 0 30px;background:linear-gradient(90deg,transparent,${ACCENT}44 10%,transparent) 0 0/100% 1px no-repeat}
[data-menu] .bind-tools button.toggle{width:auto;padding:5px 8px 5px 24px;font-size:15px}
[data-menu] .bind-tools button.toggle::before{left:6px}
[data-menu] .bind-tools .fine{flex:1 1 170px;text-align:right;line-height:1.3}`;

/** Under reduced motion nothing turns or glides: the game's own switch (ui/menuFx.ts says it on the page), or the system's until that is read. */
const QUIET = `.sanctuary-astrolabe .astro-spin,X .sanctuary-astrolabe .astro-spin-rev,X button .new-dot::before{animation:none}X button,X button::before,X .glide,X .seg i::after{transition:none}X .sayings.come .say,X .talk-sheet:not(.still){animation:say-fade .3s ease-out backwards}X .say .mine::after{-webkit-mask:none;mask:none;opacity:var(--ink)}`; // (an answer held is not inked in: it only grows brighter)
const STILL = [
  QUIET.replace(/X |^/g, '[data-motion=still] [data-menu] '),
  `@media (prefers-reduced-motion:reduce){${QUIET.replace(/X |^/g, 'html:not([data-motion=full]) [data-menu] ')}}`,
];

/** A dark for words in a corner of a picture: whole behind them, and let go by degrees on the two sides that face the picture. */
const CORNER = (across: string, along: string): string => {
  const go = '#000 50%,#000d 63%,#0009 76%,#0004 89%,transparent';
  const mask = `linear-gradient(${across},${go}),linear-gradient(${along},${go})`;
  return `background:#06050af4;-webkit-mask:${mask};-webkit-mask-composite:source-in;mask:${mask};mask-composite:intersect`;
};

/** The map: words and keys over the chart itself, each in a dark that thins to nothing (ui/mapChrome.ts, mapRealms.ts). */
const CHART = `
[data-menu] .chart{pointer-events:none;container:chart / size}
[data-menu] .chart-head{position:absolute;left:0;top:0;box-sizing:border-box;min-width:560px;max-width:100%;padding:26px 210px 66px 40px}
[data-menu] .chart-head::before{content:'';position:absolute;z-index:-1;inset:0;${CORNER('90deg', '180deg')}}
[data-menu] .chart-head h1{margin:0;font:400 min(36px,calc(3.85vw/var(--ui,1)))/1.1 ${DISPLAY};letter-spacing:1.7px;color:${BRIGHT};text-shadow:0 2px 6px #000,0 0 30px ${ACCENT}3a}
[data-menu] .chart-head .count{margin-top:6px;font-size:15.5px;color:${BRASS}}
[data-menu] .realms{pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;gap:2px 4px;width:max-content;max-width:100%;margin:13px 0 0;left:-4px;position:relative;user-select:none}
[data-menu] .realm{position:relative;padding:5px 13px 8px;font-size:15.5px;letter-spacing:.3px;color:${DIM};cursor:pointer;text-shadow:0 1px 3px #000;transition:color .15s}
[data-menu] .realm:hover{color:${BRIGHT}}
[data-menu] .realm.on{${STRONG};color:${BRIGHT};cursor:default}
[data-menu] .realm.on::after{content:'';position:absolute;left:4px;right:4px;bottom:1px;height:2px;background:linear-gradient(90deg,transparent,${LILAC} 22%,${LILAC} 78%,transparent);box-shadow:0 0 12px ${ACCENT}}
[data-menu] .chart-card{position:absolute;z-index:3;right:44px;top:132px;width:316px;text-align:center;opacity:0;transform:translateY(8px);transition:opacity .22s ease,transform .3s ${EASE}}
[data-menu] .chart-card.on{opacity:1;transform:none}
[data-menu] .chart-card.left{right:auto;left:40px;top:178px}
[data-menu] .chart:has(.chart-key.open) .chart-card.left{left:auto;right:44px;top:446px}
[data-menu] .chart:has(.chart-key.open) .chart-card.left .view{display:none}
[data-menu] .chart:has(.chart-key.open) .chart-card.left::before{inset:-26px -50px -30px}
[data-menu] .chart-card::before{content:'';position:absolute;z-index:-1;inset:-70px -92px -76px;background:radial-gradient(closest-side,#06050afa 48%,#06050ae0 64%,#06050a70 83%,transparent)}
[data-menu] .chart-card .view{height:196px;background-position:50% 45%;background-size:cover;-webkit-mask:radial-gradient(closest-side,#000 56%,transparent);mask:radial-gradient(closest-side,#000 56%,transparent)}
[data-menu] .chart-card .name{margin-top:-14px;position:relative;font:400 26px/1.15 ${DISPLAY};letter-spacing:1px;color:${BRIGHT};text-shadow:0 2px 6px #000,0 0 14px #000;text-wrap:balance}
[data-menu] .chart-card .go{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:5px 9px;margin-top:9px;font-size:16px;color:${INK}}
[data-menu] .chart-card .go .or{font-size:14px;font-style:italic;color:${DIM}}
[data-menu] .chart-card .go.barred{color:${BAD}}
[data-menu] .chart-foot{position:absolute;left:0;right:0;bottom:0}
[data-menu] .chart-key{position:relative;z-index:2;width:max-content;user-select:none}
[data-menu] .chart-key .rows{display:none;pointer-events:auto;position:relative;z-index:2;grid-auto-flow:column;grid-template-rows:repeat(6,auto);gap:1px 22px;padding:0 70px 8px 34px}
[data-menu] .chart-key.open .rows{display:grid}
[data-menu] .chart-key::before{content:'';position:absolute;z-index:1;left:0;right:-190px;top:-110px;bottom:-60px;opacity:0;transition:opacity .2s ease;${CORNER('90deg', '0deg')}}
[data-menu] .chart-key.open::before{opacity:1}
[data-menu] .chart-key .row{display:flex;align-items:center;gap:10px;min-height:30px;padding:0 8px;font-size:15px;line-height:1.2;color:${INK}}
[data-menu] .chart-key .row:hover{color:${BRIGHT};background:linear-gradient(90deg,${ACCENT}2e,transparent)}
[data-menu] .chart-key .row canvas{flex:none;width:28px;height:28px}
[data-menu] .chart-key .row .note{max-width:210px;margin:1px 0 4px;font-size:13px;line-height:1.25;font-style:italic;color:${DIM}}
[data-menu] .chart-key .tip{position:absolute;z-index:3;left:calc(100% - 34px);width:max-content;max-width:290px;transform:translateY(-50%);padding:14px 26px;font-size:15px;line-height:1.4;font-style:italic;color:${INK};background:radial-gradient(closest-side,#06050af5 60%,#06050ab8 82%,transparent);opacity:0;transition:opacity .15s}
[data-menu] .chart-key .tip.on{opacity:1}
[data-menu] .chart-key .tab{position:relative;z-index:2;pointer-events:auto;display:inline-flex;align-items:center;gap:10px;margin:8px 0 0 38px;padding:4px 10px 4px 4px;font-size:15px;color:${INK};cursor:pointer;text-shadow:0 1px 3px #000,0 0 10px #000}
[data-menu] .chart-key .tab::before{content:'';position:absolute;z-index:-1;inset:-22px -44px -16px -50px;pointer-events:none;background:radial-gradient(closest-side,#06050af2 38%,#06050aa8 66%,transparent)}
[data-menu] .chart-key .tab:hover{color:${BRIGHT}}
[data-menu] .chart-hints{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:6px 22px;padding:12px 30px 14px}
[data-menu] .chart-hints::before{content:'';position:absolute;inset:-38px 0 0;background:linear-gradient(0deg,#06050af7 24%,#06050ab8 54%,transparent)}
[data-menu] .chart-word{position:absolute;z-index:3;left:50%;bottom:min(100% + 8px,100cqh - 62px);transform:translateX(-50%);width:max-content;max-width:90%;padding:12px 40px;text-align:center;font-size:15.5px;letter-spacing:1.6px;color:${BRIGHT};text-shadow:0 1px 3px #000,0 0 10px #000;opacity:0;transition:opacity .2s ease}
[data-menu] .chart-word::before{content:'';position:absolute;z-index:-1;inset:-10px -50px;background:radial-gradient(closest-side,#06050af2 46%,#06050aa8 70%,transparent)}
[data-menu] .chart-word.on{opacity:1}
[data-menu] .hint-item{position:relative;z-index:2;display:flex;align-items:center;gap:4px;font-size:14.5px;color:${INK};text-shadow:0 1px 3px #000}
[data-menu] .hint-item kbd,[data-menu] .realms kbd{min-width:22px;height:22px;padding:0 6px 1px;font-size:13px}
[data-menu] .hint-item span{margin-left:3px}
@container chart (max-height:620px){[data-menu] .chart-key .row .note{display:none}[data-menu] .chart-key::before{right:-90px;top:-60px}[data-menu] .chart-card{top:118px;right:30px;width:244px}[data-menu] .chart-card::before{inset:-34px -40px -30px}[data-menu] .chart-card .view{height:96px}[data-menu] .chart-card .name{margin-top:-10px;font-size:21px}[data-menu] .chart-card .go{margin-top:5px;font-size:15px}[data-menu] .chart-card.left{left:34px;top:164px}[data-menu] .chart:has(.chart-key.open) .chart-card.left{right:30px;top:282px}}
@container chart (max-width:740px){[data-menu] .chart-head{min-width:0;padding-right:112px}[data-menu] .realm{padding-left:9px;padding-right:9px}}
@container chart (max-height:500px){[data-menu] .chart-head{padding-top:18px}[data-menu] .chart:has(.chart-key.open) .realms{display:none}}
@container chart (max-height:440px){[data-menu] .chart:has(.chart-key.open)>:not(.chart-foot){visibility:hidden}}`;

/** Where to rise, the endings and the last page of a run: words on the dark, with little about them. */
const PARTINGS = `
[data-menu] .rises{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px}
[data-menu] .rises+.fine{margin-top:6px}
[data-menu] button.rise{display:flex;align-items:center;gap:14px;padding:7px 14px 7px 8px;font-size:17.5px;white-space:normal}
[data-menu] button.rise::before{display:none}
[data-menu] button.rise::after{content:'';position:absolute;z-index:-1;inset:-10px -18px;opacity:0;transition:opacity .2s ease;background:radial-gradient(closest-side,${ACCENT}3d,${ACCENT}1c 60%,transparent)}
[data-menu] button.rise:focus-visible::after{opacity:1}
[data-menu] button.rise:focus-visible,[data-menu] button.rise:hover{background:none;box-shadow:none}
[data-menu] .rise .light{flex:none;width:98px;height:65px;display:flex;align-items:center;justify-content:center;font-size:44px;color:${ACCENT};background-size:cover;background-position:50% 45%;-webkit-mask:radial-gradient(closest-side,#000 62%,transparent);mask:radial-gradient(closest-side,#000 62%,transparent);opacity:.72;transition:opacity .2s ease}
[data-menu] .rise .light.flame{color:#f0b35c;text-shadow:0 0 22px #e88a2c}
[data-menu] .rise:focus-visible .light,[data-menu] .rise:hover .light{opacity:1}
[data-menu] .rise .words{flex:1;min-width:0;text-align:left}
[data-menu] .emblem{text-align:center;font-size:62px;line-height:1.1;color:${BRASS};text-shadow:0 0 34px ${BRASS}66}
[data-menu] .closing{max-width:640px;margin:20px auto 0;text-align:center;font:19px/1.72 ${PERIOD};color:${INK};text-wrap:balance}
[data-menu] .closing div{margin:0 0 12px}
[data-menu] .go-on{width:230px;margin:20px auto 0}
[data-menu] .fates{max-width:760px;margin:16px auto 0;display:flex;flex-direction:column;gap:13px}
[data-menu] .fate{display:flex;align-items:center;gap:20px;font-size:17px;line-height:1.55;color:${INK};text-wrap:pretty}
[data-menu] .fate .icon{flex:none;width:64px;height:64px}
[data-menu] .fate .mark{flex:none;width:64px;text-align:center;font-size:30px}
[data-menu] .asked{max-width:600px;margin:14px auto 20px;display:flex;flex-direction:column;gap:10px}
[data-menu] .asked .warn{color:${BAD}}
[data-menu] .reckoning{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:52px;margin-top:20px;align-items:start}
[data-menu] .next button{padding:11px 16px 12px 34px;font-size:18px}
[data-menu] .run .facts{font-size:16.5px;gap:8px 24px;grid-template-columns:minmax(0,1fr) auto;margin-top:18px}
[data-menu] .run .facts b{text-align:right}`;

/** Someone speaking, over the world; and a page read: a letter on its burnt paper, a tome in its open book (ui/dialogue.ts). */
const TALK = `
[data-menu] .talk-shade{position:absolute;z-index:-1;inset:-74px -150px -58px;pointer-events:none}
[data-menu] .talk-name{font:400 27px/1.1 ${DISPLAY};letter-spacing:1.1px;color:${BRIGHT};text-shadow:0 2px 5px #000,0 0 16px #000,0 0 30px ${ACCENT}44}
[data-menu] .talk-title{margin-top:3px;font-size:15px;color:${BRASS};text-shadow:0 1px 3px #000,0 0 9px #000}
[data-menu] .talk-line{margin:12px -8px 0;padding:2px 8px;min-height:3.1em;line-height:1.56;color:${BRIGHT};background:var(--caption-bg,transparent);border-radius:2px;text-shadow:0 0 9px #000,0 0 3px #000,0 1px 2px #000}
[data-menu] .talk-foot{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
[data-menu] .talk-count{font-size:14px;color:#c0b7a7;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 1px 3px #000,0 0 9px #000}
[data-menu] button.act{display:inline-flex;align-items:center;gap:10px;font-size:17px}
[data-menu] button.act kbd{order:-1}
[data-menu]>button.act{display:flex;width:max-content;margin:18px 0 0 auto}
[data-menu] .page-kind{font-size:14.5px;font-style:italic;color:#a89a7c}
[data-menu] .page-name{margin:2px 0 14px;font:400 28px/1.14 ${DISPLAY};letter-spacing:.8px;color:#efe5cc;text-shadow:0 1px 2px #000,0 0 18px #0009;text-wrap:balance}
[data-menu] .page-text{font-family:${PERIOD};line-height:1.6;color:#dccfb2;text-wrap:pretty}
[data-menu] .page-text p{margin:0 0 .72em}
[data-menu] .page-text p:last-child{margin-bottom:0}
[data-menu] .page-text.initial p:first-child::first-letter{float:left;font:400 3.1em/.8 ${DISPLAY};color:${BRASS};padding:.1em .15em 0 0}`;

/** The violet the ink of an answer runs in: the haunt's, as bright as print has to be. */
const WET = '#d6c6ff';
/** The grain of a sheet of paper, drawn by the browser itself. */
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.035 .5' numOctaves='3' seed='7'/%3E%3CfeColorMatrix values='0 0 0 0 .2 0 0 0 0 .14 0 0 0 0 .08 0 0 0 .55 -.14'/%3E%3C/filter%3E%3Crect width='220' height='160' filter='url(%23g)'/%3E%3C/svg%3E")`;
/**
 * What the investigator can say, below what was said to him, and what nobody speaks (2026-12-28; ui/replies.ts, ui/dialogue.ts): his own words are
 * slanted, in the type of the world's print. An answer that is held is inked in from the left (`--ink`, 0 to 1), and draws back when it is let go;
 * a sheet held up is a leaf of dim paper with a hand's writing on it. `--fit` sets a talk smaller where it would not fit its window.
 */
const SAYS = `
@property --ink{syntax:'<number>';inherits:true;initial-value:0}
@keyframes say-in{from{opacity:0;filter:blur(3px);letter-spacing:.045em}}
@keyframes say-fade{from{opacity:0}}
@keyframes sheet-up{from{opacity:0;transform:translateY(16px) rotate(-3.4deg)}}
[data-menu]:has(>.sayings){bottom:7%!important}
[data-menu]:has(>.sayings)>.talk-line{min-height:0}
[data-menu] .talk-shade.near{inset:-34px 170px -64px -230px}
[data-menu] .talk-name.mute,[data-menu] .talk-title.mute{opacity:.68}
[data-menu] .talk-line.seen{font-family:${PERIOD};font-style:italic;line-height:1.5;color:#e2d9c6}
[data-menu] .sayings{position:relative;margin:12px -8px 0;font-size:calc(1em * var(--fit,1))}
[data-menu] .sayings>.glide{background:radial-gradient(ellipse 46% 50% at 20% 50%,${ACCENT}4d,${ACCENT}24 50%,transparent 100%);-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%);mask-image:linear-gradient(90deg,transparent,#000 9%)}
[data-menu] .say{position:relative;z-index:1;display:flex;align-items:baseline;padding:4px 14px 5px 4px;outline:none;font:italic 400 1em/1.36 ${PERIOD};color:#c3bbac;text-shadow:0 0 9px #000,0 0 3px #000,0 1px 2px #000;transition:color .16s ease;--ink:0}
[data-menu] .sayings.come .say{animation:say-in .62s ease-out calc(var(--k)*75ms + 90ms) backwards}
[data-menu] .say.spent{color:#9c9486}
[data-menu] .say.on{color:${BRIGHT}}
[data-menu] .say.on.spent{color:#d6cebf}
[data-menu] .say .by{flex:none;display:flex;align-items:baseline;justify-content:center;width:28px;margin-right:10px;font-style:normal}
[data-menu] .say .by i{font:400 max(13px,calc(13px*var(--caption,1)*var(--fit,1)))/1 ${SERIF};font-variant-numeric:lining-nums tabular-nums;color:#999183}
[data-menu] .say .by kbd{display:none;min-width:24px;height:23px;padding:0 6px 1px;font-size:13px}
[data-menu] .say.on .by kbd{display:inline-flex}
[data-menu] .say.on .by i{display:none}
[data-menu] .say .mine{position:relative;min-width:0;text-wrap:pretty;background:var(--caption-bg,transparent);border-radius:2px}
[data-menu] .say .mine::after{content:attr(data-say);position:absolute;inset:0;color:${WET};text-shadow:0 0 14px ${ACCENT},0 0 3px #000;-webkit-mask:linear-gradient(90deg,#000 calc(var(--ink)*118% - 18%),transparent calc(var(--ink)*118%)) -20px -8px/calc(100% + 40px) calc(100% + 16px) no-repeat;mask:linear-gradient(90deg,#000 calc(var(--ink)*118% - 18%),transparent calc(var(--ink)*118%)) -20px -8px/calc(100% + 40px) calc(100% + 16px) no-repeat;mask-clip:no-clip;pointer-events:none;text-wrap:pretty}
[data-menu] .say:not(.runs){transition:color .16s ease,--ink .42s cubic-bezier(.3,.1,.3,1)}
[data-menu] .say .tapped{flex:none;margin-left:14px;font-size:max(14px,calc(14.5px*var(--caption,1)*var(--fit,1)));letter-spacing:.3px;color:color-mix(in srgb,${LILAC} 62%,${BRIGHT});visibility:hidden;opacity:0;transition:opacity .3s ease,visibility 0s .3s}
[data-menu] .say.told .tapped{visibility:visible;opacity:1;transition:opacity .1s ease}
[data-menu] .say .tapped b{font-weight:400}
[data-menu] .say .tapped .more,[data-menu] .say.again .tapped .once{display:none}
[data-menu] .say.again .tapped .more{display:inline}
[data-menu] .talk-note{margin-top:4px;line-height:1.2;color:${BRASS};text-shadow:0 1px 3px #000,0 0 9px #000;animation:say-fade 1.5s ease-out .45s backwards}
[data-menu] .talk-note.still{animation:none}
[data-menu] .talk-sheet{width:fit-content;max-width:100%;margin:14px 0 4px;transform:rotate(-1.1deg);transform-origin:20% 60%;filter:drop-shadow(0 1px 1px #000a) drop-shadow(0 9px 18px #000b);animation:sheet-up .52s cubic-bezier(.16,.84,.3,1) backwards}
[data-menu] .talk-sheet.still{animation:none}
[data-menu] .talk-sheet .written{box-sizing:border-box;width:fit-content;max-width:min(calc(600px*clamp(1,var(--caption,1),1.4)),100%);margin:0;padding:15px 30px 17px 26px;line-height:1.24;text-wrap:balance;color:#211b22;background:${GRAIN},linear-gradient(96deg,#0000 49.6%,#3b2f2226 50%,#fff2 50.3%,#0000 51%),radial-gradient(ellipse at 38% 30%,#c6b896,#ab9c7b 62%,#8a7c60);box-shadow:inset 0 0 24px #5a462b70;clip-path:polygon(0 1px,9% 0,21% 1.5px,38% .5px,52% 1.5px,69% 0,84% 1px,calc(100% - 1px) .5px,100% 22%,calc(100% - 1.5px) 47%,calc(100% - .5px) 71%,calc(100% - 2px) calc(100% - 1px),87% 100%,71% calc(100% - 1.5px),55% 100%,36% calc(100% - 1px),18% 100%,1.5px calc(100% - 1.5px),0 78%,1.5px 51%,.5px 24%)}
[data-menu] .talk-sheet u{text-decoration:underline;text-decoration-thickness:.075em;text-underline-offset:.14em;text-decoration-skip-ink:none}
[data-menu] .page-text.by-hand{line-height:1.32}
[data-menu] .leaf.by-hand{line-height:1.34}
[data-menu] .leaf.by-hand p:first-child::first-letter{float:none;font:inherit;color:inherit;padding:0}
[data-menu][data-brief=line]>.talk-line{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
[data-menu][data-brief=line]>.talk-title,[data-menu][data-brief=bare]>:is(.talk-title,.talk-line,.talk-sheet,.talk-note){display:none}`;

/** The page Ways Out of the journal (ui/waysOut.ts). */
const NOTEBOOK = waysCss() + bookCss();

/** The developer console (ui/developerConsole.ts). */
const CONSOLE = `
[data-menu] .command{box-sizing:border-box;width:100%;margin-top:14px;padding:10px 14px;border:0;outline:none;color:${BRIGHT};caret-color:${LILAC};font:16px ui-monospace,Consolas,Menlo,monospace;background:linear-gradient(90deg,${LILAC}88,transparent) 0 100%/100% 1px no-repeat,linear-gradient(90deg,${ACCENT}26,transparent 80%)}
[data-menu] .command:focus{background:linear-gradient(90deg,${LILAC},transparent) 0 100%/100% 1px no-repeat,linear-gradient(90deg,${ACCENT}40,transparent 80%)}
[data-menu] .command::placeholder{color:${DIM};opacity:1}
[data-menu] .answer{margin:12px 14px 14px;color:${LILAC};font:14px/1.5 ui-monospace,Consolas,Menlo,monospace;white-space:pre-wrap}
[data-menu] .commands{padding-bottom:22px;-webkit-mask-image:linear-gradient(#000 calc(100% - 34px),transparent);mask-image:linear-gradient(#000 calc(100% - 34px),transparent)}
[data-menu] .commands+button{margin-top:10px}
[data-menu] .commands button{padding-top:6px;padding-bottom:7px;font-size:16px}`;

/** By the room a panel has, whatever the window: a large UI scale leaves as little as a small screen does. The least there is, a window 540 tall with the largest text, is 640 by 360: words stay, pictures go. */
const NARROW = `
@container menu (max-width:1040px){[data-menu] .binds{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container menu (max-width:980px){[data-menu] .tiles{grid-template-columns:repeat(3,minmax(0,1fr))}[data-menu] .fates{gap:10px}[data-menu] .fate{gap:14px;font-size:16px;line-height:1.45}[data-menu] .fate .icon{width:50px;height:50px}[data-menu] .fate .mark{width:50px}[data-menu] .purse:has(>span:nth-child(4)) .mark~.what{display:none}[data-menu] .purse{column-gap:22px}[data-menu] .sanctuary-split.beasts{grid-template-columns:minmax(0,1.2fr) minmax(0,2fr);gap:18px}[data-menu] label{grid-template-columns:minmax(0,1.36fr) minmax(70px,1fr) 62px;gap:12px}[data-menu] .stats.two{grid-template-columns:auto auto;gap:10px 12px}[data-menu] .stats.two .line{gap:0 6px;font-size:13px}[data-menu] .stats.two .line b{font-size:15px}[data-menu] .sanctuary-inspector.beside{gap:16px}[data-menu] .sanctuary-inspector.beside>.art{flex-basis:33%}[data-menu] .sanctuary-split:has(>.beside)>.sanctuary-astrolabe{right:67%}[data-menu] .beasts>.sanctuary-inspector.beside>.art{flex-basis:43%}[data-menu] .sanctuary-inspector .note,[data-menu] .quote{line-height:1.46}[data-menu] .pause-stage{grid-template-columns:minmax(280px,360px) minmax(280px,340px);justify-content:space-between}[data-menu] .pause-figure{display:none}[data-menu] .crown h1{font-size:29px}[data-menu] .crown{min-height:0;margin-bottom:10px}[data-menu]{--widest:180px}[data-menu] .sanctuary-split{gap:26px}[data-menu] .sanctuary-inspector h2{font-size:24px}[data-menu] .sanctuary-inspector.beside h2{font-size:21px;letter-spacing:.5px}[data-menu] button.tab{padding:5px 10px 8px;font-size:15px}[data-menu] button.pictured{gap:9px}[data-menu] button .mark{width:22px}[data-menu] button .gap{word-spacing:2px}[data-menu] button .icon.view{width:62px;height:35px}[data-menu] button.pictured.priced .cost{margin-left:5px;font-size:14.5px}}
@container menu (max-height:700px){[data-menu] .pause-stage{padding-top:14px;padding-bottom:14px}[data-menu] .pause-ledger .stats{margin-top:14px}[data-menu] .pause-figures{gap:8px 18px;margin-top:15px}[data-menu] .pause-held{margin-top:12px;padding-top:9px}[data-menu] .pause-held>div{min-height:27px}[data-menu] .pause-held .icon{width:46px!important}[data-menu]:has(>.rises)>.crown,[data-menu] .rises+.fine{display:none}}
@container menu (max-height:610px){[data-menu] .pause-held{display:none}}
@container menu (max-height:560px){[data-menu] .sample{font-size:calc(max(13px,var(--art)*.135)*var(--caption,1))}[data-menu] .sample .rest{display:none}[data-menu] .slot .view{aspect-ratio:16/5;margin-bottom:0}[data-menu] button.slot{padding:2px 6px 12px}[data-menu] .slot.empty .view{font-size:44px}[data-menu] .card .name{font-size:19px}[data-menu] .slot .name{font-size:17px;letter-spacing:.2px}[data-menu] .depths button.card{padding:8px 10px 6px;gap:3px}[data-menu] .depths button.card .mark{font-size:34px}[data-menu] .depths button.card .name{font-size:21px;margin-top:2px}[data-menu] .asked{max-width:700px;margin:8px auto 10px;gap:7px;font-size:15px}[data-menu] .asked>*{font-size:15px;line-height:1.42}[data-menu] .rise .light{display:none}[data-menu] button.rise{padding:6px 14px;font-size:17px}[data-menu] .rises{margin-top:4px}[data-menu]:has(>.rises)>.prose{margin-bottom:7px;line-height:1.48}[data-menu] .run .facts{gap:4px 24px;margin-top:10px;font-size:15.5px}[data-menu] .run .emblem{font-size:42px}[data-menu] .reckoning{margin-top:10px}[data-menu] .next button{padding-top:7px;padding-bottom:8px}[data-menu] .pause-rail .gap{height:7px}[data-menu] .pause-left .crown h1{font-size:32px}[data-menu] .pause-rail button{padding-top:4px;padding-bottom:4px}}
@container menu (max-height:500px){[data-menu] .pause-ledger h2{font-size:24px}[data-menu] .pause-ledger .stats{margin-top:12px}[data-menu] .pause-figures{gap:6px 18px;margin-top:12px}[data-menu] .art{margin-bottom:8px}[data-menu] .sanctuary-inspector .note,[data-menu] .quote,[data-menu] .sanctuary-inspector .chips,[data-menu] .stats{margin-top:9px}[data-menu] .hint{min-height:1.45em}}
@container menu (max-width:740px){[data-menu] .companion{grid-template-columns:minmax(0,1fr)}[data-menu] .companion>.art{display:none}[data-menu] .binds{grid-template-columns:minmax(0,1fr)}[data-menu] .crown h1{font-size:25px}[data-menu] .sanctuary-split,[data-menu] .sanctuary-split.beasts{grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);gap:18px}[data-menu] .sanctuary-inspector .art,[data-menu] .sanctuary-split>.sanctuary-astrolabe{display:none}[data-menu] .found>.art{height:150px}[data-menu] .pause-stage{grid-template-columns:minmax(0,372px);justify-content:center}[data-menu] .pause-figure,[data-menu] .pause-ledger{display:none}[data-menu] button.tab{padding:5px 7px 8px;font-size:14px;letter-spacing:0}[data-menu] label{grid-template-columns:minmax(0,1fr) minmax(56px,26%) minmax(44px,max-content);gap:8px;padding-left:28px;padding-right:8px}[data-menu] .scroll:has(>label)>button{padding-left:28px;padding-right:8px}[data-menu] button.toggle{gap:10px}[data-menu] .seg{gap:12px}[data-menu] .reel{gap:3px}[data-menu] .reel .now{min-width:84px}}
@container menu (max-width:740px) and (min-height:521px){[data-menu] .rises,[data-menu] .reckoning,[data-menu] .found{grid-template-columns:minmax(0,1fr)}[data-menu] .found{gap:6px}[data-menu] .sanctuary-split,[data-menu] .sanctuary-split.beasts{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:10px}[data-menu] .sanctuary-inspector{max-height:42%}}
@container menu (max-width:740px) and (max-height:520px){[data-menu] .sanctuary-split:has(>.scroll>label){grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}[data-menu] .sanctuary-split button.pictured>.icon,[data-menu] .sanctuary-split button.pictured>.mark,[data-menu] .purse .mark~.what{display:none}[data-menu] .sanctuary-split button.pictured{min-height:34px;padding-left:28px}[data-menu] button.pictured.priced .cost{margin-left:4px}}
@container menu (max-height:440px){[data-menu]:has(>.rises)>.prose,[data-menu] .found>.art{display:none}[data-menu] .found{grid-template-columns:minmax(0,1fr)}[data-menu] .found .words>.prose,[data-menu] .found .words>.row-chips,[data-menu] .found .words>.fine{margin-top:5px;line-height:1.4}[data-menu] .found .does{margin-top:6px}[data-menu] .crown{margin-bottom:5px;padding-bottom:5px}[data-menu] .crown .kicker{display:none}[data-menu] .crown h1{font-size:23px}[data-menu] .sanctuary-inspector:not(.beside)>.art,[data-menu] .sanctuary-split:not(:has(>.beside))>.sanctuary-astrolabe{display:none}[data-menu] .sanctuary-inspector h2{font-size:20px}[data-menu] .foot{margin-top:5px;padding-top:5px}[data-menu] .hint{min-height:0;font-size:13px;line-height:1.35}[data-menu] .title-lines button{font-size:18px;padding-top:3px;padding-bottom:3px}[data-menu] .title-lines button.primary{font-size:22px;padding-bottom:6px;margin-bottom:0}[data-menu] .title-lines button.secondary{font-size:16px;padding-top:2px;padding-bottom:2px}[data-menu] .title-lines .gap{height:4px}[data-menu] .pause-left .crown h1{font-size:26px}[data-menu] .pause-rail .gap{height:3px}[data-menu] .pause-rail button{font-size:16.5px;padding-top:2px;padding-bottom:2px}[data-menu] .pause-rail button.primary{font-size:20px}[data-menu] .pause-rail button.secondary{font-size:15px;padding-top:2px;padding-bottom:2px}[data-menu] button.rise{padding:4px 10px;font-size:15.5px}[data-menu] .rise .words .sub{font-size:13px;line-height:1.35}[data-menu] .depths button.card .mark{display:none}[data-menu] .depths button.card .name{font-size:17.5px;letter-spacing:.2px}[data-menu] .depths button.card .sub{font-size:14px;line-height:1.4}
[data-menu] .emblem{font-size:44px}[data-menu] .closing{margin-top:8px;font-size:17px;line-height:1.6}[data-menu] .closing div{margin-bottom:8px}[data-menu] .go-on{margin-top:8px}[data-menu] .reckoning{margin-top:10px;gap:22px}[data-menu] .run .emblem{display:none}[data-menu] .run .facts{margin-top:0;gap:5px 18px;font-size:15px}[data-menu] .next .head{display:none}[data-menu] .next button{padding:2px 2px 3px 34px;font-size:16.5px}[data-menu] .next .sub{font-size:13.5px;line-height:1.3}[data-menu] .asked{margin:2px auto 5px;gap:4px}[data-menu] .asked .prose{font-size:14.5px;line-height:1.32}[data-menu] .asked+.pause{flex-direction:row;justify-content:center;gap:8px}[data-menu] .asked+.pause button{min-width:0;padding:6px 40px}[data-menu] .asked+.pause button::before{left:18px}[data-menu] .asked+.pause button::after{right:18px}[data-menu] .anew{padding:2px 4px}[data-menu] .anew .pause button{min-width:0;padding-left:44px;padding-right:44px}[data-menu] .anew .pause button::before{left:18px}[data-menu] .anew .pause button::after{right:18px}[data-menu] .anew .prose{padding-bottom:5px;line-height:1.38}[data-menu] .page-kind{display:none}[data-menu] .page-name{margin:0 0 6px;font-size:23px}[data-menu] .page-text{font-size:15.5px;line-height:1.42}[data-menu]>button.act{margin-top:8px}}
${STILL.join('\n')}`;

export const CSS = [TYPE, PURSE, ROWS, MIDDLE, TABS, CONTROLS, BODY, LEAF, ASTROLABE, PAUSED, TITLED, COMPANION, SETTINGS, CHART, PARTINGS, TALK, SAYS, NOTEBOOK, CONSOLE, NARROW].join('');

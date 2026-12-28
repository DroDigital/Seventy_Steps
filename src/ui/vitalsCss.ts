/**
 * Scoped stylesheet for the 1928 Lovecraftian occult vitals reliquary (Obsidian Veil):
 * sculpted cast-brass bezels, cylindrical smoked-glass speculars, baked procedural fluid & decay
 * textures, progressive low-vital degradation, synchronized arterial heartbeat, and subtle
 * tactile micro-animations with full `prefers-reduced-motion` support.
 */

import { GOLD } from './hudKit';
import { vitalsTextures } from './vitalsTextures';

function urlVar(dataUri: string, fallback: string): string {
  return dataUri ? `url("${dataUri}")` : fallback;
}

/** Builds the complete `.v-*` stylesheet using once-baked procedural data-URI textures. */
export function buildVitalsCss(): string {
  const tex = vitalsTextures();
  const fluidBg = urlVar(
    tex.fluid,
    'repeating-linear-gradient(104deg,rgba(255,244,226,0) 0,rgba(255,244,226,.12) 18px,rgba(0,0,0,.16) 36px,rgba(255,244,226,0) 64px)',
  );
  const corrBg = urlVar(
    tex.corrosion,
    'radial-gradient(ellipse at 70% 50%,rgba(28,8,16,.55),transparent 70%)',
  );
  const frostBg = urlVar(
    tex.frost,
    'linear-gradient(90deg,transparent,rgba(208,200,180,.18))',
  );
  const patinaBg = urlVar(tex.patina, 'none');

  return `
.v-cluster{position:absolute;left:15px;top:12px;width:292px}
.v-wrap{display:flex;align-items:flex-start;position:relative}
.v-clasp{width:46px;height:54px;flex:none;margin-right:-3px;z-index:3;filter:drop-shadow(0 1px 1px #000e) drop-shadow(0 3px 6px rgba(0,0,0,.84));transition:filter .4s ease}
.v-clasp-cracks{opacity:0;transition:opacity .55s ease}
.v-eye-ring{opacity:0;transform-origin:20px 27px;transition:opacity .5s ease}
.v-iris-wrap{transform-origin:20px 27px;transition:transform .35s ease}
.v-clasp[data-stress=wounded] .v-eye-ring{opacity:.28;animation:v-astrolabe 34s linear infinite}
.v-clasp[data-stress=fractured] .v-eye-ring{opacity:.52;animation:v-astrolabe 22s linear infinite}
.v-clasp[data-stress=fractured] .v-clasp-cracks{opacity:.48}
.v-clasp[data-stress=crit] .v-eye-ring{opacity:.72;animation:v-astrolabe 14s linear infinite}
.v-clasp[data-stress=crit] .v-clasp-cracks{opacity:.64}
.v-clasp[data-stress=eldritch] .v-eye-ring{opacity:.82;animation:v-astrolabe 10s linear infinite reverse}
.v-clasp[data-stress=eldritch] .v-clasp-cracks{opacity:.94}
.v-clasp[data-stress=eldritch] .v-iris-wrap{animation:v-gaze 5.4s ease-in-out infinite}
.v-clasp[data-stress=crit] .v-clasp-eye{animation:v-eye-pulse 1.25s ease-in-out infinite}

.v-bars{flex:1;min-width:0;display:flex;flex-direction:column;padding-top:8.5px}
.v-bezel{position:relative;padding:1px;box-sizing:border-box;background-image:${patinaBg},linear-gradient(180deg,#d8c38d 0%,${GOLD} 44%,#584828 100%);background-size:96px 16px,100% 100%;clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%);filter:drop-shadow(0 1px 0 rgba(0,0,0,.92)) drop-shadow(0 2px 5px rgba(0,0,0,.8));transition:filter .35s ease}
.v-bezel-hp{height:13px;width:238px;margin-bottom:2px}
.v-bezel-st{height:9px;width:206px;margin-bottom:3.5px}
.v-bezel-san{height:9px;width:186px}
.v-bezel::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:5;background:linear-gradient(90deg,rgba(12,9,5,.58) 0,transparent 10px,transparent calc(100% - 14px),rgba(232,212,158,.24) 100%)}

.v-vial{position:relative;height:100%;width:100%;background:linear-gradient(180deg,#05040a 0%,#0b0913 54%,#040308 100%);clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%);overflow:hidden;box-shadow:inset 0 1px 3px #000,inset 0 -1px 2px rgba(0,0,0,.82)}
.v-glass{position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(180deg,rgba(255,248,232,.34) 0,rgba(255,246,228,.12) 18%,rgba(255,246,228,.02) 42%,rgba(0,0,0,.18) 72%,rgba(0,0,0,.52) 100%)}
.v-trough-decay{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;background-repeat:repeat;transition:opacity .55s ease}
.v-trough-corr{background-image:${corrBg};background-size:144px 24px}
.v-trough-frost{background-image:${frostBg};background-size:128px 20px}

.v-ticks{position:absolute;inset:0;pointer-events:none;z-index:4;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(25% - 1px),rgba(224,210,176,.22) calc(25% - 1px),rgba(224,210,176,.22) 25%),repeating-linear-gradient(90deg,transparent 0,transparent calc(12.5% - 1px),rgba(224,210,176,.09) calc(12.5% - 1px),rgba(224,210,176,.09) 12.5%)}
.v-ticks-minor{position:absolute;left:0;right:0;top:0;height:3px;pointer-events:none;z-index:4;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(25% - 1px),rgba(10,8,6,.55) calc(25% - 1px),rgba(10,8,6,.55) 25%)}

.v-chip{position:absolute;left:0;top:0;height:100%;width:100%;z-index:1;transition:width 115ms linear}
.v-chip::after{content:'';position:absolute;right:0;top:0;bottom:0;width:1.5px;background:rgba(255,246,230,.55)}

.v-fill{position:relative;height:100%;width:100%;z-index:2;overflow:hidden;transition:width 90ms cubic-bezier(.22,.82,.26,1),filter .3s ease}
.v-fill::before{content:'';position:absolute;inset:0;background-image:${fluidBg};background-size:128px 100%;background-repeat:repeat-x;mix-blend-mode:soft-light;opacity:.58;animation:v-fluid 11.5s linear infinite}
.v-fill::after{content:'';position:absolute;right:0;top:0;bottom:0;width:6px;background:linear-gradient(90deg,transparent,rgba(255,246,228,.22) 48%,rgba(255,248,236,.88) 92%,rgba(255,252,244,.96) 100%);box-shadow:-2px 0 5px rgba(0,0,0,.35);opacity:.9}

/* Progressive Health states + arterial decay + eldritch bleed */
.v-hp-decay{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.v-hp-veins,.v-hp-veins-sh,.v-hp-bleed{opacity:0;transition:opacity .5s ease}
.v-bezel-hp[data-hp=wounded]{background-image:${patinaBg},linear-gradient(180deg,#c88b6b 0%,#864b3a 48%,#432119 100%)}
.v-bezel-hp[data-hp=wounded] .v-vial{background:linear-gradient(180deg,#110608 0%,#15080b 55%,#070305 100%)}
.v-bezel-hp[data-hp=wounded] .v-trough-corr{opacity:.38}
.v-bezel-hp[data-hp=wounded] .v-hp-veins,.v-bezel-hp[data-hp=wounded] .v-hp-veins-sh{opacity:.34}
.v-bezel-hp[data-hp=wounded] .v-fill::before{animation-duration:7.2s;opacity:.72}

.v-bezel-hp[data-hp=critical]{background-image:${patinaBg},linear-gradient(180deg,#e4836c 0%,#a93b2e 48%,#551a14 100%);animation:v-beat 1.24s ease-in-out infinite}
.v-bezel-hp[data-hp=critical] .v-vial{background:linear-gradient(180deg,#180608 0%,#1d080a 54%,#090304 100%)}
.v-bezel-hp[data-hp=critical] .v-trough-corr{opacity:.72;animation:v-seep 14s linear infinite}
.v-bezel-hp[data-hp=critical] .v-hp-veins,.v-bezel-hp[data-hp=critical] .v-hp-veins-sh{opacity:.82}
.v-bezel-hp[data-hp=critical] .v-fill::before{animation-duration:3.8s;opacity:.92}
.v-bezel-hp[data-hp=critical] .v-fill::after{width:8px;background:linear-gradient(90deg,transparent,rgba(255,196,174,.38) 45%,#ffe8dc 100%)}

.v-bezel-hp[data-bleed='1'] .v-hp-bleed{opacity:.9;animation:v-bleed-pulse 1.9s ease-in-out infinite}
.v-bezel-hp[data-bleed='1'] .v-trough-corr{opacity:.62}
.v-bezel-hp[data-bleed='1']:not([data-hp=critical]){filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 6px rgba(176,74,130,.58))}
.v-bezel-hp[data-hp=critical][data-bleed='1']{animation-name:v-beat-bleed}
.v-bezel-hp[data-hit='1'] .v-fill::after{opacity:1;filter:brightness(1.35)}
/* 2026-12-28: wounds close in the lantern's light (oil of olibanum): a rose light runs up the vial, as the mind's gold does in a lamp's */
.v-bezel-hp[data-healing='1'] .v-fill::before{background-image:${fluidBg},linear-gradient(90deg,transparent,rgba(255,206,178,.5) 50%,transparent);background-size:128px 100%,140px 100%;mix-blend-mode:screen;opacity:.9;animation:v-mend 3.4s linear infinite}
.v-bezel-hp[data-healing='1']:not([data-hp=critical]):not([data-bleed='1']){filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 6px rgba(255,178,140,.42))}

/* Progressive Stamina states + smoky exhaustion */
.v-bezel-st[data-st=winded] .v-fill{filter:saturate(.62) brightness(.93)}
.v-bezel-st[data-st=winded] .v-fill::before{animation-duration:16s;opacity:.34}
.v-bezel-st[data-st=winded] .v-trough-frost{opacity:.42}
.v-bezel-st[data-st=spent]{background-image:${patinaBg},linear-gradient(180deg,#9b8b68 0%,#63563c 48%,#342c1d 100%);animation:v-breath 1.45s ease-in-out infinite}
.v-bezel-st[data-st=spent] .v-fill{filter:saturate(.32) brightness(.84)}
.v-bezel-st[data-st=spent] .v-fill::before{animation-duration:22s;opacity:.22}
.v-bezel-st[data-st=spent] .v-trough-frost{opacity:.85}

/* Progressive Sanity states + 3-stage fractured curved glass + lamplight mending */
.v-cracks{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.v-cracks g{opacity:0;transition:opacity .55s ease,filter .35s ease}
.v-bezel-san[data-mind=uneasy]{background-image:${patinaBg},linear-gradient(180deg,#b4b8de 0%,#777ea8 48%,#3f4360 100%)}
.v-bezel-san[data-mind=uneasy] .v-ck-a{opacity:.58}
.v-bezel-san[data-mind=uneasy] .v-trough-corr{opacity:.24}
.v-bezel-san[data-mind=uneasy] .v-fill::before{animation-duration:8.4s}

.v-bezel-san[data-mind=fractured]{background-image:${patinaBg},linear-gradient(180deg,#c89ce8 0%,#8354ab 48%,#472863 100%);filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 6px rgba(156,102,194,.46))}
.v-bezel-san[data-mind=fractured] .v-vial{background:linear-gradient(180deg,#110718 0%,#160a1f 55%,#06030a 100%)}
.v-bezel-san[data-mind=fractured] .v-ck-a{opacity:.82}
.v-bezel-san[data-mind=fractured] .v-ck-b{opacity:.84}
.v-bezel-san[data-mind=fractured] .v-trough-corr{opacity:.56}
.v-bezel-san[data-mind=fractured] .v-fill::before{animation-duration:5.2s;opacity:.82}

.v-bezel-san[data-mind=unmoored]{background-image:${patinaBg},linear-gradient(180deg,#e688b8 0%,#a43d72 48%,#571c3c 100%);filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 8px rgba(206,82,150,.64));animation:v-tremor 3.2s ease-in-out infinite}
.v-bezel-san[data-mind=unmoored] .v-vial{background:linear-gradient(180deg,#180611 0%,#1f0916 55%,#090307 100%)}
.v-bezel-san[data-mind=unmoored] .v-ck-a,.v-bezel-san[data-mind=unmoored] .v-ck-b,.v-bezel-san[data-mind=unmoored] .v-ck-c{opacity:.96}
.v-bezel-san[data-mind=unmoored] .v-trough-corr{opacity:.86;animation:v-seep 11s linear infinite reverse}
.v-bezel-san[data-mind=unmoored] .v-fill::before{animation-duration:3.2s;opacity:.95}
.v-bezel.v-bezel-san[data-jolt='1']{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 9px rgba(222,94,164,.9))}
.v-bezel-san[data-jolt='1'] .v-cracks g{filter:drop-shadow(0 0 2px rgba(244,154,210,.95)) brightness(1.35)}

.v-bezel-san[data-mending='1']{background-image:${patinaBg},linear-gradient(180deg,#ead498 0%,${GOLD} 48%,#6b572d 100%);filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 6px rgba(226,196,120,.38))}
.v-bezel-san[data-mending='1'] .v-fill::before{background-image:${fluidBg},linear-gradient(90deg,transparent,rgba(255,238,184,.36) 50%,transparent);background-size:128px 100%,140px 100%;mix-blend-mode:screen;opacity:.85;animation:v-mend 3.4s linear infinite}

/* Engraved sanity band threshold markers */
.v-san-mark{position:absolute;top:0;bottom:0;width:1px;background:linear-gradient(180deg,rgba(232,220,192,.72),rgba(217,208,184,.32) 60%,rgba(12,8,16,.65));z-index:4;pointer-events:none}
.v-san-mark::before{content:'';position:absolute;top:-1px;left:-1.5px;width:4px;height:2.5px;background:rgba(232,216,174,.78);clip-path:polygon(50% 100%,0 0,100% 0)}

/* Mind status + Laudanum row */
.v-mindline{display:flex;justify-content:space-between;align-items:baseline;gap:10px;width:238px;white-space:nowrap;font-size:11px;letter-spacing:1.25px;margin-top:4.5px;transition:color .35s ease}
.v-mindline .v-num{letter-spacing:.35px;margin-left:5px;font-size:12px;-webkit-text-stroke:.2px currentColor}
.v-mindline .v-mend-mark{color:#ecd392;font-size:9.5px;margin-left:4px;text-shadow:0 0 6px rgba(236,211,146,.75);animation:v-lamp 2.2s ease-in-out infinite}
.v-mindline .v-key{display:inline-flex;align-items:center;justify-content:center;margin-right:6px;padding:0 5.5px;min-width:17px;border-radius:2px;border:1px solid rgba(226,126,180,.66);background:linear-gradient(180deg,rgba(28,11,22,.88),rgba(12,5,11,.92));box-shadow:inset 0 1px 0 rgba(255,214,236,.2),0 1px 3px rgba(0,0,0,.84);color:#f7d8ea;font-size:10px;letter-spacing:.4px;line-height:1.45}

/* Etched diamond-anchored divider rule (mirrors right-hand quest tracker symmetry) */
.v-rule-wrap{display:flex;align-items:center;gap:5px;width:238px;margin:4px 0 3px 44px}
.v-rule-gem{width:4px;height:4px;flex:none;transform:rotate(45deg);background:rgba(168,147,95,.32);border:1px solid rgba(218,198,146,.76);box-shadow:0 0 4px rgba(0,0,0,.85)}
.v-rule-line{flex:1;height:1px;background:linear-gradient(90deg,rgba(202,179,122,.64),rgba(168,147,95,.2) 68%,transparent)}
.v-pips{margin-left:43px}
/* 2026-12-23: the key a row calls for (Reagent when health is low, a reload when the cylinder is empty), as the mind's line boxes Laudanum's */
.v-call{display:inline-flex;align-items:center;justify-content:center;margin-left:2px;padding:0 5.5px;min-width:17px;box-sizing:border-box;white-space:nowrap;border-radius:2px;border:1px solid rgba(232,128,104,.7);background:linear-gradient(180deg,rgba(30,12,9,.88),rgba(13,6,5,.92));box-shadow:inset 0 1px 0 rgba(255,222,208,.2),0 1px 3px rgba(0,0,0,.84);color:#fadfd4;font-size:10px;letter-spacing:.4px;line-height:1.45;animation:v-lamp 1.6s ease-in-out infinite}
/* A move asked for with no breath left: the vial is washed red for a moment (vitals.refuseBreath) */
.v-wash{position:absolute;inset:0;z-index:6;pointer-events:none;opacity:0;background:linear-gradient(180deg,#f0826a 0%,#c2442f 55%,#6e1c12 100%)}
/* What builds up in a horror's fight (its gaze, stone) stands under the rows, however many there are */
.v-buildup{display:none;width:214px;margin:8px 0 0 44px;font-size:10.5px;letter-spacing:1.8px}

@keyframes v-fluid{from{background-position:0 0}to{background-position:128px 0}}
@keyframes v-seep{from{background-position:0 0}to{background-position:144px 0}}
@keyframes v-mend{from{background-position:0 0,-140px 0}to{background-position:128px 0,240px 0}}
@keyframes v-beat{0%,100%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 4px rgba(206,68,52,.42))}13%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 9px rgba(236,88,68,.84))}27%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 5px rgba(206,68,52,.48))}41%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 7px rgba(232,82,64,.68))}}
@keyframes v-bleed-pulse{0%,100%{opacity:.52}50%{opacity:.98}}
@keyframes v-breath{0%,100%{opacity:1}50%{opacity:.66}}
@keyframes v-beat-bleed{0%,100%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 5px rgba(206,68,52,.42)) drop-shadow(0 0 6px rgba(206,82,150,.5))}13%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 9px rgba(236,88,68,.84)) drop-shadow(0 0 8px rgba(222,94,164,.72))}27%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 5px rgba(206,68,52,.48)) drop-shadow(0 0 6px rgba(206,82,150,.54))}41%{filter:drop-shadow(0 1px 0 #000e) drop-shadow(0 0 7px rgba(232,82,64,.68)) drop-shadow(0 0 7px rgba(222,94,164,.64))}}
@keyframes v-tremor{0%,68%,100%{translate:0 0}72%{translate:.7px -.2px}76%{translate:-.7px .2px}80%{translate:.45px 0}84%{translate:-.35px -.15px}88%{translate:0 0}}
@keyframes v-astrolabe{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes v-gaze{0%,100%{transform:translate(0,0)}22%{transform:translate(.45px,-.25px)}50%{transform:translate(-.5px,.2px)}76%{transform:translate(.25px,.3px)}}
@keyframes v-eye-pulse{0%,100%{filter:brightness(1)}16%{filter:brightness(1.18)}32%{filter:brightness(1.03)}46%{filter:brightness(1.12)}}
@keyframes v-lamp{0%,100%{opacity:.74}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.v-fill::before,.v-bezel,.v-eye-ring,.v-trough-decay,.v-hp-bleed,.v-iris-wrap,.v-clasp-eye,.v-mend-mark,.v-call{animation:none!important}}`;
}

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
.v-cluster{position:absolute;left:16px;top:16px;width:292px}
.v-wrap{display:flex;align-items:flex-start;position:relative}
.v-clasp{width:44px;height:52px;flex:none;margin-right:-2px;z-index:3;filter:drop-shadow(0 1px 2px rgba(0,0,0,.85));transition:filter 220ms cubic-bezier(0.22,1,0.36,1)}
.v-clasp-cracks{opacity:0;transition:opacity 320ms cubic-bezier(0.22,1,0.36,1)}
.v-eye-ring{opacity:0;transform-origin:20px 27px;transition:opacity 320ms cubic-bezier(0.22,1,0.36,1)}
.v-iris-wrap{transform-origin:20px 27px;transition:transform 260ms cubic-bezier(0.22,1,0.36,1)}
.v-clasp[data-stress=wounded] .v-eye-ring{opacity:.24}
.v-clasp[data-stress=fractured] .v-eye-ring{opacity:.48}
.v-clasp[data-stress=fractured] .v-clasp-cracks{opacity:.48}
.v-clasp[data-stress=crit] .v-eye-ring{opacity:.68;animation:v-astrolabe 16s linear infinite}
.v-clasp[data-stress=crit] .v-clasp-cracks{opacity:.64}
.v-clasp[data-stress=eldritch] .v-eye-ring{opacity:.78;animation:v-astrolabe 12s linear infinite reverse}
.v-clasp[data-stress=eldritch] .v-clasp-cracks{opacity:.92}
.v-clasp[data-stress=eldritch] .v-iris-wrap{animation:v-gaze 5.4s ease-in-out infinite}
.v-clasp[data-stress=crit] .v-clasp-eye{animation:v-eye-pulse 1.25s ease-in-out infinite}

.v-bars{flex:1;min-width:0;display:flex;flex-direction:column;padding-top:8px}
.v-bezel{position:relative;padding:1px;box-sizing:border-box;background-image:${patinaBg},linear-gradient(180deg,#d8c38d 0%,${GOLD} 44%,#584828 100%);background-size:96px 16px,100% 100%;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 100%,0 100%);filter:drop-shadow(0 1px 2px rgba(0,0,0,.85));transition:filter 220ms cubic-bezier(0.22,1,0.36,1)}
.v-bezel-hp{height:12px;width:240px;margin-bottom:4px}
.v-bezel-st{height:8px;width:208px;margin-bottom:4px}
.v-bezel-san{height:8px;width:184px}
.v-bezel::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:5;background:linear-gradient(90deg,rgba(12,9,5,.55) 0,transparent 10px,transparent calc(100% - 14px),rgba(232,212,158,.2) 100%)}

.v-vial{position:relative;height:100%;width:100%;background:linear-gradient(180deg,#05040a 0%,#0b0913 54%,#040308 100%);clip-path:polygon(0 0,100% 0,calc(100% - 5px) 100%,0 100%);overflow:hidden;box-shadow:inset 0 1px 3px #000,inset 0 -1px 2px rgba(0,0,0,.8)}
.v-glass{position:absolute;inset:0;pointer-events:none;z-index:4;background:linear-gradient(180deg,rgba(255,248,232,.28) 0,rgba(255,246,228,.1) 18%,rgba(255,246,228,.02) 42%,rgba(0,0,0,.16) 72%,rgba(0,0,0,.46) 100%)}
.v-trough-decay{position:absolute;inset:0;pointer-events:none;z-index:1;opacity:0;background-repeat:repeat;transition:opacity 360ms cubic-bezier(0.22,1,0.36,1)}
.v-trough-corr{background-image:${corrBg};background-size:144px 24px}
.v-trough-frost{background-image:${frostBg};background-size:128px 20px}

.v-ticks{position:absolute;inset:0;pointer-events:none;z-index:4;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(25% - 1px),rgba(224,210,176,.2) calc(25% - 1px),rgba(224,210,176,.2) 25%),repeating-linear-gradient(90deg,transparent 0,transparent calc(12.5% - 1px),rgba(224,210,176,.08) calc(12.5% - 1px),rgba(224,210,176,.08) 12.5%)}
.v-ticks-minor{position:absolute;left:0;right:0;top:0;height:3px;pointer-events:none;z-index:4;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(25% - 1px),rgba(10,8,6,.5) calc(25% - 1px),rgba(10,8,6,.5) 25%)}

.v-chip{position:absolute;left:0;top:0;height:100%;width:100%;z-index:1;transition:width 120ms linear}
.v-chip::after{content:'';position:absolute;right:0;top:0;bottom:0;width:1.5px;background:rgba(255,246,230,.5)}

.v-fill{position:relative;height:100%;width:100%;z-index:2;overflow:hidden;transition:width 120ms cubic-bezier(0.22,1,0.36,1),filter 220ms cubic-bezier(0.22,1,0.36,1)}
.v-fill::before{content:'';position:absolute;inset:0;background-image:${fluidBg};background-size:128px 100%;background-repeat:repeat-x;mix-blend-mode:soft-light;opacity:.38}
.v-fill::after{content:'';position:absolute;right:0;top:0;bottom:0;width:4px;background:linear-gradient(90deg,transparent,rgba(255,248,236,.78) 100%);opacity:.85}

/* Progressive Health states + arterial decay + eldritch bleed */
.v-hp-decay{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.v-hp-veins,.v-hp-veins-sh,.v-hp-bleed{opacity:0;transition:opacity 360ms cubic-bezier(0.22,1,0.36,1)}
.v-bezel-hp[data-hp=wounded]{background-image:${patinaBg},linear-gradient(180deg,#c88b6b 0%,#864b3a 48%,#432119 100%)}
.v-bezel-hp[data-hp=wounded] .v-vial{background:linear-gradient(180deg,#110608 0%,#15080b 55%,#070305 100%)}
.v-bezel-hp[data-hp=wounded] .v-trough-corr{opacity:.38}
.v-bezel-hp[data-hp=wounded] .v-hp-veins,.v-bezel-hp[data-hp=wounded] .v-hp-veins-sh{opacity:.34}
.v-bezel-hp[data-hp=wounded] .v-fill::before{opacity:.6;animation:v-fluid 7.2s linear infinite}

.v-bezel-hp[data-hp=critical]{background-image:${patinaBg},linear-gradient(180deg,#e4836c 0%,#a93b2e 48%,#551a14 100%);animation:v-beat 1.24s ease-in-out infinite}
.v-bezel-hp[data-hp=critical] .v-vial{background:linear-gradient(180deg,#180608 0%,#1d080a 54%,#090304 100%)}
.v-bezel-hp[data-hp=critical] .v-trough-corr{opacity:.72;animation:v-seep 14s linear infinite}
.v-bezel-hp[data-hp=critical] .v-hp-veins,.v-bezel-hp[data-hp=critical] .v-hp-veins-sh{opacity:.82}
.v-bezel-hp[data-hp=critical] .v-fill::before{opacity:.82;animation:v-fluid 3.8s linear infinite}
.v-bezel-hp[data-hp=critical] .v-fill::after{width:6px;background:linear-gradient(90deg,transparent,rgba(255,196,174,.38) 45%,#ffe8dc 100%)}

.v-bezel-hp[data-bleed='1'] .v-hp-bleed{opacity:.9;animation:v-bleed-pulse 1.9s ease-in-out infinite}
.v-bezel-hp[data-bleed='1'] .v-trough-corr{opacity:.62}
.v-bezel-hp[data-bleed='1']:not([data-hp=critical]){background-image:${patinaBg},linear-gradient(180deg,#d88bb0 0%,#94446d 48%,#4a1d36 100%)}
.v-bezel-hp[data-hp=critical][data-bleed='1']{animation-name:v-beat}
.v-bezel-hp[data-hit='1'] .v-fill::after{opacity:1;filter:brightness(1.3)}

/* Progressive Stamina states + smoky exhaustion */
.v-bezel-st[data-st=winded] .v-fill{filter:saturate(.62) brightness(.93)}
.v-bezel-st[data-st=winded] .v-trough-frost{opacity:.42}
.v-bezel-st[data-st=spent]{background-image:${patinaBg},linear-gradient(180deg,#9b8b68 0%,#63563c 48%,#342c1d 100%);animation:v-breath 1.45s ease-in-out infinite}
.v-bezel-st[data-st=spent] .v-fill{filter:saturate(.32) brightness(.84)}
.v-bezel-st[data-st=spent] .v-trough-frost{opacity:.85}

/* Progressive Sanity states + 3-stage fractured curved glass + lamplight mending */
.v-cracks{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.v-cracks g{opacity:0;transition:opacity 360ms cubic-bezier(0.22,1,0.36,1),filter 260ms cubic-bezier(0.22,1,0.36,1)}
.v-bezel-san[data-mind=uneasy]{background-image:${patinaBg},linear-gradient(180deg,#b4b8de 0%,#777ea8 48%,#3f4360 100%)}
.v-bezel-san[data-mind=uneasy] .v-ck-a{opacity:.58}
.v-bezel-san[data-mind=uneasy] .v-trough-corr{opacity:.24}

.v-bezel-san[data-mind=fractured]{background-image:${patinaBg},linear-gradient(180deg,#c89ce8 0%,#8354ab 48%,#472863 100%)}
.v-bezel-san[data-mind=fractured] .v-vial{background:linear-gradient(180deg,#110718 0%,#160a1f 55%,#06030a 100%)}
.v-bezel-san[data-mind=fractured] .v-ck-a{opacity:.82}
.v-bezel-san[data-mind=fractured] .v-ck-b{opacity:.84}
.v-bezel-san[data-mind=fractured] .v-trough-corr{opacity:.56}
.v-bezel-san[data-mind=fractured] .v-fill::before{opacity:.75;animation:v-fluid 5.2s linear infinite}

.v-bezel-san[data-mind=unmoored]{background-image:${patinaBg},linear-gradient(180deg,#e688b8 0%,#a43d72 48%,#571c3c 100%);animation:v-tremor 3.2s ease-in-out infinite}
.v-bezel-san[data-mind=unmoored] .v-vial{background:linear-gradient(180deg,#180611 0%,#1f0916 55%,#090307 100%)}
.v-bezel-san[data-mind=unmoored] .v-ck-a,.v-bezel-san[data-mind=unmoored] .v-ck-b,.v-bezel-san[data-mind=unmoored] .v-ck-c{opacity:.96}
.v-bezel-san[data-mind=unmoored] .v-trough-corr{opacity:.86;animation:v-seep 11s linear infinite reverse}
.v-bezel-san[data-mind=unmoored] .v-fill::before{opacity:.88;animation:v-fluid 3.2s linear infinite}
.v-bezel.v-bezel-san[data-jolt='1']{filter:drop-shadow(0 1px 2px rgba(0,0,0,.9)) brightness(1.18)}
.v-bezel-san[data-jolt='1'] .v-cracks g{filter:brightness(1.35)}

.v-bezel-san[data-mending='1']{background-image:${patinaBg},linear-gradient(180deg,#ead498 0%,${GOLD} 48%,#6b572d 100%)}
.v-bezel-san[data-mending='1'] .v-fill::before{background-image:${fluidBg},linear-gradient(90deg,transparent,rgba(255,238,184,.3) 50%,transparent);background-size:128px 100%,140px 100%;mix-blend-mode:screen;opacity:.72;animation:v-mend 3.4s linear infinite}

/* Engraved sanity band threshold markers */
.v-san-mark{position:absolute;top:0;bottom:0;width:1px;background:linear-gradient(180deg,rgba(232,220,192,.7),rgba(217,208,184,.3) 60%,rgba(12,8,16,.6));z-index:4;pointer-events:none}
.v-san-mark::before{content:'';position:absolute;top:-1px;left:-1.5px;width:4px;height:2px;background:rgba(232,216,174,.74);clip-path:polygon(50% 100%,0 0,100% 0)}

/* Mind status + Laudanum row */
.v-mindline{display:flex;justify-content:space-between;align-items:baseline;gap:8px;width:240px;white-space:nowrap;font-size:12px;letter-spacing:.02em;margin-top:4px;transition:color 220ms cubic-bezier(0.22,1,0.36,1)}
.v-mindline .v-num{letter-spacing:0;margin-left:4px;font-size:12px;font-variant-numeric:lining-nums tabular-nums}
.v-mindline .v-mend-mark{color:#ecd392;font-size:10px;margin-left:4px}
.v-mindline .v-key{display:inline-flex;align-items:center;justify-content:center;margin-right:6px;padding:1px 6px;min-width:20px;border-radius:4px;border:1px solid rgba(236,233,226,.28);background:rgba(14,13,18,.86);box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 1px 2px rgba(0,0,0,.7);color:#ece9e2;font-size:11px;letter-spacing:.02em;line-height:1.35}

/* Etched diamond-anchored divider rule (mirrors right-hand quest tracker symmetry) */
.v-rule-wrap{display:flex;align-items:center;gap:6px;width:240px;margin:4px 0 4px 44px}
.v-rule-gem{width:4px;height:4px;flex:none;transform:rotate(45deg);background:rgba(168,147,95,.28);border:1px solid rgba(218,198,146,.7)}
.v-rule-line{flex:1;height:1px;background:linear-gradient(90deg,rgba(202,179,122,.56),rgba(168,147,95,.18) 68%,transparent)}
.v-pips{margin-left:44px}

@keyframes v-fluid{from{background-position:0 0}to{background-position:128px 0}}
@keyframes v-seep{from{background-position:0 0}to{background-position:144px 0}}
@keyframes v-mend{from{background-position:0 0,-140px 0}to{background-position:128px 0,240px 0}}
@keyframes v-beat{0%,100%{filter:drop-shadow(0 1px 2px rgba(0,0,0,.85)) brightness(1)}16%{filter:drop-shadow(0 1px 2px rgba(0,0,0,.85)) brightness(1.18)}32%{filter:drop-shadow(0 1px 2px rgba(0,0,0,.85)) brightness(1.04)}46%{filter:drop-shadow(0 1px 2px rgba(0,0,0,.85)) brightness(1.12)}}
@keyframes v-bleed-pulse{0%,100%{opacity:.56}50%{opacity:.94}}
@keyframes v-breath{0%,100%{opacity:1}50%{opacity:.68}}
@keyframes v-tremor{0%,68%,100%{translate:0 0}72%{translate:.7px -.2px}76%{translate:-.7px .2px}80%{translate:.45px 0}84%{translate:-.35px -.15px}88%{translate:0 0}}
@keyframes v-astrolabe{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes v-gaze{0%,100%{transform:translate(0,0)}22%{transform:translate(.45px,-.25px)}50%{transform:translate(-.5px,.2px)}76%{transform:translate(.25px,.3px)}}
@keyframes v-eye-pulse{0%,100%{filter:brightness(1)}16%{filter:brightness(1.18)}32%{filter:brightness(1.03)}46%{filter:brightness(1.12)}}
@media (prefers-reduced-motion:reduce){.v-fill::before,.v-bezel,.v-eye-ring,.v-trough-decay,.v-hp-bleed,.v-iris-wrap,.v-clasp-eye{animation:none!important}}`;
}

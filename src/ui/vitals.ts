/**
 * Stylized 1928 Lovecraftian occult vitals reliquary (Obsidian Veil):
 * an antique-brass Elder Eye medallion joined directly to three double-beveled dagger-tip glass vials
 * (Health, Stamina, Sanity) with rich multi-stop liquid fills, etched graduation marks, animated vein
 * shimmer, continuous progressive low-vital degradation (arterial pulse, exhausted breath, 3-stage
 * cracked-glass Sanity fractures, narrowing slit pupil, medallion fracture veins), and an aligned
 * consumables shelf (Reagent phials & Revolver chambers).
 */

import { el, GOLD } from './hudKit';
import { pipRow, type Pips } from './gauges';

export const HP_CALM = 'linear-gradient(180deg,#d15748 0%,#9b2d28 54%,#5c1614 100%)';
export const HP_HOT = 'linear-gradient(180deg,#ea7b62 0%,#be3c31 54%,#771d18 100%)';
const ST_FILL = 'linear-gradient(180deg,#b4c77e 0%,#7e934f 56%,#4a572c 100%)';
const SAN_DEFAULT = 'linear-gradient(180deg,#7db2d4 0%,#4f82a6 56%,#2d4e68 100%)';

const CSS = `
.v-cluster{position:absolute;left:14px;top:10px;width:288px;padding:6px 14px 10px 4px;background:radial-gradient(ellipse 92% 88% at 24% 34%,rgba(5,4,9,.56) 0%,rgba(5,4,9,.22) 58%,rgba(5,4,9,0) 100%)}
.v-wrap{display:flex;align-items:flex-start;position:relative}
.v-clasp{width:42px;height:50px;flex:none;margin-top:-1px;margin-right:-2px;z-index:2;filter:drop-shadow(0 2px 5px #000d);transition:filter .35s}
.v-clasp-cracks{opacity:0;transition:opacity .45s ease}
.v-eye-ring{opacity:0;transform-origin:19px 25px;transition:opacity .35s ease}
.v-bars{flex:1;min-width:0;padding-top:2px}
.v-bezel{position:relative;margin:4px 0;padding:1px;background:linear-gradient(90deg,${GOLD}c8,${GOLD}5c 70%,${GOLD}b0);clip-path:polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%);filter:drop-shadow(0 1px 4px #000d);transition:background .3s,filter .3s}
.v-vial{position:relative;height:100%;width:100%;background:linear-gradient(180deg,#08070d,#040308);clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%);overflow:hidden;box-shadow:inset 0 1px 4px #000}
.v-vial::after{content:'';position:absolute;inset:0;pointer-events:none;z-index:2;background:linear-gradient(180deg,rgba(255,250,238,.28),rgba(255,250,238,.03) 36%,rgba(0,0,0,.44) 100%)}
.v-ticks{position:absolute;inset:0;pointer-events:none;z-index:2;background:repeating-linear-gradient(90deg,transparent 0,transparent calc(25% - 1px),rgba(217,208,184,.16) calc(25% - 1px),rgba(217,208,184,.16) 25%)}
.v-fill{position:relative;height:100%;width:100%;transition:width 95ms cubic-bezier(.2,.8,.2,1),filter .28s;overflow:hidden}
.v-fill::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(108deg,rgba(255,244,226,0) 0,rgba(255,244,226,.15) 16px,rgba(0,0,0,.18) 34px,rgba(255,244,226,0) 54px);background-size:108px 100%;animation:v-flow 5.6s linear infinite;opacity:.62}
.v-fill::after{content:'';position:absolute;right:0;top:0;bottom:0;width:5px;background:linear-gradient(90deg,transparent,rgba(255,246,230,.82));opacity:.88}
.v-chip{position:absolute;left:0;top:0;height:100%;width:100%;transition:width 120ms linear}
.v-bezel[data-hp=wounded]{background:linear-gradient(90deg,#c96f54d6,#8a483a88 70%,#c96f54c0)}
.v-bezel[data-hp=wounded] .v-vial{background:linear-gradient(180deg,#120709,#070305)}
.v-bezel[data-hp=wounded] .v-fill::before{animation-duration:3.2s;opacity:.86}
.v-bezel[data-hp=critical]{background:linear-gradient(90deg,#e86550f4,#a6382acc 70%,#e86550e6);animation:v-beat 1.18s ease-in-out infinite}
.v-bezel[data-hp=critical] .v-vial{background:linear-gradient(180deg,#1c0809,#090304)}
.v-bezel[data-hp=critical] .v-fill::before{animation-duration:1.65s;opacity:1}
.v-bezel[data-hp=critical] .v-fill::after{width:7px;background:linear-gradient(90deg,transparent,#ffe0d4)}
.v-bezel[data-st=winded] .v-fill{filter:saturate(.58) brightness(.94)}
.v-bezel[data-st=winded] .v-fill::before{animation-duration:8s;opacity:.36}
.v-bezel[data-st=spent]{background:linear-gradient(90deg,#9b8257aa,#5b4c3477 70%,#9b825799);animation:v-breath 1.05s ease-in-out infinite}
.v-bezel[data-st=spent] .v-fill{filter:saturate(.3) brightness(.84)}
.v-bezel[data-mind=uneasy]{background:linear-gradient(90deg,#97a2d8c0,#646d9a77 70%,#97a2d8b0)}
.v-bezel[data-mind=uneasy] .v-fill::before{animation-duration:3.8s}
.v-bezel[data-mind=fractured]{background:linear-gradient(90deg,#b47be0e0,#734499aa 70%,#b47be0cc);filter:drop-shadow(0 0 6px rgba(156,102,194,.52))}
.v-bezel[data-mind=fractured] .v-vial{background:linear-gradient(180deg,#120819,#06030a)}
.v-bezel[data-mind=fractured] .v-fill::before{animation-duration:2.4s;opacity:.92}
.v-bezel[data-mind=unmoored]{background:linear-gradient(90deg,#de5ea4f4,#913264cc 70%,#de5ea4e6);filter:drop-shadow(0 0 9px rgba(206,82,150,.74));animation:v-tremor 2s ease-in-out infinite}
.v-bezel[data-mind=unmoored] .v-vial{background:linear-gradient(180deg,#1c0814,#090307)}
.v-bezel[data-mind=unmoored] .v-fill::before{animation-duration:1.45s;opacity:1}
.v-bezel[data-mending='1'] .v-fill::before{background:repeating-linear-gradient(108deg,rgba(255,244,210,0) 0,rgba(255,238,186,.32) 16px,rgba(255,244,210,0) 36px);opacity:.95}
.v-cracks{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
.v-cracks path{opacity:0;transition:opacity .45s ease}
.v-bezel[data-mind=uneasy] .v-ck-a{opacity:.42}
.v-bezel[data-mind=fractured] .v-ck-a,.v-bezel[data-mind=fractured] .v-ck-b{opacity:.78}
.v-bezel[data-mind=unmoored] .v-ck-a,.v-bezel[data-mind=unmoored] .v-ck-b,.v-bezel[data-mind=unmoored] .v-ck-c{opacity:.96}
.v-mindline{display:flex;justify-content:space-between;align-items:baseline;gap:10px;width:234px;white-space:nowrap;font-size:11px;letter-spacing:1.2px;margin-top:4px}
.v-mindline .v-num{letter-spacing:.35px;margin-left:5px;font-size:12px;-webkit-text-stroke:.22px currentColor}
.v-mindline .v-key{display:inline-block;margin-right:6px;padding:0 5px;border-radius:2px;border:1px solid rgba(224,120,173,.62);background:rgba(16,8,14,.76);color:#f4d4e6;font-size:10px;letter-spacing:.4px;line-height:1.4}
.v-rule{height:1px;width:222px;margin:5px 0 4px 40px;background:linear-gradient(90deg,${GOLD}5c,${GOLD}1a 74%,transparent)}
.v-pips{margin-left:40px}
.v-clasp[data-stress=crit] .v-eye-ring,.v-clasp[data-stress=eldritch] .v-eye-ring{opacity:.72;animation:v-ring 1.6s ease-out infinite}
.v-clasp[data-stress=eldritch] .v-clasp-cracks{opacity:.85}
@keyframes v-flow{from{background-position:0 0}to{background-position:108px 0}}
@keyframes v-beat{0%,100%{filter:drop-shadow(0 0 5px rgba(216,74,56,.58)) brightness(1)}14%{filter:drop-shadow(0 0 11px rgba(238,90,70,.94)) brightness(1.3)}28%{filter:drop-shadow(0 0 6px rgba(216,74,56,.62)) brightness(1.04)}42%{filter:drop-shadow(0 0 9px rgba(238,90,70,.82)) brightness(1.2)}}
@keyframes v-breath{0%,100%{opacity:1}50%{opacity:.62}}
@keyframes v-tremor{0%,100%{transform:translateX(0)}18%{transform:translateX(.9px)}36%{transform:translateX(-.9px)}54%{transform:translateX(.5px)}72%{transform:translateX(0)}}
@keyframes v-ring{0%{transform:scale(.82);opacity:.78}100%{transform:scale(1.48);opacity:0}}
@media (prefers-reduced-motion:reduce){.v-fill::before,.v-bezel,.v-eye-ring{animation:none!important}}`;

let cssInstalled = false;
function installCss(): void {
  if (cssInstalled || typeof document === 'undefined') return;
  cssInstalled = true;
  const s = document.createElement('style');
  s.id = 'vitals-css';
  s.textContent = CSS;
  document.head.append(s);
}

/** Procedural SVG antique-brass Elder Eye medallion forged directly into the left vial mounting rail. */
function claspSvg(): string {
  return `<svg width="42" height="50" viewBox="0 0 42 50" fill="none" aria-hidden="true">
    <path d="M31 13 L41 13 M31 27.5 L41 27.5 M27 40.5 L41 40.5" stroke="${GOLD}" stroke-opacity=".72" stroke-width="1.2"/>
    <circle cx="34.5" cy="13" r="1.4" fill="${GOLD}" fill-opacity=".88"/>
    <circle cx="34.5" cy="27.5" r="1.25" fill="${GOLD}" fill-opacity=".78"/>
    <circle cx="34.5" cy="40.5" r="1.25" fill="${GOLD}" fill-opacity=".78"/>
    <path d="M19 3 L31 13 L31 37 L19 47 L7 37 L7 13 Z" fill="rgba(7,6,12,.92)" stroke="${GOLD}" stroke-opacity=".86" stroke-width="1.15"/>
    <path d="M19 6.5 L27.5 14.2 L27.5 35.8 L19 43.5 L10.5 35.8 L10.5 14.2 Z" stroke="${GOLD}" stroke-opacity=".3" stroke-width=".75"/>
    <line x1="19" y1="6.5" x2="19" y2="13" stroke="${GOLD}" stroke-opacity=".55" stroke-width=".8"/>
    <line x1="19" y1="37" x2="19" y2="43.5" stroke="${GOLD}" stroke-opacity=".55" stroke-width=".8"/>
    <path class="v-clasp-cracks" d="M12 11 L16 16 M27 15 L23 19 M11 34 L15 30 M28 36 L23 31" stroke="rgba(240,180,224,.85)" stroke-width=".85"/>
    <circle class="v-eye-ring" cx="19" cy="25" r="8.5" stroke="${GOLD}" stroke-width=".9"/>
    <g class="v-clasp-eye">
      <path class="v-lid" d="M9.5 25 Q19 16.5 28.5 25 Q19 33.5 9.5 25 Z" stroke="${GOLD}" stroke-opacity=".9" stroke-width="1.05" fill="rgba(16,12,24,.9)"/>
      <circle class="v-iris" cx="19" cy="25" r="4.2" fill="${GOLD}" fill-opacity=".9"/>
      <ellipse class="v-pupil" cx="19" cy="25" rx="1.35" ry="2.7" fill="#07060b"/>
      <circle cx="17.6" cy="23.4" r=".85" fill="#fff8e8" fill-opacity=".86"/>
    </g>
  </svg>`;
}

/** Progressive 3-stage cracked-glass SVG overlay laid over the Sanity vial as the mind fractures. */
function cracksSvg(): string {
  return `<svg class="v-cracks" viewBox="0 0 182 9" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path class="v-ck-a" d="M148 0 L144 4.5 L150 9 M144 4.5 L138 3" stroke="rgba(232,222,255,.72)" stroke-width=".9"/>
    <path class="v-ck-b" d="M94 0 L90 5 L96 9 M90 5 L82 7 M52 0 L56 4.5 L51 9" stroke="rgba(244,226,255,.86)" stroke-width=".95"/>
    <path class="v-ck-c" d="M24 0 L28 4.5 L22 9 M28 4.5 L36 3 M122 0 L126 5 L120 9 M126 5 L134 7" stroke="rgba(255,212,242,.95)" stroke-width="1.05"/>
  </svg>`;
}

export interface VitalsCluster {
  readonly root: HTMLElement;
  readonly barsHost: HTMLElement;
  readonly hp: HTMLDivElement;
  readonly hpFrame: HTMLDivElement;
  readonly hpChip: HTMLDivElement;
  readonly stamina: HTMLDivElement;
  readonly staminaFrame: HTMLDivElement;
  readonly sanity: HTMLDivElement;
  readonly sanityFrame: HTMLDivElement;
  readonly sanityChip: HTMLDivElement;
  readonly sanityCracks: SVGElement | null;
  readonly mindLine: HTMLDivElement;
  readonly reagent: Pips & { label: HTMLDivElement; after: HTMLSpanElement };
  readonly gun: Pips & { label: HTMLDivElement; after: HTMLSpanElement };
  setStates(hpRatio: number, staminaRatio: number, band: 'lucid' | 'uneasy' | 'fractured' | 'unmoored', bleed: boolean, mending?: boolean): void;
}

/** Builds the stylized occult vitals reliquary inside `parent`. */
export function createVitalsCluster(parent: HTMLElement, reagentLabel: string, revolverLabel: string): VitalsCluster {
  installCss();
  const root = el('', '', parent);
  root.className = 'v-cluster';
  const top = el('', '', root);
  top.className = 'v-wrap';

  const clasp = el('', '', top);
  clasp.className = 'v-clasp';
  clasp.innerHTML = claspSvg();
  const iris = clasp.querySelector<SVGCircleElement>('.v-iris');
  const pupil = clasp.querySelector<SVGEllipseElement>('.v-pupil');
  const lid = clasp.querySelector<SVGPathElement>('.v-lid');
  const ring = clasp.querySelector<SVGCircleElement>('.v-eye-ring');

  const barsHost = el('', '', top);
  barsHost.className = 'v-bars';

  const makeVial = (fillBg: string, chipBg: string, height: number, width: string, ticks = false): { bezel: HTMLDivElement; frame: HTMLDivElement; fill: HTMLDivElement; chip: HTMLDivElement } => {
    const bezel = el(`width:${width};height:${height + 2}px`, '', barsHost);
    bezel.className = 'v-bezel';
    const frame = el('', '', bezel);
    frame.className = 'v-vial';
    const chip = el(`background:${chipBg}`, '', frame);
    chip.className = 'v-chip';
    const fill = el(`background:${fillBg}`, '', frame);
    fill.className = 'v-fill';
    if (ticks) {
      const t = el('', '', frame);
      t.className = 'v-ticks';
    }
    return { bezel, frame, fill, chip };
  };

  const hpV = makeVial(HP_CALM, 'rgba(226,184,158,.44)', 10, '234px', true);
  const stV = makeVial(ST_FILL, 'transparent', 7, '204px');
  stV.chip.style.display = 'none';
  const sanV = makeVial(SAN_DEFAULT, 'rgba(196,86,146,.5)', 7, '182px');
  sanV.frame.insertAdjacentHTML('beforeend', cracksSvg());
  const sanityCracks = sanV.frame.querySelector<SVGElement>('.v-cracks');

  const mindLine = el('', '', barsHost);
  mindLine.className = 'v-mindline';
  el('', '', root).className = 'v-rule';
  const pipsBox = el('', '', root);
  pipsBox.className = 'v-pips';
  const reagent = pipRow(pipsBox, reagentLabel, 'diamond', '#c4a668');
  const gun = pipRow(pipsBox, revolverLabel, 'round', '#bfb49d');

  let lastKey = '';
  return {
    root,
    barsHost,
    hp: hpV.fill,
    hpFrame: hpV.bezel,
    hpChip: hpV.chip,
    stamina: stV.fill,
    staminaFrame: stV.bezel,
    sanity: sanV.fill,
    sanityFrame: sanV.bezel,
    sanityChip: sanV.chip,
    sanityCracks,
    mindLine,
    reagent,
    gun,
    setStates(hpRatio, stRatio, band, bleed, mending = false) {
      const hpState = hpRatio < 0.32 ? 'critical' : hpRatio < 0.65 ? 'wounded' : 'calm';
      const stState = stRatio < 0.16 ? 'spent' : stRatio < 0.45 ? 'winded' : 'calm';
      const key = `${hpState}|${stState}|${band}|${bleed ? 1 : 0}|${mending ? 1 : 0}`;
      if (key === lastKey) return;
      lastKey = key;
      hpV.bezel.dataset.hp = hpState;
      stV.bezel.dataset.st = stState;
      sanV.bezel.dataset.mind = band;
      sanV.bezel.dataset.mending = mending ? '1' : '0';
      const stress = hpState === 'critical' ? 'crit' : band === 'unmoored' || bleed ? 'eldritch' : 'calm';
      clasp.dataset.stress = stress;
      if (iris) {
        const col = hpState === 'critical' ? '#e85d4a' : band === 'unmoored' ? '#de5ea4' : band === 'fractured' ? '#b37be4' : hpState === 'wounded' ? '#cc8a52' : GOLD;
        iris.setAttribute('fill', col);
        ring?.setAttribute('stroke', col);
        if (pupil) pupil.setAttribute('rx', hpState === 'critical' || band === 'unmoored' ? '0.65' : band === 'fractured' || hpState === 'wounded' ? '0.95' : '1.35');
        if (lid) {
          const openY = band === 'unmoored' ? 14.5 : band === 'fractured' ? 15.5 : 16.5;
          const botY = 50 - openY;
          lid.setAttribute('d', `M9.5 25 Q19 ${openY} 28.5 25 Q19 ${botY} 9.5 25 Z`);
        }
        clasp.style.filter = hpState === 'critical'
          ? 'drop-shadow(0 0 9px rgba(232,93,74,.82))'
          : bleed || band === 'unmoored'
            ? 'drop-shadow(0 0 9px rgba(222,94,164,.76))'
            : band === 'fractured'
              ? 'drop-shadow(0 0 6px rgba(179,123,228,.58))'
              : 'drop-shadow(0 2px 5px #000d)';
      }
    },
  };
}

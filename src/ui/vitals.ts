/**
 * Stylized 1928 Lovecraftian occult vitals cluster (Obsidian Veil):
 * an antique-brass Elder Eye clasp anchoring three beveled dagger-tip glass vials (Health, Stamina, Sanity)
 * with animated liquid-vein shimmer, glowing meniscus edge, progressive low-vital states (wounded/critical
 * cardiac pulse, winded/spent breath, cracked-glass Sanity fractures), and faceted Reagent/Revolver pips.
 */

import { BLOOD, BONE, el, GOLD, LEAF } from './hudKit';
import { pipRow, type Pips } from './gauges';

const CSS = `
.v-wrap{display:flex;align-items:flex-start;gap:8px;position:relative}
.v-clasp{width:34px;height:44px;flex:none;margin-top:0;filter:drop-shadow(0 2px 5px #000d);transition:filter .35s}
.v-clasp-eye{transition:transform .4s ease}
.v-bars{flex:1;min-width:0}
.v-bezel{position:relative;margin:4px 0;padding:1px;background:linear-gradient(90deg,${GOLD}b8,${GOLD}55 72%,${GOLD}a6);clip-path:polygon(0 0,100% 0,calc(100% - 8px) 100%,0 100%);filter:drop-shadow(0 1px 4px #000d);transition:background .3s,filter .3s}
.v-vial{position:relative;height:100%;width:100%;background:linear-gradient(180deg,#09080f,#050409);clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%);overflow:hidden;box-shadow:inset 0 1px 3px #000}
.v-vial::after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(255,250,238,.26),rgba(255,250,238,.04) 42%,rgba(0,0,0,.46))}
.v-fill{position:relative;height:100%;width:100%;transition:width 95ms cubic-bezier(.2,.8,.2,1),background-color .25s,filter .25s;overflow:hidden}
.v-fill::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(108deg,rgba(255,244,226,0) 0,rgba(255,244,226,.16) 16px,rgba(0,0,0,.18) 34px,rgba(255,244,226,0) 54px);background-size:108px 100%;animation:v-flow 5.4s linear infinite;opacity:.68}
.v-fill::after{content:'';position:absolute;right:0;top:0;bottom:0;width:5px;background:linear-gradient(90deg,transparent,rgba(255,246,230,.85));opacity:.9}
.v-chip{position:absolute;left:0;top:0;height:100%;width:100%;transition:width 120ms linear}
.v-bezel[data-hp=wounded]{background:linear-gradient(90deg,#c46e54cc,#8f4c3d88 72%,#c46e54b8)}
.v-bezel[data-hp=wounded] .v-fill::before{animation-duration:3.2s;opacity:.88}
.v-bezel[data-hp=critical]{background:linear-gradient(90deg,#e4614ef0,#a6382acc 72%,#e4614ee0);filter:drop-shadow(0 0 7px rgba(216,74,56,.75));animation:v-beat 1.2s ease-in-out infinite}
.v-bezel[data-hp=critical] .v-fill::before{animation-duration:1.7s;opacity:1}
.v-bezel[data-hp=critical] .v-fill::after{width:7px;background:linear-gradient(90deg,transparent,#ffd9cc)}
.v-bezel[data-st=winded] .v-fill{filter:saturate(.56) brightness(.94)}
.v-bezel[data-st=winded] .v-fill::before{animation-duration:7.8s;opacity:.38}
.v-bezel[data-st=spent]{background:linear-gradient(90deg,#9c8256aa,#5d4e3477 72%,#9c825699);animation:v-breath 1.05s ease-in-out infinite}
.v-bezel[data-st=spent] .v-fill{filter:saturate(.32) brightness(.84)}
.v-bezel[data-mind=uneasy]{background:linear-gradient(90deg,#959fd4bb,#68719c77 72%,#959fd4aa)}
.v-bezel[data-mind=uneasy] .v-fill::before{animation-duration:3.9s}
.v-bezel[data-mind=fractured]{background:linear-gradient(90deg,#b075dcdd,#734499aa 72%,#b075dccc);filter:drop-shadow(0 0 6px rgba(156,102,194,.52))}
.v-bezel[data-mind=fractured] .v-fill::before{animation-duration:2.5s;opacity:.92}
.v-bezel[data-mind=unmoored]{background:linear-gradient(90deg,#d85a9ef2,#913264cc 72%,#d85a9ee6);filter:drop-shadow(0 0 9px rgba(201,80,146,.72));animation:v-tremor 2.1s ease-in-out infinite}
.v-bezel[data-mind=unmoored] .v-fill::before{animation-duration:1.5s;opacity:1}
.v-cracks{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .45s ease;z-index:2}
@keyframes v-flow{from{background-position:0 0}to{background-position:108px 0}}
@keyframes v-beat{0%,100%{filter:drop-shadow(0 0 5px rgba(216,74,56,.58)) brightness(1)}14%{filter:drop-shadow(0 0 11px rgba(235,88,68,.92)) brightness(1.32)}28%{filter:drop-shadow(0 0 6px rgba(216,74,56,.62)) brightness(1.04)}42%{filter:drop-shadow(0 0 9px rgba(235,88,68,.84)) brightness(1.22)}}
@keyframes v-breath{0%,100%{opacity:1}50%{opacity:.64}}
@keyframes v-tremor{0%,100%{transform:translateX(0)}18%{transform:translateX(.9px)}36%{transform:translateX(-.9px)}54%{transform:translateX(.5px)}72%{transform:translateX(0)}}
@media (prefers-reduced-motion:reduce){.v-fill::before,.v-bezel{animation:none!important}}`;

let cssInstalled = false;
function installCss(): void {
  if (cssInstalled || typeof document === 'undefined') return;
  cssInstalled = true;
  const s = document.createElement('style');
  s.id = 'vitals-css';
  s.textContent = CSS;
  document.head.append(s);
}

/** Procedural SVG antique-brass Elder Eye clasp anchoring the stacked vitals vials. */
function claspSvg(): string {
  return `<svg width="34" height="44" viewBox="0 0 34 44" fill="none" aria-hidden="true">
    <path d="M17 1.5 L28 11 L28 33 L17 42.5 L6 33 L6 11 Z" fill="rgba(8,7,13,.9)" stroke="${GOLD}" stroke-opacity=".82" stroke-width="1.1"/>
    <path d="M17 5 L24.5 12.2 L24.5 31.8 L17 39 L9.5 31.8 L9.5 12.2 Z" stroke="${GOLD}" stroke-opacity=".32" stroke-width=".75"/>
    <line x1="17" y1="5" x2="17" y2="11" stroke="${GOLD}" stroke-opacity=".55" stroke-width=".8"/>
    <line x1="17" y1="33" x2="17" y2="39" stroke="${GOLD}" stroke-opacity=".55" stroke-width=".8"/>
    <g class="v-clasp-eye">
      <path d="M8 22 Q17 14 26 22 Q17 30 8 22 Z" stroke="${GOLD}" stroke-opacity=".88" stroke-width="1" fill="rgba(16,13,24,.88)"/>
      <circle class="v-iris" cx="17" cy="22" r="4" fill="${GOLD}" fill-opacity=".88"/>
      <ellipse class="v-pupil" cx="17" cy="22" rx="1.2" ry="2.6" fill="#07060b"/>
      <circle cx="15.8" cy="20.6" r=".8" fill="#fff6e4" fill-opacity=".8"/>
    </g>
  </svg>`;
}

/** Hairline cracked-glass SVG laid over the Sanity vial as the mind fractures. */
function cracksSvg(): string {
  return `<svg class="v-cracks" viewBox="0 0 184 10" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path d="M36 0 L41 5 L38 10 M41 5 L49 3 M78 0 L74 6 L80 10 M74 6 L66 8 M118 0 L123 4 L117 10 M123 4 L132 6 M154 0 L150 5 L156 10" stroke="rgba(246,232,255,.86)" stroke-width="1"/>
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
  setStates(hpRatio: number, staminaRatio: number, band: 'lucid' | 'uneasy' | 'fractured' | 'unmoored', bleed: boolean): void;
}

/** Builds the stylized occult vitals cluster inside `parent`. */
export function createVitalsCluster(parent: HTMLElement, reagentLabel: string, revolverLabel: string): VitalsCluster {
  installCss();
  const root = el('position:absolute;left:18px;top:14px;width:284px', '', parent);
  const top = el('', '', root);
  top.className = 'v-wrap';

  const clasp = el('', '', top);
  clasp.className = 'v-clasp';
  clasp.innerHTML = claspSvg();
  const iris = clasp.querySelector<SVGCircleElement>('.v-iris');
  const pupil = clasp.querySelector<SVGEllipseElement>('.v-pupil');

  const barsHost = el('', '', top);
  barsHost.className = 'v-bars';

  const makeVial = (colour: string, height: number, width: string): { bezel: HTMLDivElement; frame: HTMLDivElement; fill: HTMLDivElement; chip: HTMLDivElement } => {
    const bezel = el(`width:${width};height:${height + 2}px`, '', barsHost);
    bezel.className = 'v-bezel';
    const frame = el('', '', bezel);
    frame.className = 'v-vial';
    const chip = el(`background:${BONE}c4`, '', frame);
    chip.className = 'v-chip';
    const fill = el(`background:${colour}`, '', frame);
    fill.className = 'v-fill';
    return { bezel, frame, fill, chip };
  };

  const hpV = makeVial(BLOOD, 10, '232px');
  const stV = makeVial(LEAF, 7, '202px');
  stV.chip.style.display = 'none';
  const sanV = makeVial('#5f94b8', 7, '182px');
  sanV.frame.insertAdjacentHTML('beforeend', cracksSvg());
  const sanityCracks = sanV.frame.querySelector<SVGElement>('.v-cracks');

  const mindLine = el('display:flex;justify-content:space-between;align-items:baseline;gap:12px;width:232px;white-space:nowrap;font-weight:600;letter-spacing:1.3px;font-size:10.5px;margin-top:3px', '', barsHost);
  const pipsBox = el('margin-left:42px;margin-top:4px', '', root);
  const reagent = pipRow(pipsBox, reagentLabel, 'diamond', '#b59d6c');
  const gun = pipRow(pipsBox, revolverLabel, 'round', '#b6ac98');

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
    setStates(hpRatio, stRatio, band, bleed) {
      const hpState = hpRatio < 0.32 ? 'critical' : hpRatio < 0.62 ? 'wounded' : 'calm';
      const stState = stRatio < 0.16 ? 'spent' : stRatio < 0.45 ? 'winded' : 'calm';
      const key = `${hpState}|${stState}|${band}|${bleed ? 1 : 0}`;
      if (key === lastKey) return;
      lastKey = key;
      hpV.bezel.dataset.hp = hpState;
      stV.bezel.dataset.st = stState;
      sanV.bezel.dataset.mind = band;
      if (sanityCracks) {
        sanityCracks.style.opacity = band === 'unmoored' ? '0.96' : band === 'fractured' ? '0.68' : band === 'uneasy' ? '0.28' : '0';
      }
      if (iris) {
        const col = hpState === 'critical' ? '#e35a47' : band === 'unmoored' ? '#d45498' : band === 'fractured' ? '#ac74dc' : GOLD;
        iris.setAttribute('fill', col);
        if (pupil) pupil.setAttribute('rx', hpState === 'critical' || band === 'unmoored' ? '0.7' : '1.2'); // pupil narrows to a slit under mortal/eldritch stress
        clasp.style.filter = hpState === 'critical'
          ? 'drop-shadow(0 0 8px rgba(227,90,71,.78))'
          : bleed || band === 'unmoored'
            ? 'drop-shadow(0 0 8px rgba(212,84,152,.72))'
            : band === 'fractured'
              ? 'drop-shadow(0 0 6px rgba(172,116,220,.55))'
              : 'drop-shadow(0 2px 5px #000d)';
      }
    },
  };
}

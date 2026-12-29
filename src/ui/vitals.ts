/**
 * Stylized 1928 Lovecraftian occult vitals reliquary (Obsidian Veil):
 * a cast-brass Elder Eye medallion forged directly onto three beveled smoked-glass vials
 * (Health, Stamina, Sanity) with procedurally baked fluid caustics & decay textures,
 * progressive organic degradation (arterial pulse & corrosion, smoky exhaustion, 3-stage
 * curved-glass Sanity fractures, living slit pupil & rotating astrolabe ring), and an aligned
 * consumables shelf (faceted Reagent crystals & machined brass Revolver chambers).
 */

import { createAilMedals, type AilRow } from './ailSigns';
import { el, flinch, GOLD } from './hudKit';
import { pipRow, type Pips } from './gauges';
import { claspSvg, hpDecaySvg, sanityCracksSvg } from './vitalsArt';
import { buildVitalsCss } from './vitalsCss';

export const HP_CALM = 'linear-gradient(180deg,#d25c4c 0%,#9a2c27 52%,#541412 100%)';
export const HP_HOT = 'linear-gradient(180deg,#ec7d64 0%,#be3a2f 52%,#6e1915 100%)';
const ST_FILL = 'linear-gradient(180deg,#b5c87f 0%,#7d924e 54%,#455228 100%)';
const SAN_DEFAULT = 'linear-gradient(180deg,#7eb3d5 0%,#4e80a4 54%,#2a4a64 100%)';

type Band = 'lucid' | 'uneasy' | 'fractured' | 'unmoored';

interface IrisPalette {
  hi: string;
  mid: string;
  lo: string;
  ring: string;
  crack: string;
  shadow: string;
}

const IRIS: Record<'calm' | 'wounded' | 'fractured' | 'crit' | 'eldritch', IrisPalette> = {
  calm: {
    hi: '#f4e3b8',
    mid: GOLD,
    lo: '#4e3e1f',
    ring: GOLD,
    crack: 'rgba(232,174,218,.78)',
    shadow: 'drop-shadow(0 1px 1px #000e) drop-shadow(0 3px 6px rgba(0,0,0,.84))',
  },
  wounded: {
    hi: '#f4c89a',
    mid: '#c87e4d',
    lo: '#5b2e18',
    ring: '#c88352',
    crack: 'rgba(224,148,118,.76)',
    shadow: 'drop-shadow(0 1px 1px #000e) drop-shadow(0 2px 6px rgba(130,52,32,.46))',
  },
  fractured: {
    hi: '#e4c4ff',
    mid: '#ae76de',
    lo: '#4b256e',
    ring: '#b47ce4',
    crack: 'rgba(218,176,250,.82)',
    shadow: 'drop-shadow(0 1px 1px #000e) drop-shadow(0 0 7px rgba(164,106,214,.52))',
  },
  crit: {
    hi: '#ffbaa6',
    mid: '#e05342',
    lo: '#631812',
    ring: '#e65f4c',
    crack: 'rgba(244,142,124,.84)',
    shadow: 'drop-shadow(0 1px 1px #000e) drop-shadow(0 0 8px rgba(226,82,64,.66))',
  },
  eldritch: {
    hi: '#ffc2e4',
    mid: '#da589e',
    lo: '#601b42',
    ring: '#e268aa',
    crack: 'rgba(248,162,216,.92)',
    shadow: 'drop-shadow(0 1px 1px #000e) drop-shadow(0 0 8px rgba(214,84,154,.68))',
  },
};

let cssInstalled = false;
function installCss(): void {
  if (cssInstalled || typeof document === 'undefined') return;
  cssInstalled = true;
  const s = document.createElement('style');
  s.id = 'vitals-css';
  s.textContent = buildVitalsCss();
  document.head.append(s);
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
  /** Flasks of lamp oil: hidden until one is carried. */
  readonly oil: Pips & { label: HTMLDivElement; after: HTMLSpanElement };
  /** The weapon oil next to hand (2026-12-29): hidden until one is carried. */
  readonly blade: Pips & { label: HTMLDivElement; after: HTMLSpanElement };
  /** What is left of the oil on the weapon in hand, a thin line under its row. */
  readonly coat: { readonly track: HTMLDivElement; readonly fill: HTMLDivElement };
  /** The afflictions, beside the bars. */
  readonly ails: AilRow;
  setStates(hpRatio: number, staminaRatio: number, band: Band, bleed: boolean, mending?: boolean): void;
  /** Brightens the Health fill with the heartbeat's swell (0..1). */
  setHeart(swell: number): void;
  /** Brief tactile meniscus flash on health impact. */
  pulseHit(): void;
  /** A move was asked for and there is no breath for it: the stamina vial starts, washed red. */
  refuseBreath(): void;
}

/** Builds the stylized occult vitals reliquary inside `parent`. */
export function createVitalsCluster(parent: HTMLElement, reagentLabel: string, revolverLabel: string, oilLabel: string, bladeLabel: string): VitalsCluster {
  installCss();
  const root = el('', '', parent);
  root.className = 'v-cluster';
  const top = el('', '', root);
  top.className = 'v-wrap';

  const clasp = el('', '', top);
  clasp.className = 'v-clasp';
  clasp.innerHTML = claspSvg().html;
  const irisHi = clasp.querySelector<SVGStopElement>('.v-iris-hi');
  const irisMid = clasp.querySelector<SVGStopElement>('.v-iris-mid');
  const irisLo = clasp.querySelector<SVGStopElement>('.v-iris-lo');
  const pupil = clasp.querySelector<SVGEllipseElement>('.v-pupil');
  const lid = clasp.querySelector<SVGPathElement>('.v-lid');
  const lidCrease = clasp.querySelector<SVGPathElement>('.v-lid-crease');
  const ringCircles = clasp.querySelectorAll<SVGCircleElement>('.v-eye-ring circle');
  const crackLit = clasp.querySelector<SVGPathElement>('.v-clasp-crack-lit');

  const barsHost = el('', '', top);
  barsHost.className = 'v-bars';

  const makeVial = (
    kind: 'hp' | 'st' | 'san',
    fillBg: string,
    chipBg: string,
    decayClass: 'v-trough-corr' | 'v-trough-frost',
    ticks = false,
  ) => {
    const bezel = el('', '', barsHost);
    bezel.className = `v-bezel v-bezel-${kind}`;
    const frame = el('', '', bezel);
    frame.className = 'v-vial';
    const decay = el('', '', frame);
    decay.className = `v-trough-decay ${decayClass}`;
    const chip = el(`background:${chipBg}`, '', frame);
    chip.className = 'v-chip';
    const fill = el(`background:${fillBg}`, '', frame);
    fill.className = 'v-fill';
    if (ticks) {
      el('', '', frame).className = 'v-ticks';
      el('', '', frame).className = 'v-ticks-minor';
    }
    el('', '', frame).className = 'v-glass';
    return { bezel, frame, fill, chip };
  };

  const hpV = makeVial('hp', HP_CALM, 'linear-gradient(180deg,rgba(238,200,168,.56),rgba(190,136,104,.44))', 'v-trough-corr', true);
  hpV.frame.insertAdjacentHTML('beforeend', hpDecaySvg());

  const stV = makeVial('st', ST_FILL, 'transparent', 'v-trough-frost');
  stV.chip.style.display = 'none';
  const wash = el('', '', stV.bezel); // (its glow would be cut off with the vial's corner: the red is laid over the glass)
  wash.className = 'v-wash';

  const sanV = makeVial('san', SAN_DEFAULT, 'linear-gradient(180deg,rgba(218,112,172,.58),rgba(154,58,112,.48))', 'v-trough-corr');
  sanV.frame.insertAdjacentHTML('beforeend', sanityCracksSvg());
  const sanityCracks = sanV.frame.querySelector<SVGElement>('.v-cracks');

  const mindLine = el('', '', barsHost);
  mindLine.className = 'v-mindline';

  const ruleWrap = el('', '', root);
  ruleWrap.className = 'v-rule-wrap';
  el('', '', ruleWrap).className = 'v-rule-gem';
  el('', '', ruleWrap).className = 'v-rule-line';

  const pipsBox = el('', '', root);
  pipsBox.className = 'v-pips';
  const reagent = pipRow(pipsBox, reagentLabel, 'diamond', '#cbb06e');
  const gun = pipRow(pipsBox, revolverLabel, 'round', '#c4b89e');
  const oil = pipRow(pipsBox, oilLabel, 'drop', '#d59a4a'); // a row of its own (2026-12-23: its words followed the Reagent's doses, and wrapped over the lines about them once there were ten)
  const blade = pipRow(pipsBox, bladeLabel, 'drop', '#c4b89e');
  const track = el('position:relative;height:3px;width:112px;margin:2px 0 1px 85px;background:#0b0913;box-shadow:0 0 0 1px #000c,0 0 0 1.5px rgba(168,147,95,.4);display:none', '', pipsBox);
  const coat = { track, fill: el('height:100%;width:0', '', track) };
  const ails = createAilMedals(root, 'position:absolute;left:290px;top:9px');

  let lastKey = '';
  let lastPulse = '';
  let hitTimer: ReturnType<typeof setTimeout> | null = null;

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
    oil,
    blade,
    coat,
    ails,
    setStates(hpRatio, stRatio, band, bleed, mending = false) {
      const hpState = hpRatio < 0.32 ? 'critical' : hpRatio < 0.65 ? 'wounded' : 'calm';
      const stState = stRatio < 0.16 ? 'spent' : stRatio < 0.45 ? 'winded' : 'calm';
      const key = `${hpState}|${stState}|${band}|${bleed ? 1 : 0}|${mending ? 1 : 0}`;
      if (key === lastKey) return;
      lastKey = key;

      hpV.bezel.dataset.hp = hpState;
      hpV.bezel.dataset.bleed = bleed ? '1' : '0';
      stV.bezel.dataset.st = stState;
      sanV.bezel.dataset.mind = band;
      sanV.bezel.dataset.mending = mending ? '1' : '0';

      const stress =
        hpState === 'critical'
          ? 'crit'
          : band === 'unmoored' || bleed
            ? 'eldritch'
            : band === 'fractured'
              ? 'fractured'
              : hpState === 'wounded'
                ? 'wounded'
                : 'calm';
      clasp.dataset.stress = stress;

      const pal = IRIS[stress];
      irisHi?.setAttribute('stop-color', pal.hi);
      irisMid?.setAttribute('stop-color', pal.mid);
      irisLo?.setAttribute('stop-color', pal.lo);
      ringCircles.forEach((c) => c.setAttribute('stroke', pal.ring));
      crackLit?.setAttribute('stroke', pal.crack);
      clasp.style.filter = pal.shadow;

      if (pupil) {
        const rx = stress === 'crit' || stress === 'eldritch' ? '0.64' : stress === 'fractured' || stress === 'wounded' ? '0.96' : '1.28';
        const ry = stress === 'crit' || stress === 'eldritch' ? '3.55' : '3.2';
        pupil.setAttribute('rx', rx);
        pupil.setAttribute('ry', ry);
      }
      if (lid) {
        // Unmoored widens with haunted vigilance; critical narrows tensely
        const openY = stress === 'eldritch' ? 15.8 : stress === 'fractured' ? 16.8 : stress === 'crit' ? 18.8 : 17.6;
        const botY = 54 - openY;
        lid.setAttribute('d', `M9.4 27 Q20 ${openY} 30.6 27 Q20 ${botY} 9.4 27 Z`);
        lidCrease?.setAttribute('d', `M10.4 ${(openY + 7.8).toFixed(1)} Q20 ${(openY - 2.2).toFixed(1)} 29.6 ${(openY + 7.8).toFixed(1)}`);
      }
    },
    setHeart(swell) {
      const clamped = Math.max(0, Math.min(1, swell));
      const val = clamped > 0.02 ? clamped.toFixed(2) : '0';
      if (val === lastPulse) return;
      lastPulse = val;
      hpV.fill.style.filter = clamped > 0.02 ? `brightness(${(1 + clamped * 0.22).toFixed(2)})` : '';
    },
    refuseBreath() {
      flinch(stV.bezel);
      wash.animate([{ opacity: 0.9 }, { opacity: 0.7 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
    },
    pulseHit() {
      hpV.bezel.dataset.hit = '1';
      if (hitTimer !== null) clearTimeout(hitTimer);
      hitTimer = setTimeout(() => {
        hpV.bezel.dataset.hit = '0';
        hitTimer = null;
      }, 210);
    },
  };
}

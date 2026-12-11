/**
 * Sculpted SVG artwork for the 1928 Lovecraftian occult vitals reliquary:
 * - Cast-brass Elder Eye medallion with solid chamfered mounting collars clasping all three vials,
 *   engraved watchmaker crescent filigree, radial-striated iris, segmented occult astrolabe ring,
 *   and organic fractured-enamel cracks.
 * - Multi-stage fractured curved-glass web for Sanity decay (paired refractive dark shadow +
 *   hairline specular crystal edge + micro-splinters + subtle eldritch seepage).
 * - Organic rim-hugging arterial corrosion & eldritch-bleed capillaries for Health decay.
 */

import { GOLD } from './hudKit';

let nextUid = 0;

/** Builds the cast-brass Elder Eye medallion forged seamlessly into the left collars of all three vials. */
export function claspSvg(): { html: string; uid: string } {
  const uid = `vc${++nextUid}`;
  const html = `<svg width="46" height="54" viewBox="0 0 46 54" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="${uid}b" x1="5" y1="2" x2="36" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#e4d09b"/>
        <stop offset="30%" stop-color="${GOLD}"/>
        <stop offset="72%" stop-color="#65532d"/>
        <stop offset="100%" stop-color="#bda56c"/>
      </linearGradient>
      <linearGradient id="${uid}d" x1="8" y1="5" x2="31" y2="49" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#181523"/>
        <stop offset="52%" stop-color="#0a0911"/>
        <stop offset="100%" stop-color="#050409"/>
      </linearGradient>
      <linearGradient id="${uid}c" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#dfd09f"/>
        <stop offset="22%" stop-color="#b59d63"/>
        <stop offset="56%" stop-color="#7c673b"/>
        <stop offset="86%" stop-color="#47381d"/>
        <stop offset="100%" stop-color="#68552e"/>
      </linearGradient>
      <radialGradient id="${uid}s" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#201b2e"/>
        <stop offset="66%" stop-color="#0c0a14"/>
        <stop offset="100%" stop-color="#040307"/>
      </radialGradient>
      <radialGradient id="${uid}i" cx="44%" cy="38%" r="58%">
        <stop class="v-iris-hi" offset="0%" stop-color="#f4e3b8"/>
        <stop class="v-iris-mid" offset="52%" stop-color="${GOLD}"/>
        <stop class="v-iris-lo" offset="100%" stop-color="#4e3e1f"/>
      </radialGradient>
    </defs>

    <!-- Solid cast-brass vial mounting collars seated flush to the exact height of HP, Stamina, and Sanity -->
    <g class="v-ferrules">
      <!-- Health collar (y=8.5..21.5, h=13) -->
      <path d="M31 9 L44.5 9 L45.5 10 L45.5 20 L44.5 21 L31 21 Z" fill="url(#${uid}c)" stroke="#2b2110" stroke-width=".65"/>
      <line x1="35.8" y1="9.6" x2="35.8" y2="20.4" stroke="#2a200f" stroke-width=".85"/>
      <line x1="36.6" y1="9.6" x2="36.6" y2="20.4" stroke="#efe0b4" stroke-opacity=".52" stroke-width=".6"/>
      <line x1="42.2" y1="9.6" x2="42.2" y2="20.4" stroke="#2a200f" stroke-width=".75"/>
      <circle cx="39.4" cy="15" r="1.05" fill="#efe0b4" stroke="#332712" stroke-width=".55"/>

      <!-- Stamina collar (y=23.5..32.5, h=9) -->
      <path d="M32 23.8 L44.5 23.8 L45.5 24.6 L45.5 31.4 L44.5 32.2 L32 32.2 Z" fill="url(#${uid}c)" stroke="#2b2110" stroke-width=".65"/>
      <line x1="36.4" y1="24.4" x2="36.4" y2="31.6" stroke="#2a200f" stroke-width=".8"/>
      <line x1="37.2" y1="24.4" x2="37.2" y2="31.6" stroke="#efe0b4" stroke-opacity=".48" stroke-width=".55"/>
      <line x1="42.2" y1="24.4" x2="42.2" y2="31.6" stroke="#2a200f" stroke-width=".7"/>
      <circle cx="39.6" cy="28" r=".9" fill="#e6d39f" stroke="#332712" stroke-width=".5"/>

      <!-- Sanity collar (y=36..45, h=9) -->
      <path d="M30.5 36.3 L44.5 36.3 L45.5 37.1 L45.5 43.9 L44.5 44.7 L30.5 44.7 Z" fill="url(#${uid}c)" stroke="#2b2110" stroke-width=".65"/>
      <line x1="36.4" y1="36.9" x2="36.4" y2="44.1" stroke="#2a200f" stroke-width=".8"/>
      <line x1="37.2" y1="36.9" x2="37.2" y2="44.1" stroke="#efe0b4" stroke-opacity=".48" stroke-width=".55"/>
      <line x1="42.2" y1="36.9" x2="42.2" y2="44.1" stroke="#2a200f" stroke-width=".7"/>
      <circle cx="39.6" cy="40.5" r=".9" fill="#e6d39f" stroke="#332712" stroke-width=".5"/>
    </g>

    <!-- Outer chamfered cast-brass reliquary housing -->
    <path d="M20 2 L33.5 11.5 L35.5 27 L33.5 42.5 L20 52 L6.5 42.5 L4.5 27 L6.5 11.5 Z"
      fill="url(#${uid}d)" stroke="url(#${uid}b)" stroke-width="1.4" stroke-linejoin="miter"/>
    <!-- Inner stepped brass bevel & subtle watchmaker filigree -->
    <path d="M20 5.3 L30.6 13 L32.2 27 L30.6 41 L20 48.7 L9.4 41 L7.8 27 L9.4 13 Z"
      fill="none" stroke="url(#${uid}b)" stroke-opacity=".44" stroke-width=".8"/>
    <path d="M14.2 13.6 Q20 10.6 25.8 13.6 M14.2 40.4 Q20 43.4 25.8 40.4"
      stroke="#d6be86" stroke-opacity=".28" stroke-width=".7" stroke-linecap="round"/>
    <path d="M20 2 L20 8.4 M20 45.6 L20 52 M4.8 27 L8.6 27 M31.4 27 L35.2 27"
      stroke="#e6d29d" stroke-opacity=".64" stroke-width=".85"/>
    <circle cx="20" cy="4.4" r=".95" fill="#eee0b2"/>
    <circle cx="20" cy="49.6" r=".95" fill="#eee0b2"/>
    <circle cx="8.8" cy="12.9" r=".72" fill="#ccb47b" opacity=".78"/>
    <circle cx="31.2" cy="12.9" r=".72" fill="#ccb47b" opacity=".78"/>
    <circle cx="8.8" cy="41.1" r=".72" fill="#ccb47b" opacity=".78"/>
    <circle cx="31.2" cy="41.1" r=".72" fill="#ccb47b" opacity=".78"/>

    <!-- Segmented occult astrolabe stress ring (rotates subtly under fracture/critical stress) -->
    <g class="v-eye-ring">
      <circle cx="20" cy="27" r="9.7" stroke="${GOLD}" stroke-opacity=".66" stroke-width=".72" stroke-dasharray="4 3 1.2 3"/>
      <circle cx="20" cy="27" r="11.3" stroke="${GOLD}" stroke-opacity=".32" stroke-width=".52" stroke-dasharray="1.1 4.4"/>
    </g>

    <!-- Organic enamel fracture veins spreading across the medallion under eldritch/mortal decay -->
    <g class="v-clasp-cracks">
      <path d="M9.6 13.4 L12.4 15.8 L14.1 15.2 L16.2 17.6 M12.4 15.8 L11.5 18.6 M30.2 14.5 L27.6 17.1 L28.4 18.9 L25.6 20.4 M10.2 39.8 L13.4 36.8 L15.5 37.3 L17.1 34.8 M29.8 39.2 L26.9 36.4 L27.5 34.4 L24.8 33.2"
        stroke="#050308" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
      <path class="v-clasp-crack-lit" d="M9.6 13.4 L12.4 15.8 L14.1 15.2 L16.2 17.6 M12.4 15.8 L11.5 18.6 M30.2 14.5 L27.6 17.1 L28.4 18.9 L25.6 20.4 M10.2 39.8 L13.4 36.8 L15.5 37.3 L17.1 34.8 M29.8 39.2 L26.9 36.4 L27.5 34.4 L24.8 33.2"
        stroke="rgba(232,174,218,.82)" stroke-width=".65" stroke-linecap="round" stroke-linejoin="round"/>
    </g>

    <!-- The Elder Eye -->
    <g class="v-clasp-eye">
      <path class="v-lid-crease" d="M10.4 25.4 Q20 15.4 29.6 25.4" stroke="#cfb77c" stroke-opacity=".38" stroke-width=".65"/>
      <path class="v-lid" d="M9.4 27 Q20 17.6 30.6 27 Q20 36.4 9.4 27 Z" fill="url(#${uid}s)" stroke="url(#${uid}b)" stroke-width="1.2"/>
      <g class="v-iris-wrap">
        <circle class="v-iris" cx="20" cy="27" r="5" fill="url(#${uid}i)" stroke="#140e1a" stroke-width=".6"/>
        <!-- Fine iris radial striations -->
        <path d="M20 22.4 L20 24.1 M20 29.9 L20 31.6 M15.4 27 L17.1 27 M22.9 27 L24.6 27 M16.7 23.7 L17.9 24.9 M22.1 29.1 L23.3 30.3 M23.3 23.7 L22.1 24.9 M17.9 29.1 L16.7 30.3"
          stroke="#18100a" stroke-opacity=".48" stroke-width=".5"/>
        <ellipse class="v-pupil" cx="20" cy="27" rx="1.28" ry="3.2" fill="#050308"/>
        <circle cx="18.3" cy="25.1" r=".95" fill="#fff9ec" fill-opacity=".94"/>
        <circle cx="21.6" cy="28.8" r=".45" fill="#fff4dc" fill-opacity=".58"/>
      </g>
    </g>
  </svg>`;
  return { html, uid };
}

/**
 * Progressive 3-stage organic fractured-glass web for the Sanity vial (`184×9` exact aspect).
 * Each stage layers a dark refractive fissure shadow beneath a razor-sharp crystal specular line
 * and delicate stress-splinters so the glass reads as genuinely crazed and shattered.
 */
export function sanityCracksSvg(): string {
  const stageA = 'M164 0 L161.5 2.4 L158 3.6 L156.2 6.2 L152.5 9 M158 3.6 L152.8 2.1 L149 2.7 M156.2 6.2 L160.8 7.5';
  const stageB =
    'M114 0 L111.2 2.2 L107.6 3.8 L109.8 6.4 L106.4 9 M107.6 3.8 L101.5 2.6 L97.2 4.1 L93 3.4 M109.8 6.4 L115.6 5.4 L119.5 6.8 ' +
    'M68 0 L69.8 2.8 L66.5 5.1 L68.4 7.4 L65 9 M66.5 5.1 L61.2 4.2 L58 5.6 M69.8 2.8 L74.4 2.1';
  const stageC =
    'M138 0 L135.4 3.1 L139 5.6 L134.8 9 M135.4 3.1 L129.6 4.5 L125.5 3.6 M139 5.6 L144.2 6.9 ' +
    'M35 0 L37.8 2.6 L34.2 5.2 L38.5 7.1 L36.1 9 M34.2 5.2 L28.4 4.1 L24 5.9 M37.8 2.6 L43.6 1.9 L47.2 3.3 ' +
    'M14 0 L16.2 3.4 L12.8 6.1 L15.4 9 M16.2 3.4 L21.4 2.8 M87 9 L85.2 6.1 L89.5 4.2 L86.8 1.6';

  return `<svg class="v-cracks" viewBox="0 0 184 9" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <g class="v-ck-a">
      <path d="${stageA}" stroke="rgba(6,3,12,.82)" stroke-width="1.35" transform="translate(.45 .45)" stroke-linejoin="round"/>
      <path d="${stageA}" stroke="rgba(226,220,250,.72)" stroke-width=".62" stroke-linejoin="round"/>
      <polygon points="158,3.6 155.8,4.6 157.4,5.4" fill="rgba(220,214,248,.22)"/>
    </g>
    <g class="v-ck-b">
      <path d="${stageB}" stroke="rgba(6,3,12,.86)" stroke-width="1.4" transform="translate(.45 .45)" stroke-linejoin="round"/>
      <path d="${stageB}" stroke="rgba(234,214,255,.84)" stroke-width=".68" stroke-linejoin="round"/>
      <polygon points="107.6,3.8 110.2,4.4 109.2,6.2 106.8,5.1" fill="rgba(218,186,255,.2)"/>
      <polygon points="66.5,5.1 69.2,4.6 68.4,7.1" fill="rgba(218,186,255,.16)"/>
    </g>
    <g class="v-ck-c">
      <path d="${stageC}" stroke="rgba(8,2,10,.9)" stroke-width="1.5" transform="translate(.45 .45)" stroke-linejoin="round"/>
      <path d="${stageC}" stroke="rgba(255,196,232,.9)" stroke-width=".72" stroke-linejoin="round"/>
      <path d="${stageB}" stroke="rgba(236,118,184,.58)" stroke-width=".55" stroke-linejoin="round"/>
      <polygon points="34.2,5.2 37.6,4.2 38.2,6.8 35.1,6.5" fill="rgba(244,154,206,.22)"/>
      <polygon points="135.4,3.1 138.6,3.8 137.8,5.8" fill="rgba(244,154,206,.18)"/>
    </g>
  </svg>`;
}

/**
 * Rim-hugging organic arterial tarnish & eldritch-bleed capillary filigree along the Health glass seams.
 * Stays cleanly tucked to the upper and lower 2.5px edges so core crimson liquid legibility is never muddied.
 */
export function hpDecaySvg(): string {
  const rimVeins =
    'M226 0.4 Q221 2.2 215 1.3 Q209 2.6 203 1.2 M219 1.7 Q216 3.1 213 2.8 ' +
    'M186 10.6 Q180 8.6 174 9.6 Q167 8.2 161 9.8 M177 9.1 Q174 7.8 171 8.1 ' +
    'M142 0.4 Q136 2.1 130 1.2 Q124 2.5 119 1.1 M134 1.6 Q131 2.9 128 2.5 ' +
    'M98 10.6 Q92 8.7 86 9.5 Q80 8.4 75 9.8';
  const bleedRim =
    'M228 0.5 L12 0.5 M222 10.5 L12 10.5';
  const bleedTendrils =
    'M212 10.6 Q207 8.4 202 9.4 Q197 8.2 192 10.2 ' +
    'M162 0.4 Q157 2.4 152 1.4 Q147 2.6 142 0.8 ' +
    'M114 10.6 Q109 8.5 104 9.5 Q99 8.3 94 10.2 ' +
    'M62 0.4 Q57 2.2 52 1.3 Q47 2.4 42 0.7';
  return `<svg class="v-hp-decay" viewBox="0 0 236 11" fill="none" aria-hidden="true">
    <path class="v-hp-veins-sh" d="${rimVeins}" stroke="rgba(12,2,4,.75)" stroke-width="1.2" transform="translate(.25 .3)" stroke-linecap="round"/>
    <path class="v-hp-veins" d="${rimVeins}" stroke="rgba(176,48,40,.72)" stroke-width=".58" stroke-linecap="round"/>
    <g class="v-hp-bleed">
      <path d="${bleedRim}" stroke="rgba(222,94,164,.55)" stroke-width="1.35"/>
      <path d="${bleedTendrils}" stroke="rgba(244,136,196,.85)" stroke-width=".62" stroke-linecap="round"/>
    </g>
  </svg>`;
}

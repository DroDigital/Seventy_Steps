/**
 * What outlives the title screen (main.ts): the settings and the keyboard's layout (kept in
 * localStorage), the audio engine and its drones, the veil, and the title's theme while it plays.
 * Made once for the page. A setting changed applies at once: the volumes to the engine's buses, the
 * UI scale to the page (the others are read each frame, main.ts).
 */

import { installDevReveal } from './devReveal';
import { applySerif } from './hudKit';
import { applyCaptions } from './captions';
import { DECK } from '../data/tuning';
import { desktop } from './desktop';
import { KEYS_KEY, keyLayout, parseKeys } from '../core/bindings';
import { watchKeyboard } from '../core/keyPrint';
import { CLASS_GAIN, UI } from '../data/foleySounds';
import { createDrones, type Drones } from '../render/audio/drones';
import { overWater } from '../render/audio/deepBus';
import { effectsOf } from '../render/audio/effects';
import { createAudioEngine, type AudioEngine } from '../render/audio/engine';
import type { Music } from '../render/audio/music';
import { playSound } from '../render/audio/synth';
import { createVarier } from '../render/audio/vary';
import type { Stage } from '../render/stage';
import { chosen } from '../systems/atPeace';
import type { SaveStore } from '../systems/save';
import { browserStore } from './autosave';
import { recallSlot } from '../systems/save';
import { setMenuSound } from './menuKit';
import { setReducedMotion } from './menuFx';
import { setPadSwap } from '../core/padMap';
import { detectLocale, localeId, setLocale } from '../core/i18n';
import { clampSetting, loadSettings, SETTINGS_KEY, storeSettings, type SettingId, type Settings } from './settings';
import { applyUiScale } from './uiScale';
import { createVeil, type Veil } from './veil';

export interface Shell {
  music?: Music; // the title screen's, while it plays (through a new game's opening)
  settings: Settings;
  change(id: SettingId, v: number): void;
  saveKeys(): void; // keeps the keyboard's layout as rebound
  store: SaveStore | null;
  engine: AudioEngine;
  drones: Drones;
  veil: Veil;
  stage?: Stage; // the world as it was set up before the menu (ui/ready.ts), for the game to take
}

/** Settings, the audio engine, the drones and the veil. */
export function createShell(): Shell {
  const store = browserStore();
  recallSlot(store); // the save slot last used (round 12)
  const settings = loadSettings(store);
  if (!store?.getItem(SETTINGS_KEY)) {
    settings.language = detectLocale(navigator.languages ?? [navigator.language ?? 'en']); // a first launch: the browser's language, where there is one
    if (desktop?.deck) Object.assign(settings, DECK); // and on a Steam Deck's seven inches, larger text (round 47)
  }
  setLocale(settings.language);
  document.documentElement.lang = localeId(); // the page says the language it is in (the Language setting), for the browser and a screen reader
  const levels = (): { music: number; sfx: number; ambience: number } => ({ music: settings.music, sfx: settings.sfx, ambience: settings.ambience });
  const engine = createAudioEngine(settings.volume, levels());
  engine.setSpeech(settings.speech);
  const varier = createVarier();
  void effectsOf(engine).loadGroup('ui'); // (the menus are heard before there is a game)
  setMenuSound((kind) => void playSound(engine, varier(`ui:${kind}`, UI[kind], kind === 'tick' ? 0.6 : 1.1), { gain: CLASS_GAIN.ui, bus: overWater(engine) })); // round 40: each thing a menu does has its own sound, a little different each time (ui/menuSounds.ts)
  try {
    Object.assign(keyLayout, parseKeys(store?.getItem(KEYS_KEY) ?? null));
  } catch {
    // No storage: the default keys.
  }
  watchKeyboard(); // what the player's board prints on its keys (core/keyPrint.ts)
  applySerif(settings.font);
  setReducedMotion(settings.reducedMotion > 0.5);
  applyUiScale(settings.uiScale);
  applyCaptions(settings.captions, settings.captionBack > 0.5);
  setPadSwap(settings.padSwap > 0.5); // (A and B the other way round: core/padMap.ts)
  Object.assign(chosen, { speaks: settings.heSpeaks, misleads: settings.misleads }); // (what the thing in the sky has left: systems/atPeace.ts)
  addEventListener('resize', () => applyUiScale(settings.uiScale));
  const change = (id: SettingId, v: number): void => {
    settings[id] = clampSetting(id, v);
    storeSettings(store, settings);
    if (id === 'volume') {
      engine.setVolume(settings.volume);
      shell.music?.setVolume(settings.volume);
    }
    if (id === 'music' || id === 'sfx' || id === 'ambience') engine.setLevels(levels());
    if (id === 'speech') engine.setSpeech(settings.speech);
    if (id === 'font') applySerif(settings.font);
    if (id === 'reducedMotion') setReducedMotion(settings.reducedMotion > 0.5);
    if (id === 'uiScale') applyUiScale(settings.uiScale);
    if (id === 'captions' || id === 'captionBack') applyCaptions(settings.captions, settings.captionBack > 0.5);
    if (id === 'padSwap') setPadSwap(settings.padSwap > 0.5);
    if (id === 'heSpeaks' || id === 'misleads') Object.assign(chosen, { speaks: settings.heSpeaks, misleads: settings.misleads });
    if (id === 'language') {
      setLocale(settings.language);
      document.documentElement.lang = localeId();
    }
  };
  const saveKeys = (): void => {
    try {
      store?.setItem(KEYS_KEY, JSON.stringify(keyLayout));
    } catch {
      // Storage refused: the layout lasts until the page closes.
    }
  };
  installDevReveal(settings, change); // Ctrl+Alt+Shift+D: the developer console's hidden option (ui/devReveal.ts)
  const shell: Shell = { settings, change, saveKeys, store, engine, drones: createDrones(engine), veil: createVeil() };
  return shell;
}

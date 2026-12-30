/**
 * Local co-op at the screen (2026-11-30, docs/COOP.md): the second controller called from the pause menu (ui/coopPage.ts) and claimed
 * by its A or Start, read every frame into the companion's input (core/coopInput.ts), its Start pausing the game, its own rumble, and
 * what is said as the companion comes and goes or loses its controller. The world's rules are systems/coop.ts and coopLife.ts.
 */

import { t } from '../core/i18n';
import { deviceInUse } from '../core/device';
import { createClaimWatch, createCompanionInput, type CompanionInput } from '../core/coopInput';
import { emptyInput } from '../core/input';
import { padFamily, type PadFamily } from '../core/padFamily';
import { allPads, handKey } from '../core/pads';
import { createRumbler, sendToKey } from '../core/rumble';
import { createRumbleFx, type RumbleFx } from '../render/rumbleFx';
import type { Game } from '../systems/components';
import { joinCompanion, leaveCompanion } from '../systems/coop';
import { redrawMenu } from './menuKit';

export type CoopState = 'off' | 'waiting' | 'here';

export interface CoopSession {
  readonly state: CoopState;
  /** The companion's controller is not heard (unplugged, its batteries gone). */
  readonly lost: boolean;
  /** The name the companion's controller gives, and how many controllers are heard that could be one. */
  readonly padName: string;
  /** Whose make it is, or the one waiting to be claimed, for the names of its buttons; undefined where there is neither. */
  readonly family: PadFamily | undefined;
  readonly free: number;
  call(): void;
  cancel(): void;
  dismiss(): void;
  /** Every frame of the loop, the world held or not: `held`, a menu, a scene or a journey has the screen (the companion's buttons are not heard). */
  step(held: boolean): void;
  /** The companion's rumble: `gain` the Vibration setting, `held` stills it. */
  feel(gain: number, held: boolean): void;
}

export function createCoopSession(g: Game, pause: () => void): CoopSession {
  let state: CoopState = 'off';
  let pad: CompanionInput | null = null;
  let rumble: RumbleFx | null = null;
  let lost = false;
  let wasHeld = false;
  let name = '';
  let family: PadFamily | undefined;
  let free = 0;
  const watch = createClaimWatch();
  const say = (text: string): void => g.events.emit('Notice', { text, mark: 'pair' });
  const handNow = (): string => (deviceInUse() === 'pad' ? handKey() : '');
  let host = ''; // the host's pad as the call was made ('' on the keyboard): a press on another pad makes the host's device the pad for a moment, and must not make it the host's
  const hostKey = (): string => (state === 'waiting' ? host : handNow());

  const end = (): void => {
    pad?.release();
    rumble?.dispose(); // (its listeners go with it: a companion called again has a rumble of its own)
    [pad, rumble, lost, name, family] = [null, null, false, '', undefined];
    state = 'off';
    redrawMenu();
  };

  const session: CoopSession = {
    get state() {
      return state;
    },
    get lost() {
      return lost;
    },
    get padName() {
      return name;
    },
    get family() {
      return family;
    },
    get free() {
      return free;
    },
    call() {
      if (state !== 'off') return;
      host = handNow();
      state = 'waiting';
      watch(host, allPads()); // what is held already is not a press
      redrawMenu();
    },
    cancel() {
      if (state === 'waiting') state = 'off';
      redrawMenu();
    },
    dismiss() {
      if (g.coop) leaveCompanion(g);
      end();
    },
    step(held) {
      const all = state === 'here' ? [] : allPads();
      const others = all.filter((p) => p.key !== hostKey());
      const heard = others.length;
      if (state === 'waiting') family = heard ? padFamily(others[0].reading.id) : undefined;
      const came = state === 'waiting' && heard !== free; // (a controller plugged in while the page waits)
      free = heard;
      if (came) redrawMenu();
      if (state === 'waiting') {
        const key = watch(hostKey(), all);
        if (key && joinCompanion(g)) {
          pad = createCompanionInput(key);
          pad.mute(); // the A that claimed it is not a blow
          const id = all.find((p) => p.key === key)?.reading.id ?? '';
          name = id.replace(/\s*\(.*$/, '').slice(0, 40);
          family = padFamily(id); // (from the whole of it: the maker is in the part the name leaves out)
          rumble = createRumbleFx(g, () => performance.now(), createRumbler(sendToKey(key)), () => g.coop?.seat.id ?? -1);
          state = 'here';
          redrawMenu();
        }
        return;
      }
      if (state !== 'here') return;
      if (!g.coop || !pad) return end(); // sent home some other way (a debug hand, a new game)
      const p = pad.poll();
      if (p.connected === lost) {
        lost = !p.connected;
        say(t(lost ? 'coop.n.lost' : 'coop.n.found'));
        if (!lost) pad.mute();
        redrawMenu();
      }
      if (held || lost) {
        [g.coop.input, g.coop.cycle, wasHeld] = [emptyInput(), false, true];
        return;
      }
      if (wasHeld) {
        pad.mute(); // what was held as the screen was given back is not heard until let go
        wasHeld = false;
        [g.coop.input, g.coop.cycle] = [emptyInput(), false];
        return;
      }
      [g.coop.input, g.coop.cycle] = [p.frame, p.cycle];
      if (p.startPressed) pause();
    },
    feel(gain, held) {
      rumble?.update(gain, held || lost);
    },
  };
  g.events.on('Companion', ({ change }) => say(t(`coop.n.${change}`)));
  return session;
}

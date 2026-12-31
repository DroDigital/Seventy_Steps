/**
 * The device in hand (playtest round 12): keyboard and mouse, or a pad, whichever was used last.
 * The prompts, hints and menus name the buttons of that device (ui/glyphs.ts), and change as soon
 * as the player picks up the other.
 */

export type Device = 'keys' | 'pad';

let current: Device = 'keys';
const listeners = new Set<(d: Device) => void>();

export const deviceInUse = (): Device => current;

/** The player used `d`: if it is not the one in hand, everyone listening hears of the change. */
export function useDevice(d: Device): void {
  if (d === current) return;
  current = d;
  for (const fn of listeners) fn(d);
}

/** `fn` hears of every change from now on. */
export const onDeviceChange = (fn: (d: Device) => void): void => void listeners.add(fn);

const steers = new Set<() => void>();
/** A menu was steered by a key or by a pad: each time, also where the device in hand is the one it was (a mouse only moved changes nothing about that). */
export const steered = (): void => {
  for (const fn of steers) fn();
};
/** `fn` hears of that, until what this gives back is called. The menus keep their key presses to themselves (ui/menuKit.ts), so a listener of one's own on the window hears none of them. */
export const onSteered = (fn: () => void): (() => void) => {
  steers.add(fn);
  return () => void steers.delete(fn);
};

/** Types for dock.js (the desktop shell runs it as plain JavaScript). */

/** Of `lsappinfo list`: how each app is known to macOS ("Foreground", "UIElement", "BackgroundOnly"), by its process id. */
export function appTypes(text: string): Map<number, string>;

/** Which of `pids` stand in the Dock. */
export function inDock(types: Map<number, string>, pids: number[]): number[];

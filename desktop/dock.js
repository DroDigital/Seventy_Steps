/**
 * What macOS makes of the game's processes (2027-01-01: the controllers' worker stood in the Dock as an app of its own,
 * "Seventy Steps Helper", beside the game). `--smoke-test` asks `lsappinfo`, which knows every process that has made itself known as an
 * app, and how: "Foreground" has an icon in the Dock, a menu bar and a place in Cmd+Tab; "UIElement" and "BackgroundOnly" have none.
 * Pure: the reading of its answer only.
 */

/** Of `lsappinfo list`: how each app is known to macOS, by its process id. */
export function appTypes(text) {
  const types = new Map();
  for (const [, pid, type] of text.matchAll(/\bpid = (\d+) type="([^"]*)"/g)) types.set(Number(pid), type);
  return types;
}

/** Which of `pids` stand in the Dock. */
export const inDock = (types, pids) => pids.filter((pid) => types.get(pid) === 'Foreground');

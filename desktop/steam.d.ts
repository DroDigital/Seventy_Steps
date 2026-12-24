export function steamAppId(env?: Record<string, string | undefined>, pkg?: { steam?: { appId?: number } } | null): number | undefined;
type SteamPkg = { channel?: string; steam?: { appId?: number; automobileDlcAppId?: number; chariotDlcAppId?: number } } | null;
export function automobileDlcAppId(env?: Record<string, string | undefined>, pkg?: SteamPkg): number | undefined;
export function chariotDlcAppId(env?: Record<string, string | undefined>, pkg?: SteamPkg): number | undefined;
export function steamOwnsAutomobileDlc(client?: { apps?: { isSubscribedApp?(appId: number): boolean; isDlcInstalled?(appId: number): boolean } } | null, env?: Record<string, string | undefined>, pkg?: SteamPkg): boolean;
export function steamOwnsChariotDlc(client?: { apps?: { isSubscribedApp?(appId: number): boolean; isDlcInstalled?(appId: number): boolean } } | null, env?: Record<string, string | undefined>, pkg?: SteamPkg): boolean;
export function steamEarly(packaged: boolean): boolean;
export function startSteam(): unknown;
export function steamAchieve(id: string): boolean;
export function steamOn(): boolean;
/** Whether steamworks.js (its native binding for this platform) loaded at all, Steam running or not: what a packed build is checked for. */
export function steamBinding(): boolean;
/** What the built page bundle holds (`dist/edition.json`): "demo", "full", or "missing". */
export function bundleEdition(file?: URL | string): 'demo' | 'full' | 'missing';
/** The store this build is for: "itch" when packed for itch.io (`channel` in its package.json), else "steam". */
export function channel(pkg?: { channel?: string; steam?: { appId?: number } } | null): 'itch' | 'steam';
/** The build's edition: "demo" when packed as the demo (`edition` in its package.json; round 56), else "full". */
export function edition(pkg?: { edition?: string; channel?: string } | null): 'demo' | 'full';

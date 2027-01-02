/**
 * Work done side by side, each piece once those it waits for are done (2026-12-28; docs/TITLE.md): what the game makes ready in the dark before
 * its menu (ui/ready.ts). How much of the whole is done is told as it goes, by what each piece weighs, and never falls. A piece that throws is
 * told of and counts as done: whoever needs what it would have made makes it then, and says so where it truly cannot be made. Pure: no page.
 */

export interface Job {
  readonly name: string;
  /** About how long it takes, beside the others. */
  readonly weight: number;
  /** Those that must be done before it. */
  readonly after?: readonly string[];
  /** `say` hears how much of it is done (0..1). */
  run(say: (share: number) => void): unknown;
}

export interface Doing {
  /** Every piece is done, or has failed. */
  readonly done: Promise<void>;
  /** When each began and was done, by `now`. */
  readonly times: ReadonlyMap<string, { readonly from: number; readonly to: number }>;
}

export interface Hearers {
  /** How much of the whole is done (0..1). */
  made(share: number): void;
  failed(name: string, error: unknown): void;
  now?(): number;
}

/** Begins every piece that waits for nothing, and each of the rest as soon as those before it are done. */
export function doJobs(jobs: readonly Job[], { made, failed, now = () => performance.now() }: Hearers): Doing {
  const times = new Map<string, { from: number; to: number }>();
  const shares = new Map(jobs.map((j) => [j.name, 0]));
  const whole = jobs.reduce((sum, j) => sum + j.weight, 0);
  let told = 0;
  const say = (job: Job, share: number): void => {
    shares.set(job.name, Math.max(shares.get(job.name)!, Math.min(1, share)));
    const all = whole > 0 ? jobs.reduce((sum, j) => sum + j.weight * shares.get(j.name)!, 0) / whole : 1;
    if (all <= told) return;
    made((told = all > 1 - 1e-9 ? 1 : all));
  };
  const begun = new Map<string, Promise<void>>();
  for (const job of jobs) { // (in their order: one can only wait for those named before it, so none waits for itself)
    if (begun.has(job.name)) throw new Error(`two jobs are called ${job.name}`);
    const before = (job.after ?? []).map((name) => {
      const one = begun.get(name);
      if (!one) throw new Error(`${job.name} waits for ${name}, which is not named before it`);
      return one;
    });
    begun.set(job.name, Promise.all(before).then(async () => {
      if (still()) await turn();
      const from = now();
      try {
        await job.run((share) => say(job, share));
      } catch (error) {
        failed(job.name, error);
      }
      times.set(job.name, { from, to: now() });
      say(job, 1);
    }));
  }
  return { done: Promise.all(begun.values()).then(() => undefined), times };
}

let held: { readonly over: Promise<void>; readonly end: () => void } | null = null;

/**
 * All of it stands still, but for the step each piece is in, until `letGo` (2026-12-30): something has to be done now, and on a slow machine it would
 * otherwise have its turn only after a step of everything else, each time it needs one. (The menu needs four or five to open.)
 */
export function hold(): void {
  if (held) return;
  let end = (): void => undefined;
  const over = new Promise<void>((resolve) => (end = resolve));
  held = { over, end };
}

/** It goes on. */
export function letGo(): void {
  held?.end();
  held = null;
}

let late: { readonly at: number; readonly then: () => void } | null = null;
function due(): void {
  const then = late?.then;
  late = null;
  then?.();
}

/**
 * Calls `then` in `ms`, and no later than whatever is next begun after that. A timer alone waits in the same queue as the work: under Rosetta, where one step
 * could take minutes, it was heard five minutes late (2026-12-30).
 */
export function atLatest(ms: number, then: () => void): void {
  const mine = { at: performance.now() + ms, then };
  late = mine;
  setTimeout(() => late === mine && due(), ms);
}

/** What to wait for before something else is waited for (a frame): nothing, unless it stands still. All who wait here go on in one piece: what is long asks for a `turn`. */
export function still(): Promise<void> | undefined {
  if (late && performance.now() >= late.at) due();
  return held?.over;
}

let channel: MessageChannel | null = null;
const waiting: (() => void)[] = [];

/**
 * Lets whatever else waits for the thread have its turn. (Not a timer, which waits four milliseconds more each time; nor a frame, of which a page that is put
 * away has none.) Before any step that is long: of those that stood still meanwhile, each has a turn of its own once they are let go. (A hundred files read
 * while the menu opened were all opened in one piece after it, a second on a quick machine and minutes on a slow one: 2027-01-02.)
 */
export function turn(): Promise<void> {
  const wait = still();
  if (wait) return wait.then(turn);
  if (!channel) {
    channel = new MessageChannel();
    channel.port1.onmessage = () => {
      const over = still(); // (it may have come to a stand since the turn was asked for: it is asked for again)
      if (over) void over.then(() => channel!.port2.postMessage(0));
      else waiting.shift()?.();
    };
  }
  return new Promise((resolve) => {
    waiting.push(resolve);
    channel!.port2.postMessage(0);
  });
}

/** What a long piece of work is told, and what it tells. */
export interface Hearing {
  /** Lets the thread go for a moment, when enough of it has been spent: `const pause = rest(); if (pause) await pause;` between its steps. */
  rest(): Promise<void> | undefined;
  /** How much of it is done (0..1). */
  say(share: number): void;
  /** False once nobody waits for it: it ends where it is. */
  on(): boolean;
}

/** Cuts long work into slices: `await rest()` between its steps goes straight on until `ms()` have been spent, then lets the thread go by `pause`. */
export function slices(ms: () => number, pause: () => Promise<void> = turn, now: () => number = () => performance.now()): () => Promise<void> | undefined {
  let from = now();
  return () => {
    if (now() - from < ms()) return undefined;
    return pause().then(() => {
      from = now();
    });
  };
}

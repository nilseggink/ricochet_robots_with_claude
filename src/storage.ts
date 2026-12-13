// Keeps the best solution per puzzle.
//
// The main copy is solutions/best-solutions.json in the repository. While
// the app runs through `npm run dev` or `npm run preview`, a small endpoint
// in vite.config.ts reads and writes that file, so you can commit it.
//
// A built copy of the app served from somewhere else has no such endpoint.
// It then shows the solutions that were in the file at build time, and keeps
// new ones in the browser's localStorage instead.

import bundled from '../solutions/best-solutions.json';

const API = '/api/best-solutions';
const LOCAL_KEY = 'ricochet-robots:best-solutions:v1';

export interface BestSolution {
  /** The moves in the notation from src/game/notation.ts, e.g. "2U 3L* 1R". */
  readonly moves: string;
  readonly count: number;
  /** ISO date-time when it was found. */
  readonly savedAt: string;
}

type Store = Record<string, BestSolution>;

let cache: Store = { ...(bundled as Store) };
let fileAvailable = false;

/** Where solutions are being saved, for the UI. */
export const storageMode = () => (fileAvailable ? 'file' : 'browser');

function readLocal(): Store {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}') as Store;
  } catch {
    return {}; // storage disabled, or the data is not valid JSON
  }
}

function writeLocal(store: Store): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(store));
  } catch {
    // Storage full or disabled: the solution is only kept until the page closes.
  }
}

/** Keeps the shorter of each pair of solutions. */
function merge(a: Store, b: Store): Store {
  const out = { ...a };
  for (const [name, s] of Object.entries(b)) if (!out[name] || s.count < out[name].count) out[name] = s;
  return out;
}

async function call(method: string, body?: unknown): Promise<Store> {
  const res = await fetch(API, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${API}: ${res.status}`);
  return (await res.json()) as Store;
}

/** Loads saved solutions. Call once at start-up, before rendering. */
export async function initStorage(): Promise<void> {
  const local = readLocal();
  try {
    cache = await call('GET');
    fileAvailable = true;
    // Move solutions that were only kept in this browser into the file.
    for (const [level, s] of Object.entries(local)) {
      if (!cache[level] || s.count < cache[level].count) cache = await call('POST', { level, moves: s.moves });
    }
  } catch {
    cache = merge(cache, local);
  }
}

export function getBest(levelName: string): BestSolution | undefined {
  return cache[levelName];
}

/**
 * Saves the solution if it beats the stored one. Returns true if it is a new
 * best. Writing the file happens in the background.
 */
export function offerSolution(levelName: string, moves: string, count: number): boolean {
  const old = cache[levelName];
  if (old && old.count <= count) return false;
  cache = { ...cache, [levelName]: { moves, count, savedAt: new Date().toISOString() } };
  if (fileAvailable) {
    call('POST', { level: levelName, moves }).then((s) => (cache = s), () => writeLocal(merge(readLocal(), cache)));
  } else {
    writeLocal(merge(readLocal(), cache));
  }
  return true;
}

export function deleteBest(levelName: string): void {
  const { [levelName]: _removed, ...rest } = cache;
  cache = rest;
  const local = readLocal();
  delete local[levelName];
  writeLocal(local);
  if (fileAvailable) call('DELETE', { level: levelName }).then((s) => (cache = s), () => {});
}

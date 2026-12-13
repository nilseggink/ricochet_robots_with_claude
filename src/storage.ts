// Saves the best solution per puzzle in the browser's localStorage, so it
// survives closing the tab or restarting the dev server.
//
// localStorage is per "origin" (scheme + host + port): `npm run dev`
// (localhost:5173) and `npm run preview` (localhost:4173) each have their
// own copy, and clearing the browser's site data deletes it.

const KEY = 'ricochet-robots:best-solutions:v1';

export interface BestSolution {
  /** The moves in the notation from src/game/notation.ts, e.g. "2U 3L* 1R". */
  readonly moves: string;
  readonly count: number;
  /** ISO date-time when it was found. */
  readonly savedAt: string;
}

type Store = Record<string, BestSolution>;

function read(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {}; // storage disabled, or the data is not valid JSON
  }
}

function write(store: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    // Storage full or disabled (e.g. some private-browsing modes): the
    // solution is simply not kept.
  }
}

export function getBest(levelName: string): BestSolution | undefined {
  return read()[levelName];
}

/** Saves the solution if it beats the stored one. Returns true if it was saved. */
export function offerSolution(levelName: string, moves: string, count: number): boolean {
  const store = read();
  const old = store[levelName];
  if (old && old.count <= count) return false;
  store[levelName] = { moves, count, savedAt: new Date().toISOString() };
  write(store);
  return true;
}

export function deleteBest(levelName: string): void {
  const store = read();
  delete store[levelName];
  write(store);
}

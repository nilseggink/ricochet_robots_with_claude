// Keeps the best solution per icon, for each puzzle.
//
// The main copy is solutions/best-solutions.json in the repository. While
// the app runs through `npm run dev` or `npm run preview`, a small endpoint
// in vite.config.ts reads and writes that file, so you can commit it.
//
// A built copy of the app served from somewhere else has no such endpoint.
// It then shows the solutions that were in the file at build time, and keeps
// new ones in the browser's localStorage instead.

import bundled from '../solutions/best-solutions.json';
import { fullRoute, improvedIcons, legsOf, mergeLegs, mergeStores, upgradeStore, type BestLegs, type Store } from './game/best';
import { levels } from './game/levels';
import type { Level } from './game/types';

const API = '/api/best-solutions';
const LOCAL_KEY = 'ricochet-robots:best-solutions:v1';

let cache: Store = upgradeStore(bundled, levels);
let fileAvailable = false;

/** Where solutions are being saved, for the UI. */
export const storageMode = () => (fileAvailable ? 'file' : 'browser');

function readLocal(): Store {
  try {
    return upgradeStore(JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}'), levels);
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
    for (const [level, legs] of Object.entries(local)) {
      for (const id of improvedIcons(cache[level] ?? {}, legs)) {
        cache = await call('POST', { level, moves: fullRoute(legs[id]) });
      }
    }
  } catch {
    cache = mergeStores(cache, local);
  }
}

/** The saved legs of a puzzle, by icon id. */
export function getBest(levelName: string): BestLegs {
  return cache[levelName] ?? {};
}

export interface SaveResult {
  /** Icons that got a new or better save. */
  readonly icons: string[];
  /** Resolves to where the saves ended up. */
  readonly saved: Promise<string>;
}

/**
 * Saves every icon that `moves` (played from the start) collects in fewer
 * moves than its saved leg. Returns null if there is no such icon.
 */
export function offerMoves(level: Level, moves: string): SaveResult | null {
  const old = getBest(level.name);
  const found = legsOf(level, moves, new Date().toISOString());
  const icons = improvedIcons(old, found);
  if (icons.length === 0) return null;
  cache = { ...cache, [level.name]: mergeLegs(old, found) };

  const saveLocal = (why: string) => {
    writeLocal(mergeStores(readLocal(), cache));
    return `saved in this browser only (${why})`;
  };
  const saved = fileAvailable
    ? call('POST', { level: level.name, moves }).then(
        (s) => {
          // Merge rather than replace: a later icon may have been saved
          // here while this request was on its way.
          cache = mergeStores(s, cache);
          return 'saved to solutions/best-solutions.json';
        },
        (err: Error) => saveLocal(`could not write the file: ${err.message}`),
      )
    : Promise.resolve(saveLocal('the app is not running through npm run dev'));
  return { icons, saved };
}

/** Deletes the save for one icon. */
export function deleteBest(levelName: string, icon: string): void {
  const without = (store: Store): Store => {
    const { [icon]: _removed, ...rest } = store[levelName] ?? {};
    return { ...store, [levelName]: rest };
  };
  cache = without(cache);
  writeLocal(without(readLocal()));
  if (fileAvailable) call('DELETE', { level: levelName, icon }).catch(() => {});
}

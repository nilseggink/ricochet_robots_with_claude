// The best solution per icon: which moves collected it, and which saves a new
// attempt improves. Pure logic, shared by the page (src/storage.ts) and the
// dev server (vite.config.ts), so both follow the same rules.

import { createBoard, createInitialState, applyMove } from './board';
import { formatMove, parseMoves } from './notation';
import type { Level } from './types';

/** The fewest moves found so far for one icon, counted from the previous icon. */
export interface BestLeg {
  /** The moves for this icon only, e.g. "2U 3L*". */
  readonly moves: string;
  /** How many moves that is. This is what gets compared. */
  readonly count: number;
  /**
   * The moves played before this leg, from the start of the puzzle. The leg
   * depends on where the robots stood, so it only works after these moves.
   */
  readonly before: string;
  /** ISO date-time when it was found. */
  readonly savedAt: string;
}

/** Best legs of one puzzle, by icon id. */
export type BestLegs = Readonly<Record<string, BestLeg>>;
/** Best legs of every puzzle, by puzzle name. */
export type Store = Readonly<Record<string, BestLegs>>;

/** All moves from the start of the puzzle up to and including this leg. */
export const fullRoute = (leg: BestLeg): string => `${leg.before} ${leg.moves}`.trim();

/**
 * Replays `text` from the start of the puzzle and returns one leg for each
 * icon it collects. Stops at a move that is not possible; the legs before it
 * are still valid. Throws if the text is not in the move notation.
 */
export function legsOf(level: Level, text: string, savedAt: string): BestLegs {
  const board = createBoard(level);
  const legs: Record<string, BestLeg> = {};
  let state = createInitialState(level);
  let before: string[] = [];
  let leg: string[] = [];
  for (const move of parseMoves(text)) {
    const next = move.robot < state.robots.length ? applyMove(board, state, move) : null;
    if (!next) break;
    const collected = next.collected > state.collected;
    leg.push(formatMove(move, collected));
    if (collected) {
      legs[level.order[state.collected]] = {
        moves: leg.join(' '),
        count: leg.length,
        before: before.join(' '),
        savedAt,
      };
      before = [...before, ...leg];
      leg = [];
    }
    state = next;
  }
  return legs;
}

/** The ids of the icons for which `found` has fewer moves than `saved`, or that have no save yet. */
export function improvedIcons(saved: BestLegs, found: BestLegs): string[] {
  return Object.keys(found).filter((id) => !saved[id] || found[id].count < saved[id].count);
}

/** Per icon, the leg with the fewest moves. On a tie the saved one stays. */
export function mergeLegs(saved: BestLegs, found: BestLegs): BestLegs {
  const out: Record<string, BestLeg> = { ...saved };
  for (const id of improvedIcons(saved, found)) out[id] = found[id];
  return out;
}

export function mergeStores(a: Store, b: Store): Store {
  const out: Record<string, BestLegs> = { ...a };
  for (const [name, legs] of Object.entries(b)) out[name] = mergeLegs(out[name] ?? {}, legs);
  return out;
}

/**
 * Reads saved data. Earlier versions kept one complete solution per puzzle,
 * { moves, count, savedAt }; those are split into one leg per icon.
 */
export function upgradeStore(raw: unknown, levels: readonly Level[]): Store {
  const out: Record<string, BestLegs> = {};
  for (const [name, entry] of Object.entries((raw ?? {}) as Record<string, any>)) {
    const level = levels.find((l) => l.name === name);
    if (level && typeof entry?.moves === 'string') {
      try {
        out[name] = legsOf(level, entry.moves, entry.savedAt);
      } catch {
        // Not in the move notation, so there is nothing to keep.
      }
    } else {
      out[name] = entry;
    }
  }
  return out;
}

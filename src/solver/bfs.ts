// Breadth-first search for the next icon, as specified by Nils:
// - A state is the position of every robot plus which icon is next.
// - A move is possible only if it changes the state (applyMove returns null
//   otherwise, which also covers a robot that would circle the board forever).
// - Only the robot of the icon's colour picks it up, and only by stopping on it
//   (both rules live in applyMove in src/game/board.ts).
// - States already seen are skipped.
// - The search stops at the first solution or after maxDepth moves.
//
// BFS explores all states one move away, then all two moves away, and so on,
// so the first solution it finds uses the fewest moves.
// See https://en.wikipedia.org/wiki/Breadth-first_search

import { applyMove } from '../game/board';
import type { Board, GameState, Move } from '../game/types';
import { DIRECTIONS } from '../game/types';

/** A compact string for a state: next icon, then each robot's row and column. */
export function stateKey(state: GameState): string {
  return state.collected + ':' + state.robots.map((r) => `${r.pos.row},${r.pos.col}`).join(';');
}

export interface SearchResult {
  /** The moves of a shortest solution, or null if none within maxDepth. */
  readonly moves: readonly Move[] | null;
  /** How many distinct states the search stored. */
  readonly statesSeen: number;
}

export function solveNextIcon(board: Board, start: GameState, maxDepth: number): SearchResult {
  const goal = start.collected + 1;
  const seen = new Set<string>([stateKey(start)]);
  // Each entry keeps the path that led to it, so a solution can be read back.
  let layer: { state: GameState; path: Move[] }[] = [{ state: start, path: [] }];

  for (let depth = 1; depth <= maxDepth && layer.length > 0; depth++) {
    const next: typeof layer = [];
    for (const { state, path } of layer) {
      for (let robot = 0; robot < state.robots.length; robot++) {
        for (const dir of DIRECTIONS) {
          const move = { robot, dir };
          const after = applyMove(board, state, move);
          if (!after) continue; // the state would not change
          const newPath = [...path, move];
          if (after.collected >= goal) return { moves: newPath, statesSeen: seen.size };
          const key = stateKey(after);
          if (seen.has(key)) continue;
          seen.add(key);
          next.push({ state: after, path: newPath });
        }
      }
    }
    layer = next;
  }
  return { moves: null, statesSeen: seen.size };
}

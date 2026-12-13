// A short text notation for moves, so solutions can be shown, saved and
// typed in by hand (or printed by a solver).
//
//   <robot number><direction>   e.g. 2U = robot 2 moves up
//
// Robot numbers are the 1-based numbers shown on the board (row by row from
// the top-left). Directions are U, D, L, R. A move that picks up an icon is
// followed by `*`. Moves are separated by spaces:
//
//   2U 2L 3L 3U 3R 3D* 1D 1L*
//
// The `*` is only a reading aid: parseMoves() ignores it, because the rules
// decide by themselves whether an icon is picked up.

import { applyMove, createBoard, createInitialState, isSolved } from './board';
import type { Board, Direction, GameState, Level, Move } from './types';

const LETTER: Record<Direction, string> = { up: 'U', down: 'D', left: 'L', right: 'R' };
const FROM_LETTER: Record<string, Direction> = { U: 'up', D: 'down', L: 'left', R: 'right' };

export function formatMove(move: Move, collected = false): string {
  return `${move.robot + 1}${LETTER[move.dir]}${collected ? '*' : ''}`;
}

/** Parses "2U 3L* 1R" into moves. Throws on anything it does not understand. */
export function parseMoves(text: string): Move[] {
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const m = /^([1-9])([UDLR])\*?$/i.exec(token);
      if (!m) throw new Error(`Not a move: "${token}"`);
      return { robot: Number(m[1]) - 1, dir: FROM_LETTER[m[2].toUpperCase()] };
    });
}

/**
 * Plays moves from `start` and returns every state along the way (the first
 * is `start`), or null if a move is not possible.
 */
export function replay(board: Board, start: GameState, moves: readonly Move[]): GameState[] | null {
  const states = [start];
  for (const move of moves) {
    const prev = states[states.length - 1];
    if (move.robot >= prev.robots.length) return null;
    const next = applyMove(board, prev, move);
    if (!next) return null;
    states.push(next);
  }
  return states;
}

/** Formats moves with a `*` after each pick-up, by replaying them. */
export function formatMoves(board: Board, start: GameState, moves: readonly Move[]): string {
  const states = replay(board, start, moves);
  if (!states) throw new Error('These moves cannot be played on this board');
  return moves.map((m, i) => formatMove(m, states[i + 1].collected > states[i].collected)).join(' ');
}

/**
 * If `text` is a complete solution for the level, returns its number of
 * moves; otherwise null. Used to check solutions before they are saved.
 */
export function solutionLength(level: Level, text: string): number | null {
  try {
    const board = createBoard(level);
    const moves = parseMoves(text);
    const states = replay(board, createInitialState(level), moves);
    return states && isSolved(board, states[states.length - 1]) ? moves.length : null;
  } catch {
    return null;
  }
}

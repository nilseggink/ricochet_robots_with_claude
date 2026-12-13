// Board and move logic. Pure functions only: nothing here touches the DOM
// or mutates its inputs. This is the module a solver should build on.

import type { Board, Direction, GameState, Level, Move, Pos, Robot } from './types';
import { DIRECTIONS } from './types';

// Each side of a cell is one bit, so a cell's walls fit in a small number.
const BIT: Record<Direction, number> = { up: 1, right: 2, down: 4, left: 8 };

const DELTA: Record<Direction, Pos> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** Builds the static board from a hand-written level. */
export function createBoard(level: Level): Board {
  const { rows, cols } = level;
  const walls = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

  const block = (row: number, col: number, side: Direction) => {
    if (row >= 0 && row < rows && col >= 0 && col < cols) walls[row][col] |= BIT[side];
  };

  // The outer edge is always a wall.
  for (let c = 0; c < cols; c++) {
    block(0, c, 'up');
    block(rows - 1, c, 'down');
  }
  for (let r = 0; r < rows; r++) {
    block(r, 0, 'left');
    block(r, cols - 1, 'right');
  }

  // A wall belongs to two cells, so mark it on both sides.
  for (const w of level.walls) {
    block(w.row, w.col, w.side);
    const d = DELTA[w.side];
    block(w.row + d.row, w.col + d.col, OPPOSITE[w.side]);
  }

  const letters = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => level.letters?.[r]?.[c] ?? ''),
  );

  return { rows, cols, walls, letters, icons: level.icons, order: level.order };
}

/**
 * Robots are numbered by where they start, reading row by row (top to
 * bottom, then left to right). Robot 0 is the first one found that way.
 */
export function createInitialState(level: Level): GameState {
  const robots = [...level.robots].sort((a, b) => a.pos.row - b.pos.row || a.pos.col - b.pos.col);
  return { robots, collected: 0, moves: 0 };
}

export function hasWall(board: Board, pos: Pos, side: Direction): boolean {
  return (board.walls[pos.row][pos.col] & BIT[side]) !== 0;
}

function robotAt(robots: readonly Robot[], row: number, col: number): boolean {
  return robots.some((r) => r.pos.row === row && r.pos.col === col);
}

/**
 * Where a robot ends up if it slides in `dir`: it keeps going until the next
 * step would cross a wall or land on another robot. Icons never block.
 */
export function slide(board: Board, robots: readonly Robot[], index: number, dir: Direction): Pos {
  const d = DELTA[dir];
  let { row, col } = robots[index].pos;
  while (!hasWall(board, { row, col }, dir) && !robotAt(robots, row + d.row, col + d.col)) {
    row += d.row;
    col += d.col;
  }
  return { row, col };
}

/** The icon that must be collected next, or undefined when all are collected. */
export function nextTarget(board: Board, state: GameState) {
  const id = board.order[state.collected];
  return board.icons.find((i) => i.id === id);
}

export function isSolved(board: Board, state: GameState): boolean {
  return state.collected >= board.order.length;
}

/**
 * Applies a move and returns the new state, or `null` if the robot cannot
 * move in that direction (so it does not count as a move).
 * An icon is collected only if it is the next target, the robot's colour
 * matches, and the robot *stops* on it.
 */
export function applyMove(board: Board, state: GameState, move: Move): GameState | null {
  const from = state.robots[move.robot].pos;
  const to = slide(board, state.robots, move.robot, move.dir);
  if (to.row === from.row && to.col === from.col) return null;

  const robots = state.robots.map((r, i) => (i === move.robot ? { ...r, pos: to } : r));
  const mover = robots[move.robot];
  const target = nextTarget(board, state);
  const collects =
    target !== undefined &&
    target.colour === mover.colour &&
    target.pos.row === to.row &&
    target.pos.col === to.col;

  return {
    robots,
    collected: state.collected + (collects ? 1 : 0),
    moves: state.moves + 1,
  };
}

/** Every move that actually changes the state. Handy as a solver's neighbour function. */
export function legalMoves(board: Board, state: GameState): Move[] {
  const moves: Move[] = [];
  state.robots.forEach((_, robot) => {
    for (const dir of DIRECTIONS) {
      if (applyMove(board, state, { robot, dir })) moves.push({ robot, dir });
    }
  });
  return moves;
}

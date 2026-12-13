// Board and move logic. Pure functions only: nothing here touches the DOM
// or mutates its inputs. This is the module a solver should build on.

import type { Board, Direction, GameState, Level, Move, Pos, Robot, Wrap } from './types';
import { DIRECTIONS } from './types';

// Each side of a cell is one bit, so a cell's walls fit in a small number.
const BIT: Record<Direction, number> = { up: 1, right: 2, down: 4, left: 8 };

const DELTA: Record<Direction, Pos> = {
  up: { row: -1, col: 0 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
  right: { row: 0, col: 1 },
};

export const OPPOSITE: Record<Direction, Direction> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** Builds the static board from a hand-written level. */
export function createBoard(level: Level): Board {
  const { rows, cols } = level;
  const wrap: Wrap = { leftRight: 'none', topBottom: 'none', ...level.wrap };
  const walls = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

  const block = (row: number, col: number, side: Direction) => {
    if (row >= 0 && row < rows && col >= 0 && col < cols) walls[row][col] |= BIT[side];
  };

  // A side that does not wrap is a solid wall.
  if (wrap.topBottom === 'none') {
    for (let c = 0; c < cols; c++) {
      block(0, c, 'up');
      block(rows - 1, c, 'down');
    }
  }
  if (wrap.leftRight === 'none') {
    for (let r = 0; r < rows; r++) {
      block(r, 0, 'left');
      block(r, cols - 1, 'right');
    }
  }

  // An inner wall belongs to two cells, so mark it on both sides.
  // (For a wall on the outer edge the neighbour is off the board and is skipped.)
  for (const w of level.walls) {
    block(w.row, w.col, w.side);
    const d = DELTA[w.side];
    block(w.row + d.row, w.col + d.col, OPPOSITE[w.side]);
  }

  const letters = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => level.letters?.[r]?.[c] ?? ''),
  );

  return { rows, cols, walls, letters, icons: level.icons, order: level.order, wrap };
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

/**
 * The cell next to `pos` in direction `dir`, or null if a wall is in the way.
 * Crossing a wrapping outer edge lands on the opposite side of the board.
 * That crossing is blocked if either side of it has a wall: the two edges
 * are really the same edge, drawn twice.
 */
export function step(board: Board, pos: Pos, dir: Direction): Pos | null {
  if (hasWall(board, pos, dir)) return null;
  const d = DELTA[dir];
  let row = pos.row + d.row;
  let col = pos.col + d.col;
  if (row >= 0 && row < board.rows && col >= 0 && col < board.cols) return { row, col };

  if (dir === 'left' || dir === 'right') {
    if (board.wrap.leftRight === 'none') return null;
    col = (col + board.cols) % board.cols;
    if (board.wrap.leftRight === 'reversed') row = board.rows - 1 - row;
  } else {
    if (board.wrap.topBottom === 'none') return null;
    row = (row + board.rows) % board.rows;
    if (board.wrap.topBottom === 'reversed') col = board.cols - 1 - col;
  }
  const entry = { row, col };
  return hasWall(board, entry, OPPOSITE[dir]) ? null : entry;
}

function robotAt(robots: readonly Robot[], pos: Pos, except: number): boolean {
  return robots.some((r, i) => i !== except && r.pos.row === pos.row && r.pos.col === pos.col);
}

/**
 * Every cell a robot passes through when it slides in `dir`, starting with
 * where it is now and ending where it stops. It keeps going until the next
 * step would cross a wall or land on another robot. Icons never block.
 *
 * On a wrapping board a robot can circle forever if nothing stops it.
 * That counts as "can't move": the path is then just the start cell.
 */
export function slidePath(board: Board, robots: readonly Robot[], index: number, dir: Direction): Pos[] {
  const start = robots[index].pos;
  const path: Pos[] = [start];
  const seen = new Set<number>([start.row * board.cols + start.col]);
  let pos = start;
  for (;;) {
    const next = step(board, pos, dir);
    if (!next || robotAt(robots, next, index)) return path;
    const key = next.row * board.cols + next.col;
    if (seen.has(key)) return [start]; // endless loop
    seen.add(key);
    path.push(next);
    pos = next;
  }
}

/** Where a robot ends up if it slides in `dir`. */
export function slide(board: Board, robots: readonly Robot[], index: number, dir: Direction): Pos {
  const path = slidePath(board, robots, index, dir);
  return path[path.length - 1];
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

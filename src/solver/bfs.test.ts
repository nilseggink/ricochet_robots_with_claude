import { describe, expect, it } from 'vitest';
import { applyMove, createBoard, createInitialState } from '../game/board';
import type { Level } from '../game/types';
import { solveNextIcon } from './bfs';

// A tiny 3×3 board with one robot and the target in the opposite corner.
const tiny: Level = {
  name: 'tiny',
  rows: 3,
  cols: 3,
  walls: [],
  robots: [{ colour: 'red', pos: { row: 0, col: 0 } }],
  icons: [{ id: 'red-music', shape: 'music', colour: 'red', pos: { row: 2, col: 2 } }],
  order: ['red-music'],
};

describe('solveNextIcon', () => {
  it('finds a shortest solution', () => {
    const board = createBoard(tiny);
    const start = createInitialState(tiny);
    const { moves } = solveNextIcon(board, start, 6);
    expect(moves).toHaveLength(2);
    let state = start;
    for (const m of moves!) state = applyMove(board, state, m)!;
    expect(state.collected).toBe(1);
  });

  it('gives up after the depth limit', () => {
    const board = createBoard(tiny);
    expect(solveNextIcon(board, createInitialState(tiny), 1).moves).toBeNull();
  });
});

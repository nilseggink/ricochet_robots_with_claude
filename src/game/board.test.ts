import { describe, expect, it } from 'vitest';
import { applyMove, createBoard, createInitialState, legalMoves, slide } from './board';
import { exampleLevel } from './levels';
import type { Level } from './types';

const board = createBoard(exampleLevel);
const start = createInitialState(exampleLevel);
const BLUE = 0;
const GREEN = 1;

describe('slide', () => {
  it('stops at the outer wall', () => {
    expect(slide(board, start.robots, BLUE, 'right')).toEqual({ row: 0, col: 5 });
  });

  it('stops at an inner wall', () => {
    // The wall between columns 1 and 2 in the top row blocks blue going left.
    expect(slide(board, start.robots, BLUE, 'left')).toEqual({ row: 0, col: 2 });
    // The wall under row 1 blocks blue going down.
    expect(slide(board, start.robots, BLUE, 'down')).toEqual({ row: 1, col: 2 });
  });

  it('stops in front of another robot', () => {
    const robots = [
      { colour: 'blue' as const, pos: { row: 2, col: 0 } },
      { colour: 'green' as const, pos: { row: 2, col: 4 } },
    ];
    expect(slide(board, robots, 0, 'right')).toEqual({ row: 2, col: 3 });
  });
});

describe('applyMove', () => {
  it('returns null when the robot cannot move', () => {
    expect(applyMove(board, start, { robot: BLUE, dir: 'up' })).toBeNull();
  });

  it('does not mutate the old state', () => {
    const next = applyMove(board, start, { robot: GREEN, dir: 'left' })!;
    expect(next.robots[GREEN].pos).toEqual({ row: 2, col: 0 });
    expect(start.robots[GREEN].pos).toEqual({ row: 2, col: 2 });
    expect(next.moves).toBe(1);
  });

  it('collects only the next icon, with the right colour, when stopping on it', () => {
    const level: Level = {
      name: 'test',
      rows: 1,
      cols: 4,
      walls: [],
      robots: [
        { colour: 'blue', pos: { row: 0, col: 0 } },
        { colour: 'green', pos: { row: 0, col: 3 } },
      ],
      icons: [
        { id: 'a', shape: 'play', colour: 'blue', pos: { row: 0, col: 2 } },
        { id: 'b', shape: 'book', colour: 'blue', pos: { row: 0, col: 1 } },
      ],
      order: ['a', 'b'],
    };
    const b = createBoard(level);
    let s = createInitialState(level);
    // Blue slides over 'b' (not collected: it only slides over it) and stops on 'a'.
    s = applyMove(b, s, { robot: 0, dir: 'right' })!;
    expect(s.robots[0].pos).toEqual({ row: 0, col: 2 });
    expect(s.collected).toBe(1);
  });

  it('does not collect an icon of another colour', () => {
    const level: Level = {
      name: 'test',
      rows: 1,
      cols: 2,
      walls: [],
      robots: [{ colour: 'green', pos: { row: 0, col: 0 } }],
      icons: [{ id: 'a', shape: 'play', colour: 'blue', pos: { row: 0, col: 1 } }],
      order: ['a'],
    };
    const b = createBoard(level);
    const s = applyMove(b, createInitialState(level), { robot: 0, dir: 'right' })!;
    expect(s.collected).toBe(0);
  });
});

describe('legalMoves', () => {
  it('lists only moves that change the board', () => {
    const moves = legalMoves(board, start);
    expect(moves).not.toContainEqual({ robot: BLUE, dir: 'up' });
    expect(moves).toContainEqual({ robot: GREEN, dir: 'left' });
  });
});

describe('createInitialState', () => {
  it('numbers robots row by row from the top-left', () => {
    const level: Level = {
      ...exampleLevel,
      robots: [
        { colour: 'green', pos: { row: 2, col: 2 } },
        { colour: 'blue', pos: { row: 0, col: 4 } },
        { colour: 'blue', pos: { row: 0, col: 1 } },
      ],
    };
    const s = createInitialState(level);
    expect(s.robots.map((r) => r.pos)).toEqual([
      { row: 0, col: 1 },
      { row: 0, col: 4 },
      { row: 2, col: 2 },
    ]);
  });
});

describe('wrapping edges', () => {
  const base = {
    name: 'wrap',
    rows: 3,
    cols: 3,
    walls: [],
    icons: [],
    order: [],
  };
  const one = (row: number, col: number) => [{ colour: 'blue' as const, pos: { row, col } }];
  // A second robot to stop the first one after it wraps around.
  const two = (a: [number, number], b: [number, number]) => [
    { colour: 'blue' as const, pos: { row: a[0], col: a[1] } },
    { colour: 'green' as const, pos: { row: b[0], col: b[1] } },
  ];

  it("'same' comes back in on the same row", () => {
    const b = createBoard({ ...base, robots: [], wrap: { leftRight: 'same' } });
    expect(slide(b, two([0, 0], [0, 1]), 0, 'left')).toEqual({ row: 0, col: 2 });
  });

  it("'reversed' comes back in mirrored", () => {
    const b = createBoard({ ...base, robots: [], wrap: { leftRight: 'reversed' } });
    // Leaves the left side in row 0, comes back on the right side in row 2,
    // and stops in front of the robot at row 2, column 0.
    expect(slide(b, two([0, 0], [2, 0]), 0, 'left')).toEqual({ row: 2, col: 1 });
  });

  it('a wall on either side of a wrapping edge blocks the crossing', () => {
    const b = createBoard({
      ...base,
      robots: [],
      wrap: { leftRight: 'same' },
      walls: [{ row: 0, col: 2, side: 'right' }],
    });
    expect(slide(b, one(0, 0), 0, 'left')).toEqual({ row: 0, col: 0 });
    expect(slide(b, one(0, 0), 0, 'right')).toEqual({ row: 0, col: 2 });
  });

  it('a robot that would circle forever cannot move', () => {
    const b = createBoard({ ...base, robots: [], wrap: { leftRight: 'same' } });
    expect(slide(b, one(1, 1), 0, 'right')).toEqual({ row: 1, col: 1 });
  });

  it('edges that do not wrap are walls', () => {
    const b = createBoard({ ...base, robots: [], wrap: { leftRight: 'same' } });
    expect(slide(b, one(1, 1), 0, 'up')).toEqual({ row: 0, col: 1 });
  });
});

import { describe, expect, it } from 'vitest';
import { createBoard, createInitialState } from './board';
import { formatMove, formatMoves, parseMoves, replay, solutionLength } from './notation';
import type { Level } from './types';

const level: Level = {
  name: 'test',
  rows: 1,
  cols: 3,
  walls: [],
  robots: [{ colour: 'blue', pos: { row: 0, col: 0 } }],
  icons: [{ id: 'a', shape: 'play', colour: 'blue', pos: { row: 0, col: 2 } }],
  order: ['a'],
};
const board = createBoard(level);
const start = createInitialState(level);

describe('notation', () => {
  it('formats a move', () => {
    expect(formatMove({ robot: 1, dir: 'up' })).toBe('2U');
    expect(formatMove({ robot: 0, dir: 'left' }, true)).toBe('1L*');
  });

  it('parses moves and ignores the pick-up mark', () => {
    expect(parseMoves(' 2u  1L* ')).toEqual([
      { robot: 1, dir: 'up' },
      { robot: 0, dir: 'left' },
    ]);
    expect(() => parseMoves('2X')).toThrow();
  });

  it('marks pick-ups when formatting a solution', () => {
    expect(formatMoves(board, start, parseMoves('1R'))).toBe('1R*');
  });

  it('replay returns null for an impossible move', () => {
    expect(replay(board, start, parseMoves('1L'))).toBeNull();
    expect(replay(board, start, parseMoves('2R'))).toBeNull();
  });
});

describe('solutionLength', () => {
  it('counts a complete solution and rejects anything else', () => {
    expect(solutionLength(level, '1R*')).toBe(1);
    expect(solutionLength(level, '')).toBeNull();
    expect(solutionLength(level, '1L')).toBeNull();
    expect(solutionLength(level, 'nonsense')).toBeNull();
  });
});

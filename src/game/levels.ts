import type { Colour, IconShape, Level } from './types';

// Walls are listed once, on one side of one cell; createBoard() adds the
// matching side of the neighbouring cell. On a side that does not wrap, the
// whole outer edge is a wall automatically. On a side that does wrap, only
// the thick segments of the outer edge are listed.

/** Shorthand: an icon whose id is "<colour>-<shape>". */
function icon(colour: Colour, shape: IconShape, row: number, col: number) {
  return { id: `${colour}-${shape}`, shape, colour, pos: { row, col } };
}

/**
 * The example board from the first picture: 6 columns by 5 rows.
 * The picture does not say in which order the icons must be collected,
 * so `order` below is a placeholder.
 */
export const exampleLevel: Level = {
  name: 'Example board',
  rows: 5,
  cols: 6,
  letters: ['PUUOYE', 'VIGANN', 'OGREVE', 'NY ELT', 'SAKCIR'],
  walls: [
    { row: 0, col: 1, side: 'right' },
    { row: 1, col: 2, side: 'down' },
    { row: 1, col: 3, side: 'down' },
    { row: 3, col: 2, side: 'up' },
    { row: 3, col: 2, side: 'left' },
    { row: 3, col: 2, side: 'right' },
    { row: 3, col: 2, side: 'down' },
    { row: 3, col: 3, side: 'down' },
    { row: 4, col: 3, side: 'right' },
  ],
  robots: [
    { colour: 'blue', pos: { row: 0, col: 2 } },
    { colour: 'green', pos: { row: 2, col: 2 } },
  ],
  icons: [
    icon('blue', 'alien', 1, 1),
    icon('blue', 'camera', 1, 5),
    icon('green', 'speech', 1, 5),
    icon('blue', 'play', 2, 0),
    icon('blue', 'music', 2, 4),
    icon('green', 'ghost', 2, 4),
    icon('blue', 'book', 3, 4),
  ],
  order: [
    'blue-alien',
    'green-speech',
    'blue-play',
    'green-ghost',
    'blue-camera',
    'blue-book',
    'blue-music',
  ],
};

/**
 * AIVD kerstpuzzel 2026, opgave 7a: 8×7.
 * Edges labelled x1…xi on both left and right, y1…yi on top and bottom,
 * in the same order: leaving one side brings you back on the opposite side
 * in the same row or column (a torus).
 */
export const puzzleA: Level = {
  name: 'Puzzle 7a',
  rows: 7,
  cols: 8,
  wrap: { leftRight: 'same', topBottom: 'same' },
  letters: ['PUROTYBE', 'VIEAFSNN', 'DEZVGOUI', 'ADNAVOUE', 'GEEMICWE', 'JRCVNEOK', 'SAADIREL'],
  walls: [
    // Outer edge
    { row: 0, col: 5, side: 'up' },
    { row: 0, col: 6, side: 'up' },
    { row: 6, col: 2, side: 'down' },
    { row: 1, col: 0, side: 'left' },
    { row: 4, col: 7, side: 'right' },
    { row: 5, col: 7, side: 'right' },
    // Inside
    { row: 2, col: 5, side: 'up' },
    { row: 4, col: 1, side: 'up' },
    { row: 4, col: 7, side: 'up' },
    { row: 6, col: 0, side: 'up' },
    { row: 3, col: 1, side: 'left' },
    { row: 2, col: 3, side: 'left' },
    { row: 6, col: 5, side: 'left' },
    { row: 2, col: 6, side: 'left' },
  ],
  robots: [
    { colour: 'red', pos: { row: 0, col: 2 } },
    { colour: 'yellow', pos: { row: 1, col: 7 } },
    { colour: 'blue', pos: { row: 4, col: 3 } },
  ],
  icons: [
    icon('red', 'music', 0, 5),
    icon('red', 'alien', 2, 6),
    icon('blue', 'camera', 3, 4),
    icon('blue', 'ghost', 4, 5),
    icon('yellow', 'speech', 5, 2),
  ],
  order: ['blue-camera', 'red-alien', 'yellow-speech', 'red-music', 'blue-ghost'],
};

/**
 * Opgave 7b: 8×8.
 * Top and bottom are solid walls. Left is labelled x1, x2 … xi from the top,
 * right is labelled xi … x2, x1: leaving on the left in the top row brings
 * you back on the right in the bottom row (a Möbius strip).
 */
export const puzzleB: Level = {
  name: 'Puzzle 7b',
  rows: 8,
  cols: 8,
  wrap: { leftRight: 'reversed', topBottom: 'none' },
  letters: ['TKVIJASJ', 'OOTAFIQM', 'BNEITKNV', 'ERNENENL', 'ODEGTIHF', 'NWZSMUON', 'EITJAZDD', 'HPNEVERE'],
  walls: [
    // Outer edge
    { row: 0, col: 0, side: 'left' },
    { row: 5, col: 7, side: 'right' },
    // Inside
    { row: 1, col: 3, side: 'up' },
    { row: 2, col: 6, side: 'up' },
    { row: 3, col: 1, side: 'up' },
    { row: 3, col: 4, side: 'up' },
    { row: 3, col: 5, side: 'up' },
    { row: 5, col: 2, side: 'up' },
    { row: 7, col: 0, side: 'up' },
    { row: 2, col: 1, side: 'left' },
    { row: 5, col: 3, side: 'left' },
    { row: 6, col: 3, side: 'left' },
    { row: 1, col: 4, side: 'left' },
    { row: 4, col: 4, side: 'left' },
    { row: 7, col: 6, side: 'left' },
  ],
  robots: [
    { colour: 'blue', pos: { row: 1, col: 6 } },
    { colour: 'red', pos: { row: 3, col: 1 } },
    { colour: 'yellow', pos: { row: 5, col: 4 } },
  ],
  icons: [
    icon('red', 'music', 1, 0),
    icon('yellow', 'book', 2, 3),
    icon('blue', 'play', 3, 7),
    icon('yellow', 'ghost', 4, 1),
    icon('red', 'alien', 5, 5),
    icon('blue', 'camera', 7, 0),
  ],
  order: ['yellow-book', 'blue-camera', 'red-alien', 'yellow-ghost', 'red-music', 'blue-play'],
};

/**
 * Opgave 7c: 10×10.
 * Both pairs of edges are labelled in opposite order (x1…xi against xi…x1,
 * y1…yi against yi…y1), so both wrap reversed (a projective plane).
 */
export const puzzleC: Level = {
  name: 'Puzzle 7c',
  rows: 10,
  cols: 10,
  wrap: { leftRight: 'reversed', topBottom: 'reversed' },
  letters: [
    'GADPYTTKOO',
    'VLERNFBJKP',
    'NUICECXESP',
    'THDQJANNSK',
    'YRTEICURPO',
    'LEAZMIJIEA',
    'WREPVRRNBU',
    'WOXPILBSHU',
    'GBZNAASEGF',
    'HQMETMAKUJ',
  ],
  walls: [
    // Outer edge
    { row: 0, col: 0, side: 'up' },
    { row: 0, col: 3, side: 'up' },
    { row: 9, col: 6, side: 'down' },
    { row: 9, col: 9, side: 'down' },
    { row: 3, col: 0, side: 'left' },
    { row: 4, col: 0, side: 'left' },
    { row: 7, col: 0, side: 'left' },
    { row: 2, col: 9, side: 'right' },
    { row: 5, col: 9, side: 'right' },
    { row: 6, col: 9, side: 'right' },
    // Inside
    { row: 1, col: 1, side: 'up' },
    { row: 3, col: 4, side: 'up' },
    { row: 4, col: 0, side: 'up' },
    { row: 5, col: 6, side: 'up' },
    { row: 6, col: 4, side: 'up' },
    { row: 8, col: 8, side: 'up' },
    { row: 9, col: 2, side: 'up' },
    { row: 1, col: 1, side: 'left' },
    { row: 5, col: 4, side: 'left' },
    { row: 8, col: 5, side: 'left' },
    { row: 0, col: 7, side: 'left' },
    { row: 4, col: 7, side: 'left' },
    { row: 2, col: 8, side: 'left' },
  ],
  robots: [
    { colour: 'green', pos: { row: 0, col: 0 } },
    { colour: 'yellow', pos: { row: 0, col: 9 } },
    { colour: 'red', pos: { row: 9, col: 0 } },
    { colour: 'blue', pos: { row: 9, col: 9 } },
  ],
  icons: [
    icon('blue', 'camera', 1, 5),
    icon('yellow', 'ghost', 1, 8),
    icon('blue', 'play', 4, 4),
    icon('green', 'alien', 7, 6),
    icon('red', 'music', 8, 2),
  ],
  order: ['blue-play', 'yellow-ghost', 'red-music', 'green-alien', 'blue-camera'],
};

export const levels: readonly Level[] = [puzzleA, puzzleB, puzzleC, exampleLevel];

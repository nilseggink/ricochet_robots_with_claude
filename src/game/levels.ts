import type { Level } from './types';

/**
 * The example board from the reference picture: 6 columns by 5 rows.
 * Walls are listed once, on one side of one cell; createBoard() adds the
 * matching side of the neighbouring cell. The outer edge is added automatically.
 *
 * The picture does not say in which order the icons must be collected,
 * so `order` below is a placeholder. Change it to match your puzzle.
 */
export const exampleLevel: Level = {
  name: 'Example board',
  rows: 5,
  cols: 6,
  letters: ['PUUOYE', 'VIGANN', 'OGREVE', 'NY ELT', 'SAKCIR'],
  walls: [
    // Vertical wall between columns 1 and 2 in the top row.
    { row: 0, col: 1, side: 'right' },
    // Horizontal wall under the middle two cells of row 1.
    { row: 1, col: 2, side: 'down' },
    { row: 1, col: 3, side: 'down' },
    // The closed box at row 3, column 2.
    { row: 3, col: 2, side: 'up' },
    { row: 3, col: 2, side: 'left' },
    { row: 3, col: 2, side: 'right' },
    { row: 3, col: 2, side: 'down' },
    // The L-shaped wall at the bottom.
    { row: 3, col: 3, side: 'down' },
    { row: 4, col: 3, side: 'right' },
  ],
  robots: [
    { colour: 'blue', pos: { row: 0, col: 2 } },
    { colour: 'green', pos: { row: 2, col: 2 } },
  ],
  icons: [
    { id: 'alien', shape: 'alien', colour: 'blue', pos: { row: 1, col: 1 } },
    { id: 'camera', shape: 'camera', colour: 'blue', pos: { row: 1, col: 5 } },
    { id: 'speech', shape: 'speech', colour: 'green', pos: { row: 1, col: 5 } },
    { id: 'play', shape: 'play', colour: 'blue', pos: { row: 2, col: 0 } },
    { id: 'music', shape: 'music', colour: 'blue', pos: { row: 2, col: 4 } },
    { id: 'ghost', shape: 'ghost', colour: 'green', pos: { row: 2, col: 4 } },
    { id: 'book', shape: 'book', colour: 'blue', pos: { row: 3, col: 4 } },
  ],
  order: ['alien', 'speech', 'play', 'ghost', 'camera', 'book', 'music'],
};

export const levels: readonly Level[] = [exampleLevel];

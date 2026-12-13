// Core data types for the puzzle. No DOM code lives in src/game/,
// so a solver (or tests) can import these modules without a browser.

export type Direction = 'up' | 'down' | 'left' | 'right';

export const DIRECTIONS: readonly Direction[] = ['up', 'down', 'left', 'right'];

/** Colour shared by robots and icons. Add more colours here if a level needs them. */
export type Colour = 'blue' | 'green';

/** A grid position. Row 0 is the top row, column 0 is the left column. */
export interface Pos {
  readonly row: number;
  readonly col: number;
}

/** A wall on one side of a cell. A wall is shared by two neighbouring cells. */
export interface Wall {
  readonly row: number;
  readonly col: number;
  readonly side: Direction;
}

export type IconShape = 'alien' | 'camera' | 'speech' | 'play' | 'music' | 'ghost' | 'book';

export interface Icon {
  readonly id: string;
  readonly shape: IconShape;
  readonly colour: Colour;
  readonly pos: Pos;
}

export interface Robot {
  readonly colour: Colour;
  readonly pos: Pos;
}

/** A level as written by hand. See src/game/levels.ts. */
export interface Level {
  readonly name: string;
  readonly rows: number;
  readonly cols: number;
  /** Optional letter shown in the top-left corner of each cell, as rows of characters. */
  readonly letters?: readonly string[];
  readonly walls: readonly Wall[];
  readonly robots: readonly Robot[];
  readonly icons: readonly Icon[];
  /** Icon ids in the order they must be collected. */
  readonly order: readonly string[];
}

/**
 * The static part of a puzzle: it never changes during play.
 * `walls[row][col]` is a bitmask of the sides of that cell that are blocked.
 */
export interface Board {
  readonly rows: number;
  readonly cols: number;
  readonly walls: readonly (readonly number[])[];
  readonly letters: readonly (readonly string[])[];
  readonly icons: readonly Icon[];
  readonly order: readonly string[];
}

/**
 * The dynamic part of a puzzle. It is immutable: every move returns a new
 * state, which makes undo trivial and lets a solver store states freely.
 */
export interface GameState {
  readonly robots: readonly Robot[];
  /** How many icons of `board.order` have been collected so far. */
  readonly collected: number;
  readonly moves: number;
}

export interface Move {
  readonly robot: number; // index into GameState.robots
  readonly dir: Direction;
}

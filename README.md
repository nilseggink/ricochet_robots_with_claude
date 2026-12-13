# Ricochet Robots puzzle simulator

A small browser app for playing a sliding-robot puzzle, built in TypeScript and drawn with SVG. It is meant as a playground for writing your own solver.

## The puzzle

- The board is a grid with walls inside it.
- Robots move up, down, left or right, and keep sliding until they hit a wall or another robot.
- Icons are spread over the board. Robots and icons each have a colour.
- The icons must be collected in a fixed order. An icon is collected only when the robot of the same colour **stops** on it. Sliding over it does not count.

The first level is the 6×5 example board, with the letters in the cell corners. The picture did not say which order the icons go in, so the order in `src/game/levels.ts` is a placeholder (it can be solved in 29 moves). Change it to match your puzzle.

## Running it

You need [Node.js](https://nodejs.org/) 20 or newer.

```sh
npm install
npm run dev      # start a local server, then open the URL it prints
npm test         # run the unit tests for the move logic
npm run build    # type-check and build a static site into dist/
```

## Controls

- **Select a robot:** press its number (`1`, `2`, …), click it, or press `Tab` to cycle. Robots are numbered by where they start, row by row from the top-left, and the number is shown on each robot.
- **Move:** arrow keys, the on-screen arrows, or swipe on the board.
- **Undo:** `Z`, `Backspace` or the Undo button.
- **Reset:** `R` or the Reset button puts every robot back where it started and clears the collected icons and the move counter.

## How the code is organised

```
src/
  game/          pure puzzle logic, no browser code
    types.ts       data types: Level, Board, GameState, Move …
    board.ts       createBoard, slide, applyMove, legalMoves, isSolved
    levels.ts      the example level
    board.test.ts  unit tests
  ui/            drawing
    art.ts         hand-drawn SVG robots and icons
    render.ts      draws the board and moves the robots
  main.ts        input handling, undo history, side panel
```

## Key design choices

1. **TypeScript in the browser.** It runs anywhere with nothing to install, and the types catch mistakes such as a misspelt direction before you run the code. Sources: [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [Vite guide](https://vite.dev/guide/) (the dev server and build tool).
2. **SVG for drawing.** The board is made of lines, rectangles and simple shapes, which is exactly what SVG is good at. It scales sharply to any screen size. Source: [MDN SVG tutorial](https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorial).
3. **Logic separate from the screen.** Everything in `src/game/` is plain functions with no DOM code. That means a solver can import it, run it in Node or in tests, and get exactly the same rules as the app.
4. **Walls as bitmasks.** Each cell stores its four sides as four bits (`up = 1`, `right = 2`, `down = 4`, `left = 8`). Checking a wall is a single `&` operation, which matters when a solver checks millions of moves. A level lists each wall once and `createBoard` adds the matching side of the neighbouring cell. Source: [MDN bitwise AND](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Bitwise_AND).
5. **Immutable state.** `applyMove` never changes the old `GameState`; it returns a new one. Undo is then just a stack of past states, and a solver can keep states in a queue or a `Set` without them changing underneath it. The `readonly` types make TypeScript reject accidental changes. Source: [TypeScript handbook: readonly properties](https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties).
6. **Pointer events for mouse and touch.** One set of handlers covers both, so tapping and swiping work on a phone too. Source: [MDN Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events).

## Writing a solver

There is deliberately no solver here. The functions you need are in `src/game/board.ts`:

```ts
import { createBoard, createInitialState, legalMoves, applyMove, isSolved } from './game/board';
import { exampleLevel } from './game/levels';

const board = createBoard(exampleLevel);
const start = createInitialState(exampleLevel);

for (const move of legalMoves(board, start)) {
  const next = applyMove(board, start, move); // a new GameState
}
```

A good place to start is breadth-first search, which finds the shortest solution when every move costs the same. Tip: two states are "the same" for a solver if the robot positions and the number of collected icons match; the move counter does not matter. Sources: [Wikipedia: Breadth-first search](https://en.wikipedia.org/wiki/Breadth-first_search), [Wikipedia: Ricochet Robot](https://en.wikipedia.org/wiki/Ricochet_Robot).

## Adding a level

Add a `Level` object to `src/game/levels.ts`. Positions are `{ row, col }` with `{ row: 0, col: 0 }` in the top-left corner. A wall is `{ row, col, side }`, where `side` is `'up'`, `'down'`, `'left'` or `'right'`. The outer edge always has walls.

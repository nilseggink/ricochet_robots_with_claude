# Ricochet Robots puzzle simulator

A small browser app for playing a sliding-robot puzzle, built in TypeScript and drawn with SVG. It is meant as a playground for writing your own solver.

## The puzzle

- The board is a grid with walls inside it.
- Robots move up, down, left or right, and keep sliding until they hit a wall or another robot.
- Icons are spread over the board. Robots and icons each have a colour.
- The icons must be collected in a fixed order. An icon is collected only when the robot of the same colour **stops** on it. Sliding over it does not count.

### Wrapping edges

The three puzzles from the AIVD kerstpuzzel 2026 (opgave 7a, 7b and 7c) add a twist: the outer edge is open, except for its thick segments. A robot that slides off one side comes back in on the opposite side, following the labels on the edge (`x1, x2, …` for rows, `y1, y2, …` for columns):

- **7a:** both pairs of edges are labelled in the same order. Leaving on the left in row 3 brings you back on the right in row 3 (a torus).
- **7b:** the top and bottom are walls. The left and right edges are labelled in opposite order, so leaving on the left in the top row brings you back on the right in the bottom row (a Möbius strip).
- **7c:** both pairs are labelled in opposite order (a projective plane).

Two rules had to be chosen because the puzzle text does not spell them out:

- A thick segment on **either** side of a crossing blocks it, so a robot can't come back in through a wall.
- A robot that would circle the board forever, because nothing stops it, can't make that move.

Both live in `step()` and `slidePath()` in `src/game/board.ts`, so they are easy to change. Source for the shapes: [Wikipedia: Fundamental polygon](https://en.wikipedia.org/wiki/Fundamental_polygon), which shows how gluing the edges of a square in these ways gives a torus, a Möbius strip or a projective plane.

### Levels

1. Puzzle 7a, 8×7, three robots.
2. Puzzle 7b, 8×8, three robots.
3. Puzzle 7c, 10×10, four robots.
4. The 6×5 example board from the first picture.

## Running it

You need [Node.js](https://nodejs.org/) 20 or newer.

```sh
npm install
npm run dev      # start a local server, then open the URL it prints
npm test         # run the unit tests for the move logic
npm run build    # type-check and build a static site into dist/
```

## Controls

- **Switch puzzle:** the dropdown, or `N` for the next puzzle and `P` for the previous one.
- **Select a robot:** press its number (`1`, `2`, …), click it, or press `Tab` to cycle. Robots are numbered by where they start, row by row from the top-left, and the number is shown on each robot.
- **Move:** arrow keys, the on-screen arrows, or swipe on the board.
- **Undo:** `Z`, `Backspace` or the Undo button.
- **Reset:** `R` or the Reset button puts every robot back where it started and clears the collected icons and the move counter.

## Move notation, log and best solutions

Each move is written as **robot number + direction**: `U`, `D`, `L` or `R`. So `2U` means robot 2 moves up. A `*` after a move means that move picked up an icon. Moves are separated by spaces:

```
2U 2L 3L 3U 3R 3D* 1D 1L*
```

The panel on the right has two tabs:

- **Moves:** this attempt, one line per icon, with the number of moves each one took. *Copy moves* copies the whole line. *Play moves from the start* resets the puzzle and plays moves that you type or paste in, for example the output of your solver. The `*` is optional there.
- **Best solutions:** the fewest moves for each icon, counted from the previous icon. It is saved automatically as soon as you collect an icon in fewer moves than before; you don't have to finish the puzzle. Each icon is compared by itself, so the total number of moves doesn't matter. *Load* plays the route from the start up to that icon, and Undo then steps back through it.

A saved leg depends on where the robots stood when it began. The best legs of two icons can therefore come from different routes, and may not fit together into one solution. That is why each save also keeps the moves that came before it.

The best solutions are saved in **`solutions/best-solutions.json`** in this repository, so you can commit them. One entry per icon, for example:

```json
{
  "Some puzzle": {
    "red-alien": { "moves": "1D 1L*", "count": 2, "before": "2U 3D*", "savedAt": "2026-12-25T12:00:00.000Z" }
  }
}
```

`count` is the length of `moves`, and `before` holds the moves from the start up to the previous icon. Files from earlier versions, with one complete solution per puzzle, are split into icons when they are read and rewritten at the next save.

How that works: a web page is not allowed to write files on your computer, for security. But `npm run dev` and `npm run preview` run a small server in Node on your own computer, and Node can. A plugin in `vite.config.ts` adds an endpoint, `/api/best-solutions`, to that server. The app sends each new best solution there, and the server writes the file. Before saving, the server replays the moves itself and saves an icon only if the moves really collect it and there are fewer of them than in the saved leg. So it only adds checked solutions, even if two tabs are open. Sources: [Vite: Plugin API, configureServer](https://vite.dev/guide/api-plugin.html#configureserver), [MDN: File System API](https://developer.mozilla.org/en-US/docs/Web/API/File_System_API), which explains the browser's limits on file access.

**Fallback.** A built copy of the app hosted somewhere else (from `dist/`) has no such server. It then shows the solutions that were in the file when it was built, and keeps new ones in the browser's `localStorage`. These stay in that browser only and are lost if you clear its site data. Solutions that the previous version of this app kept in `localStorage` at the same address are copied into the file the first time you run the new version. The *Best solutions* tab says which of the two is in use. Source: [MDN: Window.localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage).

The bar above the board shows the icons in the order they must be collected. The next one is outlined, and each collected icon gets a checkmark with the number of moves it took underneath. The side panel shows the total number of moves and the moves since the last icon was picked up.

## How the code is organised

```
src/
  game/          pure puzzle logic, no browser code
    types.ts       data types: Level, Board, GameState, Move …
    board.ts       createBoard, slide, applyMove, legalMoves, isSolved
    levels.ts      the puzzles
    notation.ts    formatMove, parseMoves, replay: the move notation
    best.ts        splits moves per icon and decides which saves improve
    *.test.ts      unit tests
  ui/            drawing
    art.ts         hand-drawn SVG robots and icons
    render.ts      draws the board and moves the robots
  storage.ts     loads and saves best solutions (file, or localStorage as a fallback)
  main.ts        input handling, undo history, side panel, move log
solutions/
  best-solutions.json   the best solution per icon, for each puzzle
vite.config.ts   dev-server endpoint that writes best-solutions.json
```

## Key design choices

1. **TypeScript in the browser.** It runs anywhere with nothing to install, and the types catch mistakes such as a misspelt direction before you run the code. Sources: [TypeScript handbook](https://www.typescriptlang.org/docs/handbook/intro.html), [Vite guide](https://vite.dev/guide/) (the dev server and build tool).
2. **SVG for drawing.** The board is made of lines, rectangles and simple shapes, which is exactly what SVG is good at. It scales sharply to any screen size. Source: [MDN SVG tutorial](https://developer.mozilla.org/en-US/docs/Web/SVG/Tutorial).
3. **Logic separate from the screen.** Everything in `src/game/` is plain functions with no DOM code. That means a solver can import it, run it in Node or in tests, and get exactly the same rules as the app.
4. **Walls as bitmasks.** Each cell stores its four sides as four bits (`up = 1`, `right = 2`, `down = 4`, `left = 8`). Checking a wall is a single `&` operation, which matters when a solver checks millions of moves. A level lists each wall once and `createBoard` adds the matching side of the neighbouring cell. Source: [MDN bitwise AND](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Bitwise_AND).
5. **Immutable state.** `applyMove` never changes the old `GameState`; it returns a new one. Undo is then just a stack of past states, and a solver can keep states in a queue or a `Set` without them changing underneath it. The `readonly` types make TypeScript reject accidental changes. Source: [TypeScript handbook: readonly properties](https://www.typescriptlang.org/docs/handbook/2/objects.html#readonly-properties).
6. **Counters from the undo history.** The moves since the last icon, and the moves each icon took, are worked out from the history of states rather than stored in `GameState`. That keeps the state a solver has to store as small as possible.
7. **CSS animations.** Sliding robots use a CSS `transition`; the pick-up pop and the checkmark use `@keyframes`. The checkmark "draws itself" by animating `stroke-dashoffset`. A robot that crosses a wrapping edge jumps instead of sliding, because sliding would show it moving the wrong way across the board. Sources: [MDN: Using CSS animations](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations/Using_CSS_animations), [MDN: stroke-dashoffset](https://developer.mozilla.org/en-US/docs/Web/SVG/Attribute/stroke-dashoffset).
8. **Pointer events for mouse and touch.** One set of handlers covers both, so tapping and swiping work on a phone too. Source: [MDN Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events).

## Writing a solver

There is deliberately no solver here. The functions you need are in `src/game/board.ts`:

```ts
import { createBoard, createInitialState, legalMoves, applyMove, isSolved } from './game/board';
import { puzzleA } from './game/levels';

const board = createBoard(puzzleA);
const start = createInitialState(puzzleA);

for (const move of legalMoves(board, start)) {
  const next = applyMove(board, start, move); // a new GameState
}
```

To check a solver's answer, print it with `formatMoves()` from `src/game/notation.ts` and paste it into *Play moves from the start*.

A good place to start is breadth-first search, which finds the shortest solution when every move costs the same. Tip: two states are "the same" for a solver if the robot positions and the number of collected icons match; the move counter does not matter. Sources: [Wikipedia: Breadth-first search](https://en.wikipedia.org/wiki/Breadth-first_search), [Wikipedia: Ricochet Robot](https://en.wikipedia.org/wiki/Ricochet_Robot).

## Adding a level

Add a `Level` object to `src/game/levels.ts`. Positions are `{ row, col }` with `{ row: 0, col: 0 }` in the top-left corner. A wall is `{ row, col, side }`, where `side` is `'up'`, `'down'`, `'left'` or `'right'`. Set `wrap: { leftRight, topBottom }` to `'none'`, `'same'` or `'reversed'`. On a side with `'none'` (the default) the whole outer edge is a wall; on a wrapping side, list the thick outer segments as walls.

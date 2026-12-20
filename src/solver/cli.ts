// Runs the solver on the first icon of puzzle 7a.
// By default it only says whether a solution shorter than 6 moves exists,
// so it gives nothing else away. Add --details to see the moves.
//
//   npm run solve
//   npm run solve -- --details

import { createBoard, createInitialState } from '../game/board';
import { puzzleA } from '../game/levels';
import { formatMove } from '../game/notation';
import { solveNextIcon } from './bfs';

// The tsconfig targets the browser, so tell TypeScript about Node's process.
declare const process: { argv: string[] };

const LIMIT = 6;
const board = createBoard(puzzleA);
const start = createInitialState(puzzleA);
const { moves, statesSeen } = solveNextIcon(board, start, LIMIT);

const below = moves !== null && moves.length < LIMIT;
console.log(`${puzzleA.name}, first icon: optimum below ${LIMIT} moves? ${below ? 'yes' : 'no'}`);

if (process.argv.includes('--details')) {
  console.log(`States seen: ${statesSeen}`);
  console.log(moves ? `Shortest (${moves.length}): ${moves.map((m) => formatMove(m)).join(' ')}` : `No solution within ${LIMIT} moves.`);
}

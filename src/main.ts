// Wires the pure game logic to the page: input, undo history and the side panel.

import './style.css';
import { applyMove, createBoard, createInitialState, isSolved } from './game/board';
import { levels } from './game/levels';
import type { Direction, GameState } from './game/types';
import { iconSvg } from './ui/art';
import { BoardView } from './ui/render';

const level = levels[0];
const board = createBoard(level);

// Undo is a stack of past states. Because states are immutable, we can
// simply keep the old objects around.
let history: GameState[] = [createInitialState(level)];
let selected = 0;

const current = () => history[history.length - 1];

const view = new BoardView(board, current());
document.querySelector('#board')!.appendChild(view.svg);

const movesEl = document.querySelector<HTMLElement>('#moves')!;
const targetsEl = document.querySelector<HTMLElement>('#targets')!;
const statusEl = document.querySelector<HTMLElement>('#status')!;
document.querySelector('#level-name')!.textContent = level.name;

function render(): void {
  const state = current();
  view.update(state, selected);
  movesEl.textContent = String(state.moves);
  targetsEl.innerHTML = board.order
    .map((id, i) => {
      const icon = board.icons.find((ic) => ic.id === id)!;
      const cls = i < state.collected ? 'done' : i === state.collected ? 'next' : '';
      return `<li class="${cls}" title="${icon.colour} ${icon.shape}">
        <svg viewBox="0 0 100 100">${iconSvg(icon.shape, icon.colour)}</svg></li>`;
    })
    .join('');
  statusEl.textContent = isSolved(board, state)
    ? `Solved in ${state.moves} moves!`
    : `Collect icon ${state.collected + 1} of ${board.order.length}`;
}

function move(dir: Direction): void {
  if (isSolved(board, current())) return;
  const next = applyMove(board, current(), { robot: selected, dir });
  if (next) {
    history.push(next);
    render();
  }
}

function undo(): void {
  if (history.length > 1) {
    history.pop();
    render();
  }
}

function reset(): void {
  history = [history[0]];
  render();
}

function select(index: number): void {
  selected = index;
  render();
}

// Keyboard: arrows move, number keys (or Tab) pick a robot, Z/Backspace undo,
// R resets to the starting position.
const KEY_DIR: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
/** The robot number (1-9) for a key press, from the top row or the number pad. */
function robotNumber(e: KeyboardEvent): number | undefined {
  // e.code names the physical key, so this also works on layouts such as
  // AZERTY where the top-row digits need Shift.
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code) ?? /^([1-9])$/.exec(e.key);
  return m ? Number(m[1]) : undefined;
}

window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
  const robots = current().robots.length;
  const key = e.key.toLowerCase(); // so Caps Lock or Shift does not matter
  const num = robotNumber(e);
  if (KEY_DIR[e.key]) move(KEY_DIR[e.key]);
  else if (num !== undefined) {
    if (num <= robots) select(num - 1);
  } else if (e.key === 'Tab') select((selected + (e.shiftKey ? robots - 1 : 1)) % robots);
  else if (key === 'z' || e.key === 'Backspace') undo();
  else if (key === 'r') reset();
  else return;
  e.preventDefault();
});

// Mouse and touch: tap a robot to select it, swipe anywhere on the board to move.
let start: { x: number; y: number } | null = null;
view.svg.addEventListener('pointerdown', (e) => {
  const robot = view.robotFromEvent(e);
  if (robot !== undefined) select(robot);
  start = { x: e.clientX, y: e.clientY };
});
view.svg.addEventListener('pointerup', (e) => {
  if (!start) return;
  const dx = e.clientX - start.x;
  const dy = e.clientY - start.y;
  start = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; // a tap, not a swipe
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
});

// On-screen buttons.
document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) =>
  btn.addEventListener('click', () => move(btn.dataset.dir as Direction)),
);
document.querySelector('#undo')!.addEventListener('click', undo);
document.querySelector('#reset')!.addEventListener('click', reset);

render();

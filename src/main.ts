// Wires the pure game logic to the page: input, puzzle switching, undo
// history, the target bar and the side panel.

import './style.css';
import { applyMove, createBoard, createInitialState, isSolved, slidePath } from './game/board';
import { levels } from './game/levels';
import type { Board, Direction, GameState } from './game/types';
import { iconSvg } from './ui/art';
import { BoardView, type UpdateOptions } from './ui/render';

const boardEl = document.querySelector<HTMLElement>('#board')!;
const movesEl = document.querySelector<HTMLElement>('#moves')!;
const sinceEl = document.querySelector<HTMLElement>('#since')!;
const targetsEl = document.querySelector<HTMLElement>('#targets')!;
const statusEl = document.querySelector<HTMLElement>('#status')!;
const levelSelect = document.querySelector<HTMLSelectElement>('#level')!;

levelSelect.innerHTML = levels.map((l, i) => `<option value="${i}">${l.name}</option>`).join('');

let levelIndex = 0;
let board: Board;
let view: BoardView;
// Undo is a stack of past states. Because states are immutable, we can
// simply keep the old objects around.
let history: GameState[];
let selected = 0;

const current = () => history[history.length - 1];

function loadLevel(index: number): void {
  levelIndex = (index + levels.length) % levels.length;
  const level = levels[levelIndex];
  board = createBoard(level);
  history = [createInitialState(level)];
  selected = 0;
  view = new BoardView(board, current());
  boardEl.replaceChildren(view.svg);
  levelSelect.value = String(levelIndex);
  render();
}

/**
 * How many moves each collected icon took, counted from the previous
 * pick-up, worked out from the undo history.
 */
function movesPerIcon(): { perIcon: number[]; sinceLast: number } {
  const perIcon: number[] = [];
  let lastAt = 0;
  for (let i = 1; i < history.length; i++) {
    if (history[i].collected > history[i - 1].collected) {
      perIcon.push(history[i].moves - lastAt);
      lastAt = history[i].moves;
    }
  }
  return { perIcon, sinceLast: current().moves - lastAt };
}

function render(opts: UpdateOptions = {}): void {
  const state = current();
  view.update(state, selected, opts);

  const { perIcon, sinceLast } = movesPerIcon();
  movesEl.textContent = String(state.moves);
  sinceEl.textContent = String(sinceLast);

  targetsEl.innerHTML = board.order
    .map((id, i) => {
      const icon = board.icons.find((ic) => ic.id === id)!;
      const done = i < state.collected;
      const cls = [done ? 'done' : '', i === state.collected ? 'next' : '', id === opts.justCollected ? 'just' : ''];
      return `<li class="${cls.join(' ')}" title="${icon.colour} ${icon.shape}">
        <svg viewBox="0 0 100 100">${iconSvg(icon.shape, icon.colour)}
          <path class="check" d="M18 52 L40 74 L84 26"/></svg>
        <span class="count">${done ? perIcon[i] : ''}</span></li>`;
    })
    .join('');

  statusEl.textContent = isSolved(board, state)
    ? `Solved in ${state.moves} moves!`
    : `Collect icon ${state.collected + 1} of ${board.order.length}`;
}

function move(dir: Direction): void {
  const before = current();
  if (isSolved(board, before)) return;
  const next = applyMove(board, before, { robot: selected, dir });
  if (!next) return;
  history.push(next);

  // A robot that goes through a wrapping edge would visibly slide the wrong
  // way across the board, so it jumps instead.
  const path = slidePath(board, before.robots, selected, dir);
  const wrapped = path.some(
    (p, i) => i > 0 && Math.abs(p.row - path[i - 1].row) + Math.abs(p.col - path[i - 1].col) > 1,
  );
  const justCollected = next.collected > before.collected ? board.order[before.collected] : undefined;
  render({ animate: !wrapped, justCollected });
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

/** The robot number (1-9) for a key press, from the top row or the number pad. */
function robotNumber(e: KeyboardEvent): number | undefined {
  // e.code names the physical key, so this also works on layouts such as
  // AZERTY where the top-row digits need Shift.
  const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code) ?? /^([1-9])$/.exec(e.key);
  return m ? Number(m[1]) : undefined;
}

// Keyboard: arrows move, number keys (or Tab) pick a robot, Z/Backspace undo,
// R resets to the starting position, N/P switch to the next/previous puzzle.
const KEY_DIR: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
  if (e.target === levelSelect) return; // let the dropdown use its own keys
  const robots = current().robots.length;
  const key = e.key.toLowerCase(); // so Caps Lock or Shift does not matter
  const num = robotNumber(e);
  if (KEY_DIR[e.key]) move(KEY_DIR[e.key]);
  else if (num !== undefined) {
    if (num <= robots) select(num - 1);
  } else if (e.key === 'Tab') select((selected + (e.shiftKey ? robots - 1 : 1)) % robots);
  else if (key === 'z' || e.key === 'Backspace') undo();
  else if (key === 'r') reset();
  else if (key === 'n') loadLevel(levelIndex + 1);
  else if (key === 'p') loadLevel(levelIndex - 1);
  else return;
  e.preventDefault();
});

// Mouse and touch: tap a robot to select it, swipe anywhere on the board to move.
let start: { x: number; y: number } | null = null;
boardEl.addEventListener('pointerdown', (e) => {
  const robot = view.robotFromEvent(e);
  if (robot !== undefined) select(robot);
  start = { x: e.clientX, y: e.clientY };
});
boardEl.addEventListener('pointerup', (e) => {
  if (!start) return;
  const dx = e.clientX - start.x;
  const dy = e.clientY - start.y;
  start = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return; // a tap, not a swipe
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
});

// On-screen controls.
document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((btn) =>
  btn.addEventListener('click', () => move(btn.dataset.dir as Direction)),
);
document.querySelector('#undo')!.addEventListener('click', undo);
document.querySelector('#reset')!.addEventListener('click', reset);
levelSelect.addEventListener('change', () => {
  loadLevel(Number(levelSelect.value));
  levelSelect.blur(); // so the arrow keys move robots again
});

loadLevel(0);

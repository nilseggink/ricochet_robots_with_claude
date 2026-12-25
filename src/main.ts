// Wires the pure game logic to the page: input, puzzle switching, undo
// history, the target bar, the move log and the saved best solutions.

import './style.css';
import { fullRoute } from './game/best';
import { applyMove, createBoard, createInitialState, isSolved, slidePath } from './game/board';
import { levels } from './game/levels';
import { formatMove, parseMoves, replay } from './game/notation';
import type { Board, Direction, GameState, Level, Move } from './game/types';
import { deleteBest, getBest, initStorage, offerMoves, storageMode } from './storage';
import { iconSvg } from './ui/art';
import { BoardView, type UpdateOptions } from './ui/render';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const boardEl = $('#board');
const movesEl = $('#moves');
const sinceEl = $('#since');
const targetsEl = $('#targets');
const statusEl = $('#status');
const levelSelect = $<HTMLSelectElement>('#level');
const logEl = $('#log');
const bestEl = $('#best');
const playInput = $<HTMLInputElement>('#play-input');
const playError = $('#play-error');

levelSelect.innerHTML = levels.map((l, i) => `<option value="${i}">${l.name}</option>`).join('');

let levelIndex = 0;
let board: Board;
let view: BoardView;
// Undo is a stack of past states. Because states are immutable, we can
// simply keep the old objects around. `played[i]` is the move that led from
// history[i] to history[i + 1].
let history: GameState[];
let played: Move[];
let selected = 0;
let message = ''; // a one-off note under the status, e.g. "New best!"

const current = () => history[history.length - 1];
const level = () => levels[levelIndex];

function loadLevel(index: number): void {
  levelIndex = (index + levels.length) % levels.length;
  board = createBoard(level());
  history = [createInitialState(level())];
  played = [];
  selected = 0;
  message = '';
  view = new BoardView(board, current());
  boardEl.replaceChildren(view.svg);
  levelSelect.value = String(levelIndex);
  render();
}

/** Did move i (from history[i] to history[i + 1]) pick up an icon? */
const pickedUp = (i: number) => history[i + 1].collected > history[i].collected;

/** The played moves split into one group per icon; the last group may be unfinished. */
function movesPerIcon(): Move[][] {
  const groups: Move[][] = [[]];
  played.forEach((m, i) => {
    groups[groups.length - 1].push(m);
    if (pickedUp(i)) groups.push([]);
  });
  return groups;
}

const notation = () => played.map((m, i) => formatMove(m, pickedUp(i))).join(' ');

function iconTile(id: string, from: Level = level()): string {
  const icon = from.icons.find((ic) => ic.id === id)!;
  return `<svg class="mini" viewBox="0 0 100 100"><title>${icon.colour} ${icon.shape}</title>${iconSvg(icon.shape, icon.colour)}</svg>`;
}

function render(opts: UpdateOptions = {}): void {
  const state = current();
  view.update(state, selected, opts);

  const groups = movesPerIcon();
  const perIcon = groups.slice(0, state.collected).map((g) => g.length);
  movesEl.textContent = String(state.moves);
  sinceEl.textContent = String(groups[groups.length - 1].length);

  targetsEl.innerHTML = board.order
    .map((id, i) => {
      const done = i < state.collected;
      const cls = [done ? 'done' : '', i === state.collected ? 'next' : '', id === opts.justCollected ? 'just' : ''];
      return `<li class="${cls.join(' ')}">
        ${iconTile(id).replace('</svg>', '<path class="check" d="M18 52 L40 74 L84 26"/></svg>')}
        <span class="count">${done ? perIcon[i] : ''}</span></li>`;
    })
    .join('');

  statusEl.textContent = isSolved(board, state)
    ? `Solved in ${state.moves} moves!`
    : `Collect icon ${state.collected + 1} of ${board.order.length}`;
  if (message) statusEl.textContent += ` ${message}`;

  renderLog(groups);
  renderBest();
}

/** The "Moves" tab: this attempt, one line per icon. */
function renderLog(groups: Move[][]): void {
  let moveIndex = 0;
  const lines = groups.map((group, g) => {
    const id = board.order[g];
    const text = group.map((m) => formatMove(m, pickedUp(moveIndex++))).join(' ');
    if (!id) return ''; // moves after the last icon cannot happen, but be safe
    const done = g < current().collected;
    return `<li class="${done ? 'done' : 'open'}">${iconTile(id)}
      <code>${text || '…'}</code><span class="n">${group.length || ''}</span></li>`;
  });
  logEl.innerHTML = played.length
    ? lines.join('')
    : '<li class="empty">No moves yet. Moves are written as robot number + direction, e.g. <code>2U</code>.</li>';
}

/** The "Best solutions" tab: for each puzzle, the fewest moves per icon. */
function renderBest(): void {
  bestEl.innerHTML = levels
    .map((l, i) => {
      const best = getBest(l.name);
      const rows = l.order.map((id) => {
        const leg = best[id];
        if (!leg) return `<li>${iconTile(id, l)}<span class="meta">Not collected yet</span></li>`;
        const data = `data-level="${i}" data-icon="${id}"`;
        return `<li title="Saved ${new Date(leg.savedAt).toLocaleString()}">${iconTile(id, l)}
          <code>${leg.moves}</code><span class="n">${leg.count}</span>
          <span class="leg-actions">
            <button ${data} data-action="load">Load</button>
            <button ${data} data-action="copy">Copy</button>
            <button ${data} data-action="delete" class="quiet">Delete</button>
          </span></li>`;
      });
      return `<li class="${i === levelIndex ? 'current' : ''}">
        <div class="head"><strong>${l.name}</strong></div>
        <ol class="legs">${rows.join('')}</ol></li>`;
    })
    .join('');
}

/** Saves the icons that this attempt collected in fewer moves than before, and reports it. */
function saveImprovements(): void {
  const old = getBest(level().name);
  const result = offerMoves(level(), notation());
  if (!result) return;
  const best = getBest(level().name);
  const what = result.icons
    .map((id) => {
      const was = old[id] ? `, was ${old[id].count}` : '';
      return `icon ${board.order.indexOf(id) + 1} (${best[id].count}${was})`;
    })
    .join(', ');
  message = `New best for ${what}, saving…`;
  const state = current();
  result.saved.then((where) => {
    if (current() !== state) return; // the player has moved on
    message = `New best for ${what}, ${where}.`;
    render();
  });
}

function push(move: Move, next: GameState): void {
  history.push(next);
  played.push(move);
  message = '';
}

function move(dir: Direction): void {
  const before = current();
  if (isSolved(board, before)) return;
  const m = { robot: selected, dir };
  const next = applyMove(board, before, m);
  if (!next) return;
  push(m, next);

  if (next.collected > before.collected) saveImprovements();

  // A robot that goes through a wrapping edge would visibly slide the wrong
  // way across the board, so it jumps instead.
  const path = slidePath(board, before.robots, selected, dir);
  const wrapped = path.some(
    (p, i) => i > 0 && Math.abs(p.row - path[i - 1].row) + Math.abs(p.col - path[i - 1].col) > 1,
  );
  const justCollected = next.collected > before.collected ? board.order[before.collected] : undefined;
  render({ animate: !wrapped, justCollected });
}

/** Resets the puzzle and plays a list of moves. Undo then steps back through them. */
function playMoves(moves: Move[]): boolean {
  const states = replay(board, history[0], moves);
  if (!states) return false;
  history = states;
  played = [...moves];
  message = '';
  saveImprovements();
  render();
  return true;
}

function undo(): void {
  if (history.length > 1) {
    history.pop();
    played.pop();
    message = '';
    render();
  }
}

function reset(): void {
  history = [history[0]];
  played = [];
  message = '';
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
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return; // typing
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
$('#undo').addEventListener('click', undo);
$('#reset').addEventListener('click', reset);
levelSelect.addEventListener('change', () => {
  loadLevel(Number(levelSelect.value));
  levelSelect.blur(); // so the arrow keys move robots again
});

// Tabs.
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((tab) =>
  tab.addEventListener('click', () => {
    document.querySelectorAll('[data-tab]').forEach((t) => t.setAttribute('aria-selected', String(t === tab)));
    document.querySelectorAll<HTMLElement>('.tab-panel').forEach((p) => (p.hidden = p.id !== tab.dataset.tab));
    tab.blur();
  }),
);

$('#copy-log').addEventListener('click', () => navigator.clipboard?.writeText(notation()));

// Type or paste moves, e.g. from your solver, and play them from the start.
$('#play-form').addEventListener('submit', (e) => {
  e.preventDefault();
  playError.textContent = '';
  try {
    if (!playMoves(parseMoves(playInput.value))) playError.textContent = 'One of these moves is not possible.';
    else playInput.blur();
  } catch (err) {
    playError.textContent = (err as Error).message;
  }
});

bestEl.addEventListener('click', (e) => {
  const btn = (e.target as Element).closest('button');
  if (!btn) return;
  const i = Number(btn.dataset.level);
  const icon = btn.dataset.icon!;
  const leg = getBest(levels[i].name)[icon];
  if (!leg) return;
  if (btn.dataset.action === 'load') {
    loadLevel(i);
    if (!playMoves(parseMoves(fullRoute(leg)))) {
      statusEl.textContent = 'This saved solution no longer fits the puzzle.';
    }
  } else if (btn.dataset.action === 'copy') {
    navigator.clipboard?.writeText(fullRoute(leg));
  } else if (confirm(`Delete the saved moves for icon ${levels[i].order.indexOf(icon) + 1} of ${levels[i].name}?`)) {
    deleteBest(levels[i].name, icon);
    renderBest();
  }
  btn.blur();
});

// Load saved solutions first, so the Best solutions tab is complete.
initStorage().finally(() => {
  $('#storage-note').textContent =
    storageMode() === 'file'
      ? 'Saved to solutions/best-solutions.json in the repository. Commit that file to keep them.'
      : 'Saved in this browser only (the file can only be written through npm run dev or npm run preview).';
  loadLevel(0);
});

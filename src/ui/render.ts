// Draws the board as SVG. The static board (grid, walls, letters, edge
// labels) is drawn once; robots are separate <g> elements whose position is
// updated, so a CSS transition can animate the slide.

import { hasWall } from '../game/board';
import type { Board, EdgeWrap, GameState, Icon } from '../game/types';
import { iconSvg, robotSvg } from './art';

const CELL = 100;
const PAD = 34; // room around the board for the edge labels
const SVG_NS = 'http://www.w3.org/2000/svg';

export interface UpdateOptions {
  /** Animate the robots sliding (false for undo, reset and wrap-around moves). */
  animate?: boolean;
  /** Id of an icon that was just collected, to play the pick-up animation. */
  justCollected?: string;
}

export class BoardView {
  readonly svg: SVGSVGElement;
  private readonly iconLayer: SVGGElement;
  private readonly robotEls: SVGGElement[] = [];

  constructor(private readonly board: Board, state: GameState) {
    const w = board.cols * CELL;
    const h = board.rows * CELL;
    this.svg = document.createElementNS(SVG_NS, 'svg');
    this.svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${w + 2 * PAD} ${h + 2 * PAD}`);
    this.svg.classList.add('board');
    this.svg.innerHTML = this.staticLayer();

    this.iconLayer = document.createElementNS(SVG_NS, 'g');
    this.svg.appendChild(this.iconLayer);

    state.robots.forEach((robot, i) => {
      const g = document.createElementNS(SVG_NS, 'g');
      g.classList.add('robot');
      g.dataset.index = String(i);
      g.innerHTML = `
        <rect class="robot-ring" x="4" y="4" width="92" height="92" rx="12"/>
        <g transform="translate(22 18) scale(0.56)">${robotSvg(robot.colour)}</g>
        <circle class="robot-badge" cx="84" cy="16" r="11"/>
        <text class="robot-number" x="84" y="21">${i + 1}</text>`;
      this.svg.appendChild(g);
      this.robotEls.push(g);
    });
  }

  /** Grid lines, letters, walls and edge labels. These never change during a game. */
  private staticLayer(): string {
    const { rows, cols } = this.board;
    const parts: string[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * CELL;
        const y = r * CELL;
        parts.push(`<rect class="cell" x="${x}" y="${y}" width="${CELL}" height="${CELL}"/>`);
        const letter = this.board.letters[r][c].trim();
        if (letter) parts.push(`<text class="letter" x="${x + 6}" y="${y + 18}">${letter}</text>`);
      }
    }

    // Draw each wall once: the top and left side of every cell, plus the
    // bottom row's bottom side and the right column's right side.
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * CELL;
        const y = r * CELL;
        const pos = { row: r, col: c };
        if (hasWall(this.board, pos, 'up')) parts.push(wall(x, y, x + CELL, y));
        if (hasWall(this.board, pos, 'left')) parts.push(wall(x, y, x, y + CELL));
        if (r === rows - 1 && hasWall(this.board, pos, 'down'))
          parts.push(wall(x, y + CELL, x + CELL, y + CELL));
        if (c === cols - 1 && hasWall(this.board, pos, 'right'))
          parts.push(wall(x + CELL, y, x + CELL, y + CELL));
      }
    }

    parts.push(...this.edgeLabels());
    return parts.join('');
  }

  /**
   * On a wrapping side, label each row (x1, x2 …) or column (y1, y2 …) on
   * both edges. A robot leaving next to a label comes back in next to the
   * same label on the opposite edge.
   */
  private edgeLabels(): string[] {
    const { rows, cols, wrap } = this.board;
    const label = (n: number, of: number, mode: EdgeWrap) => (mode === 'reversed' ? of - n : n + 1);
    const out: string[] = [];
    const text = (x: number, y: number, s: string) =>
      `<text class="edge-label" x="${x}" y="${y}">${s}</text>`;

    if (wrap.leftRight !== 'none') {
      for (let r = 0; r < rows; r++) {
        const y = r * CELL + CELL / 2 + 5;
        out.push(text(-PAD / 2, y, `x${r + 1}`));
        out.push(text(cols * CELL + PAD / 2, y, `x${label(r, rows, wrap.leftRight)}`));
      }
    }
    if (wrap.topBottom !== 'none') {
      for (let c = 0; c < cols; c++) {
        const x = c * CELL + CELL / 2;
        out.push(text(x, -PAD / 2 + 5, `y${c + 1}`));
        out.push(text(x, rows * CELL + PAD / 2 + 5, `y${label(c, cols, wrap.topBottom)}`));
      }
    }
    return out;
  }

  update(state: GameState, selected: number, opts: UpdateOptions = {}): void {
    this.iconLayer.innerHTML = this.iconsSvg(state, opts.justCollected);
    state.robots.forEach((robot, i) => {
      const el = this.robotEls[i];
      el.classList.toggle('no-anim', !opts.animate);
      el.style.transform = `translate(${robot.pos.col * CELL}px, ${robot.pos.row * CELL}px)`;
      el.classList.toggle('selected', i === selected);
    });
  }

  /** Icons are placed side by side near the bottom of their cell. */
  private iconsSvg(state: GameState, justCollected?: string): string {
    const byCell = new Map<string, Icon[]>();
    for (const icon of this.board.icons) {
      const key = `${icon.pos.row},${icon.pos.col}`;
      byCell.set(key, [...(byCell.get(key) ?? []), icon]);
    }

    const nextId = this.board.order[state.collected];
    const done = new Set(this.board.order.slice(0, state.collected));
    const size = 30;
    const gap = 4;
    const parts: string[] = [];

    for (const icons of byCell.values()) {
      const total = icons.length * size + (icons.length - 1) * gap;
      icons.forEach((icon, k) => {
        const x = icon.pos.col * CELL + (CELL - total) / 2 + k * (size + gap);
        const y = icon.pos.row * CELL + 50;
        const cls = [
          'icon',
          done.has(icon.id) ? 'collected' : '',
          icon.id === nextId ? 'next' : '',
          icon.id === justCollected ? 'just-collected' : '',
        ].join(' ');
        // The outer <g> positions the icon; the inner one is free for CSS animation.
        parts.push(
          `<g transform="translate(${x} ${y}) scale(${size / 100})"><g class="${cls}">` +
            `<rect class="icon-ring" x="-14" y="-14" width="128" height="128" rx="20"/>` +
            `<circle class="icon-burst" cx="50" cy="50" r="50"/>` +
            iconSvg(icon.shape, icon.colour) +
            `</g></g>`,
        );
      });
    }
    return parts.join('');
  }

  /** The robot index under a pointer event, if any. */
  robotFromEvent(e: Event): number | undefined {
    const el = (e.target as Element).closest('.robot') as SVGGElement | null;
    return el ? Number(el.dataset.index) : undefined;
  }
}

function wall(x1: number, y1: number, x2: number, y2: number): string {
  return `<line class="wall" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
}

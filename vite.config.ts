// Vite configuration with one small plugin: an HTTP endpoint that lets the
// app save best solutions to solutions/best-solutions.json in this repo.
// A web page cannot write files on your computer by itself, so the dev
// server (which runs in Node on your computer) does it on the page's behalf.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, resolve } from 'node:path';
import { defineConfig, type Connect, type Plugin } from 'vite';
import { levels } from './src/game/levels';
import { solutionLength } from './src/game/notation';

const FILE = resolve(__dirname, 'solutions/best-solutions.json');
const ROUTE = '/api/best-solutions';

interface Saved {
  moves: string;
  count: number;
  savedAt: string;
}

function readStore(): Record<string, Saved> {
  try {
    return JSON.parse(readFileSync(FILE, 'utf8'));
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, Saved>): void {
  // Sorted keys and one entry per line keep git diffs small and readable.
  const sorted = Object.fromEntries(Object.entries(store).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(FILE, JSON.stringify(sorted, null, 2) + '\n');
  console.log(`[best-solutions] saved to ${FILE}`);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((ok, fail) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 100_000) req.destroy(); // nothing legitimate is this big
    });
    req.on('end', () => ok(body));
    req.on('error', fail);
  });
}

function send(res: ServerResponse, status: number, data: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

/**
 * GET    returns every saved solution.
 * POST   { level, moves } saves a solution, but only if it really solves the
 *        puzzle and is shorter than the saved one. The server replays the
 *        moves itself, so the file only ever holds checked solutions.
 * DELETE { level } removes the saved solution for a level.
 */
const handler: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url !== ROUTE) return next();
  try {
    if (req.method === 'GET') return send(res, 200, readStore());

    const body = JSON.parse(await readBody(req)) as { level?: string; moves?: string };
    const level = levels.find((l) => l.name === body.level);
    if (!level) return send(res, 400, { error: 'Unknown level' });
    const store = readStore();

    if (req.method === 'DELETE') {
      delete store[level.name];
      writeStore(store);
      return send(res, 200, store);
    }
    if (req.method === 'POST') {
      const count = solutionLength(level, String(body.moves ?? ''));
      if (count === null) return send(res, 400, { error: 'Not a valid solution' });
      const old = store[level.name];
      if (!old || count < old.count) {
        store[level.name] = { moves: String(body.moves).trim(), count, savedAt: new Date().toISOString() };
        writeStore(store);
      }
      return send(res, 200, store);
    }
    send(res, 405, { error: 'Method not allowed' });
  } catch (err) {
    send(res, 500, { error: String(err) });
  }
};

function bestSolutionsFile(): Plugin {
  return {
    name: 'best-solutions-file',
    // The file is committed as "{}", but recreate it if it was deleted.
    buildStart: () => {
      if (!existsSync(FILE)) {
        mkdirSync(dirname(FILE), { recursive: true });
        writeFileSync(FILE, '{}\n');
      }
    },
    configureServer: (server) => void server.middlewares.use(handler),
    configurePreviewServer: (server) => void server.middlewares.use(handler),
  };
}

export default defineConfig({
  plugins: [bestSolutionsFile()],
  server: {
    // The app also imports the file (for builds without the endpoint). Don't
    // let our own writes to it trigger a page reload, which would lose the game.
    watch: { ignored: ['**/solutions/**'] },
  },
});

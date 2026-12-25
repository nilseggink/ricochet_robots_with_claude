// Vite configuration with one small plugin: an HTTP endpoint that lets the
// app save best solutions to solutions/best-solutions.json in this repo.
// A web page cannot write files on your computer by itself, so the dev
// server (which runs in Node on your computer) does it on the page's behalf.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, resolve } from 'node:path';
import { defineConfig, type Connect, type Plugin } from 'vite';
import { improvedIcons, legsOf, mergeLegs, upgradeStore, type Store } from './src/game/best';
import { levels } from './src/game/levels';

const FILE = resolve(__dirname, 'solutions/best-solutions.json');
const ROUTE = '/api/best-solutions';

/** Reads the file. One in the older format is converted here, and written back at the next save. */
function readStore(): Store {
  try {
    return upgradeStore(JSON.parse(readFileSync(FILE, 'utf8')), levels);
  } catch {
    return {};
  }
}

function writeStore(store: Store): void {
  // A fixed order (puzzles by name, icons in the order they are collected)
  // keeps git diffs small and readable.
  const sorted = Object.fromEntries(
    Object.entries(store)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, legs]) => {
        const order = levels.find((l) => l.name === name)?.order ?? [];
        return [name, Object.fromEntries(Object.entries(legs).sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)))];
      }),
  );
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
 * POST   { level, moves } takes moves played from the start, and saves each
 *        icon they collect in fewer moves than its saved leg. The server
 *        replays the moves itself, so it only saves checked solutions.
 * DELETE { level, icon } removes the saved solution for one icon.
 */
const handler: Connect.NextHandleFunction = async (req, res, next) => {
  if (req.url !== ROUTE) return next();
  try {
    if (req.method === 'GET') return send(res, 200, readStore());

    const body = JSON.parse(await readBody(req)) as { level?: string; moves?: string; icon?: string };
    const level = levels.find((l) => l.name === body.level);
    if (!level) return send(res, 400, { error: 'Unknown level' });
    const store = readStore();
    const saved = store[level.name] ?? {};

    if (req.method === 'DELETE') {
      const { [String(body.icon)]: _removed, ...rest } = saved;
      const updated = { ...store, [level.name]: rest };
      writeStore(updated);
      return send(res, 200, updated);
    }
    if (req.method === 'POST') {
      const found = legsOf(level, String(body.moves ?? ''), new Date().toISOString());
      if (Object.keys(found).length === 0) return send(res, 400, { error: 'These moves collect no icon' });
      if (improvedIcons(saved, found).length === 0) return send(res, 200, store);
      const updated = { ...store, [level.name]: mergeLegs(saved, found) };
      writeStore(updated);
      return send(res, 200, updated);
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

// Indonesia in Numbers — entrypoint (Node 22, standard library only).
//
//   node main.ts            serve the statistics site at http://localhost:8080
//   node main.ts --dossier  write dossier.json for this repository (app/ + screenshots/)
//
// The site itself is static files under app/; this program only serves them
// and builds the make.fun dossier with the kit's frontend library.

import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)));
const APP_DIR = join(ROOT, 'app');

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

/** The file under app/ a request path names, or null when it escapes app/. */
function resolveAppFile(requestPath: string): string | null {
  const clean = decodeURIComponent(requestPath.split('?')[0] ?? '/');
  const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '');
  const full = resolve(join(APP_DIR, normalize(rel)));
  if (full !== APP_DIR && !full.startsWith(APP_DIR + sep)) return null;
  return full;
}

function serve(): void {
  const portFlag = process.argv.indexOf('--port');
  const portArg = portFlag >= 0 ? Number.parseInt(process.argv[portFlag + 1] ?? '', 10) : NaN;
  const port = Number.isSafeInteger(portArg) && portArg > 0 ? portArg
    : (Number.parseInt(process.env.PORT ?? '8080', 10) || 8080);
  const server = createServer((req, res) => {
    const file = resolveAppFile(req.url ?? '/');
    if (file === null || !existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found\n');
      return;
    }
    res.writeHead(200, {
      'content-type': CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    res.end(readFileSync(file));
  });
  server.listen(port, '127.0.0.1', () => {
    process.stdout.write(`[indonesia-numbers] serving app/ at http://localhost:${port}/\n`);
  });
}

function dossier(): void {
  const bytes = buildDossier(ROOT, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(ROOT, 'dossier.json'), bytes);
  process.stdout.write(`[indonesia-numbers] wrote dossier.json (${bytes.length} bytes)\n`);
}

const args = process.argv.slice(2);
if (args.includes('--dossier')) {
  dossier();
} else if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write('usage: node main.ts [--dossier] [--port <n>]\n');
} else {
  serve();
}

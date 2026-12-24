// Serves the page and the public part of the tapestry. Read only: nothing can be changed through it.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, normalize, sep } from 'node:path';

const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json; charset=utf-8' };
const HEADERS = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Robots-Tag': 'noindex', // take this out at the public launch
  'Cache-Control': 'no-cache',
};

/** The file for an address, or null. Only these few places are ever served. */
export function fileFor(path, { web, tapestry }) {
  try { path = decodeURIComponent(path); } catch { return null; }
  if (path === '/') return join(web, 'index.html');
  if (path === '/style.css') return join(web, 'style.css');
  for (const [prefix, dir, ending] of [['/js/', join(web, 'js'), '.js'], ['/tapestry/', tapestry, '.json']]) {
    if (!path.startsWith(prefix) || !path.endsWith(ending) || path.includes('\0')) continue;
    const file = normalize(join(dir, path.slice(prefix.length)));
    if (file.startsWith(dir + sep)) return file;
  }
  return null;
}

export function makeServer(places) {
  return createServer(async (ask, reply) => {
    const send = (code, text) => { reply.writeHead(code, { ...HEADERS, 'Content-Type': 'text/plain; charset=utf-8' }); reply.end(ask.method === 'HEAD' ? '' : text); };
    if (ask.method !== 'GET' && ask.method !== 'HEAD') return send(405, 'Not allowed');
    const file = fileFor(ask.url.split('?')[0], places);
    let info;
    try { info = file && await stat(file); } catch { /* not there */ }
    if (!info?.isFile()) return send(404, 'Not found');
    const tag = `"${info.mtimeMs.toString(36)}-${info.size.toString(36)}"`;
    if (ask.headers['if-none-match'] === tag) { reply.writeHead(304, { ...HEADERS, ETag: tag }); return reply.end(); }
    reply.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[file.split('.').pop()], 'Content-Length': info.size, ETag: tag });
    if (ask.method === 'HEAD') return reply.end();
    createReadStream(file).on('error', () => reply.destroy()).pipe(reply);
  });
}

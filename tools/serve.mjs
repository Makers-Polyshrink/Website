// Tiny static server for docs/ with gzip, to measure the site the way a host would serve it.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs');
const types = { '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2' };
http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(root) || !existsSync(f)) { res.writeHead(404); return res.end(); }
  const ext = path.extname(f), body = readFileSync(f);
  if (ext === '.html') { res.writeHead(200, { 'content-type': types[ext], 'content-encoding': 'gzip' }); return res.end(gzipSync(body)); }
  res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'max-age=31536000' }); res.end(body);
}).listen(4173, () => console.log('serving docs/ on http://localhost:4173'));

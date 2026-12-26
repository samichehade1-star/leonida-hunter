/* Opens Leonida Hunter on this PC only (127.0.0.1). Closing the small window stops it. */
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process'), ROOT = path.resolve(__dirname, '..'), PORT = 8791, URL_ = 'http://localhost:' + PORT + '/';
const T = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const show = () => spawn('cmd', ['/c', 'start', '', URL_], { windowsHide: true });
http.createServer((q, r) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(q.url.split(/[?#]/)[0])); } catch (e) { r.writeHead(400); return r.end(); }
  if (f !== ROOT && !f.startsWith(ROOT + path.sep)) { r.writeHead(403); return r.end(); } if (f.endsWith(path.sep) || f === ROOT) f = path.join(ROOT, 'index.html');
  fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(d); });
}).on('error', e => { if (e.code === 'EADDRINUSE') { show(); setTimeout(() => process.exit(), 1500); } else throw e; }).listen(PORT, '127.0.0.1', show);

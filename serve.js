// Shows docs/ on this Mac only, as GitHub Pages would: bun serve.js, then http://127.0.0.1:8791
// It can send a part of a file. Safari plays no film without that, and no browser can jump in one.
const { join, normalize } = require('node:path');
const docs = join(import.meta.dir, 'docs');

Bun.serve({
  hostname: '127.0.0.1',
  port: Number(process.argv[2]) || 8791,
  async fetch(request) {
    let path = normalize(decodeURIComponent(new URL(request.url).pathname));
    if (path.endsWith('/')) path += 'index.html';
    const file = Bun.file(join(docs, path));
    if (path.includes('..') || !(await file.exists())) return new Response('Not here', { status: 404 });
    const type = path.endsWith('.vtt') ? 'text/vtt' : file.type;
    const part = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
    if (!part || (!part[1] && !part[2])) return new Response(file, { headers: { 'content-type': type, 'accept-ranges': 'bytes' } });
    const from = part[1] ? Number(part[1]) : Math.max(0, file.size - Number(part[2]));
    const to = part[1] && part[2] ? Math.min(Number(part[2]), file.size - 1) : file.size - 1;
    if (from > to) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${file.size}` } });
    return new Response(file.slice(from, to + 1), { status: 206, headers: { 'content-type': type, 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${to}/${file.size}` } });
  },
});
console.log('http://127.0.0.1:' + (Number(process.argv[2]) || 8791));

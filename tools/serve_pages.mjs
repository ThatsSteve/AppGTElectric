// Serves an exported build the way GitHub Pages does, to check it before publishing:
// files under /<base>/ from <dir>, and <dir>/404.html for any address that is not a file (the app then routes it).
// Run:  node tools/serve_pages.mjs <dir with the export> [base, default /AppGTElectric] [port, default 8104]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const [dir, base = '/AppGTElectric', port = '8104'] = process.argv.slice(2);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.ttf': 'font/ttf', '.otf': 'font/otf', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.css': 'text/css' };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path === '/' || path === base) { res.writeHead(302, { Location: base + '/' }); return res.end(); }
  if (!path.startsWith(base + '/')) { res.writeHead(404); return res.end('Not here'); }
  let file = normalize(join(dir, path.slice(base.length)));
  if (!file.startsWith(normalize(dir))) { res.writeHead(403); return res.end(); }
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); await stat(file); }
  catch { res.writeHead(404, { 'Content-Type': 'text/html' }); return res.end(await readFile(join(dir, '404.html'))); }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  res.end(await readFile(file));
}).listen(Number(port), () => console.log(`Serving ${dir} at http://localhost:${port}${base}/`));

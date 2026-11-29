// 本地静态服务器：模拟"拿到 dist 就能跑"的复活场景
// 用法：node scripts/serve.mjs [dist目录] [端口]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = normalize(process.argv[2] || 'dist');
const port = Number(process.argv[3] || 8787);
const base = '/z77';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

createServer(async (req, res) => {
  let url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url.startsWith(base)) url = url.slice(base.length) || '/';
  if (url === '/') url = '/index.html';
  if (url.endsWith('/')) url += 'index.html';

  const rel = url.replace(/^\/+/, '');
  const file = normalize(join(root, rel));
  if (!file.startsWith(root)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }

  try {
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('404 找不到：' + url);
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`本地预览：http://127.0.0.1:${port}${base}/`);
});

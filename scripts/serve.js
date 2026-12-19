import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, sep, extname } from 'node:path';

const base = fileURLToPath(new URL('../site/', import.meta.url));
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.svg':'image/svg+xml' };
const port = Number(process.env.PORT || 4309);

http.createServer(async (req,res) => {
  try {
    const url = new URL(req.url,'http://localhost');
    const path = resolve(base, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (!path.startsWith(resolve(base) + sep)) throw new Error();
    const file = await readFile(path);
    res.writeHead(200, {'Content-Type': mime[extname(path)] || 'text/plain'});
    res.end(file);
  } catch {
    res.writeHead(404).end('Page not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Contour Press on http://127.0.0.1:' + port));

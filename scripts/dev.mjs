import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const rootFiles = new Set(['index.html', 'style.css', 'app.mjs', 'bank.mjs',
  'legal.mjs', 'library.mjs', 'prospective.mjs', 'workbooks.mjs',
  'weekly-study.mjs', 'chart-presets.mjs', 'build.json', 'build.signature.json']);
const resourceFolders = new Set(['core', 'vendor', 'bank']);
const introFiles = new Set(JSON.parse(fs.readFileSync(new URL('./intro-files.json', import.meta.url), 'utf8')));
for (const file of [...introFiles, 'robots.txt', 'sitemap.xml']) rootFiles.add(file);
const mime = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png',
  '.svg': 'image/svg+xml', '.gz': 'application/gzip',
  '.sha256': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8'};

export function createDevServer(root) {
  const base = fs.realpathSync(root);
  return http.createServer((request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'no-referrer');
    if (!/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(request.headers.host || '')) {
      response.writeHead(403).end();
      return;
    }
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.setHeader('Allow', 'GET, HEAD');
      response.writeHead(405).end();
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(request.url.split('?')[0]);
    } catch {
      response.writeHead(400).end();
      return;
    }
    const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
    const parts = relative.split('/');
    const extension = path.extname(relative);
    const contentType = mime[extension] || (parts[0] === 'bank' && parts.at(-1) === 'VERSION' ? 'text/plain; charset=utf-8' : null);
    if (!pathname.startsWith('/') || /[\\\u0000]/.test(relative) ||
        parts.some(part => !part || part === '.' || part === '..' || part.startsWith('.')) ||
        !contentType || !(rootFiles.has(relative) || resourceFolders.has(parts[0]))) {
      response.writeHead(404).end();
      return;
    }
    try {
      let file = base;
      for (const part of parts) {
        file = path.join(file, part);
        if (fs.lstatSync(file).isSymbolicLink()) {
          response.writeHead(404).end();
          return;
        }
      }
      if (!fs.statSync(file).isFile()) {
        response.writeHead(404).end();
        return;
      }
      const content = fs.readFileSync(file);
      response.writeHead(200, {'Content-Type': contentType, 'Content-Length': content.length});
      response.end(request.method === 'HEAD' ? undefined : content);
    } catch (error) {
      response.writeHead(['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const port = args.length ? Number(args[1]) : 4173;
  if ((args.length && (args.length !== 2 || args[0] !== '--port')) ||
      !Number.isInteger(port) || port < 0 || port > 65535) {
    console.error('用法 node scripts/dev.mjs [--port 4173]');
    process.exitCode = 1;
  } else {
    const root = fileURLToPath(new URL('../', import.meta.url));
    const server = createDevServer(root);
    server.on('error', error => {
      console.error('启动失败 ' + error.code);
      process.exitCode = 1;
    });
    server.listen(port, '127.0.0.1', () => {
      console.log('云笈万象 http://127.0.0.1:' + server.address().port + '/');
    });
    const close = () => {
      server.closeAllConnections();
      server.close();
    };
    process.once('SIGINT', close);
    process.once('SIGTERM', close);
  }
}

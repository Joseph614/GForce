// Servidor minimo para ver la app en el navegador:  node servidor.mjs  ->  http://localhost:8787
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(fileURLToPath(new URL('.', import.meta.url)), 'app');
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const puerto = Number(process.env.PORT) || 8787;

createServer(async (req, res) => {
  const ruta = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const archivo = join(app, ruta || 'index.html');
  if (!archivo.startsWith(app)) { res.writeHead(403).end(); return; }
  try {
    const cuerpo = await readFile(archivo);
    res.writeHead(200, { 'Content-Type': tipos[extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }).end(cuerpo);
  } catch { res.writeHead(404).end('No encontrado'); }
}).listen(puerto, () => console.log(`App en http://localhost:${puerto}`));

// Local audit fixture only. Not copied into the static Pages artifact.
import http from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
const dir = new URL(process.argv.includes('--preview-team') ? '../../crc-editorial/team-preview/' : '../dist/', import.meta.url);
const files = new Set(await readdir(dir));
const port = Number(process.env.CRC_AUDIT_PORT || 4173);
const types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', woff2: 'font/woff2', webp: 'image/webp', png: 'image/png', mp4: 'video/mp4', webm: 'video/webm' };
http.createServer(async (req,res) => {
  const [, base, leaf, ...tail] = new URL(req.url, 'http://localhost').pathname.split('/');
  const file = leaf || 'index.html';
  if (base !== 'crc-awareness' || tail.length || !files.has(file)) { res.writeHead(404).end(); return; }
  try {
    const bytes = await readFile(new URL(file,dir));
    res.writeHead(200, {'Content-Type': types[file.split('.').pop()] || 'text/plain', 'Content-Length': bytes.length}).end(bytes);
  } catch { res.writeHead(500).end(); }
}).listen(port, '127.0.0.1', () => console.log(`Audit origin: http://127.0.0.1:${port}/crc-awareness/`));

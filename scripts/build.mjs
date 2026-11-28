import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { prepareContent } from './content.mjs';
import { renderPage, media } from '../site/page.mjs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const files = new Map();
const input = JSON.parse(await readFile(new URL('content.json', root), 'utf8'));
const data = prepareContent(input);
const previewTeam = process.argv.includes('--preview-team');
const out = new URL(previewTeam ? '../crc-editorial/team-preview/' : 'dist/', root);
let fontCSS = '';

async function download(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(25000), headers: {
    'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  } });
  if (!res.ok) throw Error(`Build-time asset request failed: ${res.status} ${url}`);
  return res;
}

// Network use is confined to the build. No Google stylesheet or remote font URL
// enters the HTML. Offline layout previews intentionally use the system fallback.
if (!process.argv.includes('--offline')) {
  const css = await (await download('https://fonts.googleapis.com/css2?family=Cairo:wght@400..800&display=swap')).text();
  for (const subset of ['arabic', 'latin']) {
    const block = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g)].find(m => m[1] === subset)?.[2] ?? '';
    const url = block.match(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2)\)/)?.[1];
    const range = block.match(/unicode-range:\s*([U+\dA-Fa-f,\s-]+);/i)?.[1];
    if (!url || !range) throw Error(`Cairo ${subset} WOFF2 subset unavailable; release build stopped.`);
    const bytes = Buffer.from(await (await download(url)).arrayBuffer());
    if (bytes.toString('ascii', 0, 4) !== 'wOF2') throw Error('Invalid WOFF2 response.');
    const filename = `cairo-${subset}.woff2`;
    files.set(filename, bytes);
    fontCSS += `@font-face{font-family:Cairo;font-style:normal;font-weight:400 800;font-display:optional;src:url(./${filename}) format('woff2');unicode-range:${range}}`;
  }
  const license = await (await download('https://raw.githubusercontent.com/google/fonts/main/ofl/cairo/OFL.txt')).text();
  if (!license.includes('SIL OPEN FONT LICENSE')) throw Error('Missing Cairo redistribution license.');
  files.set('Cairo-OFL.txt', license);
}

// Pin the flattened, visually inspected exports. A renamed private thumbnail must not ship.
const printHashes = {
  'fold-outer.webp':'75b8f5555b939f913ec4c5fbd4ff24c58f7e5c7fb0e1c98b3da33aa699d7549d',
  'fold-inner.webp':'04074644822d4e1a9579631bce6fa6a8c6322f9bbc1a4631706570a8ede1257f',
};
for (const name of [...Object.keys(printHashes), ...(media.team.approved ? [media.team.file] : [])]) {
  if (!/^[a-z][a-z-]*\.webp$/.test(name)) throw Error('Invalid cleared image filename.');
  const bytes = await readFile(new URL(`site/${name}`, root));
  if (bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.includes('EXIF') || bytes.includes('XMP ')) throw Error('Invalid image or identifying metadata.');
  if (printHashes[name] && createHash('sha256').update(bytes).digest('hex') !== printHashes[name]) throw Error(`Unreviewed brochure derivative: ${name}`);
  files.set(name, bytes);
}

// The original artwork contains student IDs. It belongs only in the external,
// loopback review edition; full-resolution PNGs load only on explicit request.
const originals = new Set();
if (previewTeam) {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    for (const [side, index] of [['front',3],['back',4]]) {
      const original = await readFile(new URL(`../Colorectal cnacer brochure/Brochure_mockup${index}.png`,root));
      const thumbnail = await page.evaluate(async src=>{
        const image = new Image(); image.src=src; await image.decode();
        const c=document.createElement('canvas'); c.width=1120; c.height=Math.round(c.width*image.height/image.width);
        c.getContext('2d').drawImage(image,0,0,c.width,c.height);
        return c.toDataURL('image/webp',.85).split(',')[1];
      },`data:image/png;base64,${original.toString('base64')}`);
      files.set(`brochure-${side}.webp`,Buffer.from(thumbnail,'base64'));
      const name=`brochure-${side}.png`; originals.add(name); files.set(name,original);
    }
  } finally { await browser.close(); }
}

for (const name of ['style.css', 'brochure.js']) files.set(name, await readFile(new URL(`site/${name}`, root)));
for (const [lang, name] of [['ar','index.html'], ['en','en.html']]) files.set(name, renderPage(lang, data, fontCSS, previewTeam));
await mkdir(out, { recursive: true });
// Refuse stale files rather than deleting or publishing someone else's assets.
for (const name of await readdir(out)) if (!files.has(name)) throw Error(`Unexpected file in output: ${name}. Build into a clean output directory.`);
for (const [name, bytes] of files) await writeFile(new URL(name, out), bytes);
for (const page of ['index.html','en.html']) {
  const bytes = [...files].filter(([name]) => (!name.endsWith('.html') || name === page) && !name.endsWith('.txt') && !originals.has(name)).reduce((sum,[,body])=>sum+Buffer.byteLength(body),0);
  console.log(`${page}: ${bytes} uncompressed asset bytes before videos (upper bound, not a measured transfer)`);
  if (bytes >= 1500000) throw Error('Pre-video byte budget exceeded.');
}
console.log(`Built ${previewTeam ? 'private ../crc-editorial/team-preview/' : 'dist/'}: ${[...files.keys()].join(', ')}`);

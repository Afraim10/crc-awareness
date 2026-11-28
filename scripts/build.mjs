import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { prepareContent } from './content.mjs';
import { renderPage, media } from '../site/page.mjs';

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

for (const asset of [media.team, ...media.videos].filter(a => a?.approved === true)) {
  const photo = asset === media.team;
  if (!(photo ? /^[a-z][a-z-]*\.webp$/ : /^[a-z][a-z-]*\.(?:mp4|webm)$/).test(asset.file)) throw Error('Invalid cleared media filename.');
  const bytes = await readFile(new URL(`site/${asset.file}`, root));
  if (photo && (bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.includes('EXIF') || bytes.includes('XMP '))) throw Error('Invalid photo or identifying metadata.');
  files.set(asset.file, bytes);
}

for (const name of ['style.css', 'brochure.js']) files.set(name, await readFile(new URL(`site/${name}`, root)));
for (const [lang, name] of [['ar','index.html'], ['en','en.html']]) files.set(name, renderPage(lang, data, fontCSS));
await mkdir(out, { recursive: true });
// Refuse stale files rather than deleting or publishing someone else's assets.
for (const name of await readdir(out)) if (!files.has(name)) throw Error(`Unexpected file in output: ${name}. Build into a clean output directory.`);
for (const [name, bytes] of files) await writeFile(new URL(name, out), bytes);
for (const page of ['index.html','en.html']) {
  const bytes = [...files].filter(([name]) => (!name.endsWith('.html') || name === page) && !/\.(?:txt|mp4|webm)$/i.test(name)).reduce((sum,[,body])=>sum+Buffer.byteLength(body),0);
  console.log(`${page}: ${bytes} uncompressed asset bytes before videos (upper bound, not a measured transfer)`);
  if (bytes >= 1500000) throw Error('Pre-video byte budget exceeded.');
}
console.log(`Built ${previewTeam ? 'private ../crc-editorial/team-preview/' : 'dist/'}: ${[...files.keys()].join(', ')}`);

import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { prepareContent } from '../scripts/content.mjs';
import { renderPage, media } from '../site/page.mjs';

const input = JSON.parse(await readFile(new URL('../content.json', import.meta.url), 'utf8'));
for (const lang of ['ar', 'en']) {
  test(`${lang}: all educational chapters have cited material and all validated records reach the reader`, () => {
    const data = prepareContent(input), html = renderPage(lang, data);
    for (const id of ['cover','biology','genes','risks','signs','guide','screening','myths','prevention','treatment','markers','initiative']) {
      const section = html.match(new RegExp(`<section[^>]* id="${id}"[^>]*>([\\s\\S]*?)</section>`))?.[1];
      assert.ok(section?.includes('class="citations"') && !section.includes('TODO'), id);
    }
    for (const row of Object.values(data.sections).flat().filter(r => r.id)) assert.ok(html.includes(`data-entry="${row.id}"`), row.id);
  });
  test(`${lang}: printable, cited edition with resolvable navigation and no raw source files`, () => {
    const data = prepareContent(input);
    const html = renderPage(lang, data);
    assert.ok(html.includes(lang === 'ar' ? 'lang="ar-EG" dir="rtl"' : 'lang="en" dir="ltr"'));
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
    assert.ok(ids.indexOf('team') > ids.indexOf('references'));
    assert.ok(html.includes(`<footer`) && html.includes(data.disclaimer.ar));
    assert.ok(html.includes('<table>') && html.includes('<svg'));
    for (const row of data.sections['egypt-statistics'].filter(row => row.id)) {
      assert.ok(html.includes(`data-entry="${row.id}"`), row.id);
      assert.ok(html.includes(row.sources[0].url));
    }
    assert.doesNotMatch(html, /<iframe|\.pdf["#?]|content\.json|autoplay/i);
  });
  test(`${lang}: the public team finale contains the approved selfie and seven credits, without a video placeholder`, () => {
    const data = prepareContent(input);
    const photo = media.team;
    assert.ok(photo, 'The inventoried team photo must have an editorial record');
    const live = renderPage(lang, data);
    assert.equal(photo.approved, true);
    assert.ok(!live.includes('href="#videos"') && !live.includes('id="videos"') && !live.includes('TODO'));
    const team = live.match(/<section[^>]* id="team"[^>]*>([\s\S]*?)<\/section>\s*<\/main>/)?.[1];
    assert.ok(team?.includes('Junior Cancer Biologists'));
    assert.ok(team.includes(`src="${photo.file}"`));
    assert.ok(team.includes(`alt="${photo.alt[lang]}"`));
    assert.ok(team.includes(`width="${photo.width}" height="${photo.height}"`));
    assert.ok(team.indexOf('<figure') < team.indexOf('class="roster"'));
    assert.equal((team.match(/<li>/g) || []).length, 7);
    assert.doesNotMatch(live, /Colorectal CancerTeam Photograph|\.png["?]/i);
  });
  test(`${lang}: bibliography links every mapped source once with its localized name and year`, () => {
    const html = renderPage(lang, prepareContent(input));
    const refs = html.match(/<section[^>]* id="references"[^>]*>([\s\S]*?)<\/section>/)[1];
    const links = [...refs.matchAll(/<a class="source" href="([^"]+)">([^<]+) · <bdi>(\d{4})<\/bdi><\/a>/g)];
    assert.equal(links.length, 20);
    for (const s of Object.values(input.sources)) assert.ok(links.some(([,url,label,year]) => url === s.url && label === s.name[lang] && Number(year) === s.year));
  });
}

test('withholding a source removes its figures from the table, chart and reference list', () => {
  const draft = structuredClone(input);
  delete draft.sources.gco.year;
  const html = renderPage('en', prepareContent(draft));
  assert.doesNotMatch(html, /6,419|3,215|gco\.iarc/);
});

test('a guide cannot reveal an entry that was marked for editorial review', () => {
  const draft = structuredClone(input);
  draft.sections['screening-guide'][0].flagged = true;
  assert.ok(!renderPage('en', prepareContent(draft)).includes(draft.sections['screening-guide'][0].en));
});

test('generated and optional sections require no fabricated medical records', () => {
  const notes = [], { sections } = prepareContent(input, n => notes.push(n));
  assert.deepEqual(notes, []);
  assert.equal(Object.values(sections).flat().length, 73);
  for (const id of ['references','team','videos']) assert.deepEqual(sections[id], []);
});

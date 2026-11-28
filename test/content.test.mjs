import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareContent } from '../scripts/content.mjs';

const starter = {
  disclaimer: { ar: 'هذه المطوية للتوعية فقط ولا تُغني عن استشارة الطبيب...', en: null },
  sections: { treatment: [], 'gene-testing': [] },
  sources: {}, claimSources: {},
};

// Editorial tokens only. No patient data, medical examples or real drug names.
function fixture(kind = 'claim') {
  const data = structuredClone(starter);
  data.sections.treatment.push({ id: 'sample', kind, ar: '  عينة  ', en: '  Sample  ' });
  data.sources.ref = { name: { ar: 'مرجع', en: 'Reference' }, year: 2024, url: 'https://example.org/ref' };
  data.claimSources.sample = ['ref'];
  return data;
}

function assertWithheld(data) {
  const result = prepareContent(data);
  assert.deepEqual(result.sections.treatment, [{ todo: 'TODO' }]);
  assert.doesNotMatch(JSON.stringify(result), /Sample|عينة|example\.org/);
}

test('the empty intake has no medical copy and marks missing sections and English disclaimer', () => {
  const result = prepareContent(starter);
  for (const rows of Object.values(result.sections)) assert.deepEqual(rows, [{ todo: 'TODO' }]);
  assert.ok(Object.hasOwn(result.sections, 'gene-testing'));
  assert.ok(Object.hasOwn(result.sections, 'egypt-statistics'));
  assert.equal(result.disclaimer.ar, 'هذه المطوية للتوعية فقط ولا تُغني عن استشارة الطبيب...');
  assert.equal(result.disclaimer.en, 'TODO');
});

for (const kind of ['claim', 'statistic', 'drug']) {
  test(`${kind}: preserve both strings verbatim and attach the mapped source`, () => {
    const data = fixture(kind);
    const [row] = prepareContent(data).sections.treatment;
    assert.deepEqual(row, { ...data.sections.treatment[0], sources: [data.sources.ref] });
  });
}

for (const [reason, change] of Object.entries({
  'Arabic missing': d => { delete d.sections.treatment[0].ar; },
  'English blank': d => { d.sections.treatment[0].en = ' '; },
  'English TODO': d => { d.sections.treatment[0].en = 'TODO'; },
  'source map absent': d => { delete d.claimSources; },
  'mapping missing': d => { delete d.claimSources.sample; },
  'mapping empty': d => { d.claimSources.sample = []; },
  'one of two sources unresolved': d => { d.claimSources.sample.push('absent'); },
  'source list absent': d => { delete d.sources; },
  'year missing': d => { delete d.sources.ref.year; },
  'year invalid': d => { d.sources.ref.year = 'unknown'; },
  'source name missing': d => { delete d.sources.ref.name; },
  'source link missing': d => { delete d.sources.ref.url; },
  'source link relative': d => { d.sources.ref.url = '/ref'; },
  'source link not web': d => { d.sources.ref.url = 'data:text/plain,ref'; },
  'editorial flag': d => { d.sections.treatment[0].flagged = true; },
  'literal Arabic warning': d => { d.sections.treatment[0].ar += '\u26a0'; },
  'literal English warning': d => { d.sections.treatment[0].en += '\u26a0\ufe0f'; },
  'inherited source key': d => { d.claimSources.sample = ['constructor']; },
})) {
  test(`withhold the entire drug entry: ${reason}`, () => {
    const data = fixture('drug');
    change(data);
    assertWithheld(data);
  });
}

test('a missing year hides only the affected entry, including its citation', () => {
  const data = fixture('statistic');
  data.sections.treatment.push({ id: 'other', kind: 'claim', ar: 'ب', en: 'B' });
  data.sources.second = { ...data.sources.ref, year: 2023 };
  data.claimSources.other = ['second'];
  delete data.sources.ref.year;
  const [missing, other] = prepareContent(data).sections.treatment;
  assert.deepEqual(missing, { todo: 'TODO' });
  assert.equal(other.id, 'other');
  assert.deepEqual(other.sources, [data.sources.second]);
});

test('unknown fields are rejected, not forwarded to a renderer or echoed in errors', () => {
  const data = fixture();
  data.sections.treatment[0].studentId = 'private-token';
  assert.throws(() => prepareContent(data), { message: 'Unexpected content field.' });
});

test('duplicate claim IDs cannot silently share an approval or source mapping', () => {
  const data = fixture();
  data.sections['gene-testing'].push({ ...data.sections.treatment[0] });
  assert.throws(() => prepareContent(data), /Duplicate entry ID/);
});

test('reject team text with decimal digits in either language before publication', () => {
  for (const [lang, digit] of [['ar', '\u0661'], ['en', '1']]) {
    const data = fixture();
    data.sections.team = data.sections.treatment.splice(0);
    data.sections.team[0][lang] += digit;
    assert.throws(() => prepareContent(data), { message: 'Team credits must not contain numbers.' });
  }
});

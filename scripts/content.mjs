const sections = [
  'cover', 'cell-journey', 'screening-guide', 'risk-guide', 'symptoms', 'myth-fact',
  'treatment', 'gene-testing', 'statistics', 'egypt-statistics', 'hundred-million-health',
  'references', 'team', 'videos',
];
const disclaimerAr = 'هذه المطوية للتوعية فقط ولا تُغني عن استشارة الطبيب...';
const kinds = ['claim', 'statistic', 'drug'];
const key = value => typeof value === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(value);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const ready = value => typeof value === 'string' && value.trim() !== '' && !/\bTODO\b|\u26a0/iu.test(value);

function fields(obj, allowed) {
  if (!record(obj)) throw new Error('Expected a content object.');
  if (Object.keys(obj).some(k => !allowed.includes(k))) throw new Error('Unexpected content field.');
}

function citation(source) {
  if (!record(source)) return null;
  fields(source, ['name', 'year', 'url']);
  if (!record(source.name)) return null;
  fields(source.name, ['ar', 'en']);
  if (!ready(source.name.ar) || !ready(source.name.en)) return null;
  if (!['string', 'number'].includes(typeof source.year) || !/^[1-9]\d{3}$/.test(String(source.year))) return null;
  if (!ready(source.url) || !/^https?:\/\//i.test(source.url) || /[\s\\]/u.test(source.url)) return null;
  try {
    const url = new URL(source.url);
    if (url.username || url.password) return null;
  } catch {
    return null;
  }
  return { name: { ar: source.name.ar, en: source.name.en }, year: source.year, url: source.url };
}

// A later renderer consumes only this projection, never the editorial input.
// Diagnostics identify a section and position, not withheld text, IDs or URLs.
export function prepareContent(input, note = () => {}) {
  fields(input, ['disclaimer', 'sections', 'claimSources', 'sources']);
  fields(input.disclaimer, ['ar', 'en']);
  if (input.disclaimer.ar !== disclaimerAr) throw new Error('Required Arabic disclaimer changed or missing.');
  const groups = input.sections ?? {};
  fields(groups, sections);
  const mappings = input.claimSources ?? {};
  const refs = input.sources ?? {};
  if (!record(mappings) || !record(refs)) throw new Error('Expected source maps.');

  const en = ready(input.disclaimer.en) ? input.disclaimer.en : 'TODO';
  if (en === 'TODO') note('disclaimer.en: TODO');
  const result = { disclaimer: { ar: disclaimerAr, en }, sections: {} };
  const seen = new Set();
  for (const section of sections) {
    const rows = groups[section] ?? [];
    if (!Array.isArray(rows)) throw new Error('Expected a section array.');
    // These explicit empty arrays declare generated credits/references or optional media,
    // not missing medical copy. Nonempty rows still pass every validation rule below.
    if (!rows.length && !(Array.isArray(groups[section]) && ['references', 'team', 'videos'].includes(section))) {
      result.sections[section] = [{ todo: 'TODO' }];
      note(`${section}: TODO (no entries)`);
      continue;
    }
    result.sections[section] = rows.map((row, index) => {
      const hold = reason => {
        note(`${section}[${index}]: TODO (${reason})`);
        return { todo: 'TODO' };
      };
      fields(row, ['id', 'kind', 'ar', 'en', 'flagged']);
      if (section === 'team' && [row.ar, row.en, row.id].some(s => typeof s === 'string' && /\p{Nd}/u.test(s))) {
        throw new Error('Team credits must not contain numbers.');
      }
      if (!key(row.id) || !kinds.includes(row.kind)) throw new Error('Invalid entry ID or kind.');
      if (seen.has(row.id)) throw new Error('Duplicate entry ID.');
      seen.add(row.id);
      if (Object.hasOwn(row, 'flagged') && row.flagged !== false) return hold('awaiting confirmation');
      if (!ready(row.ar) || !ready(row.en)) return hold('missing or marked bilingual copy');
      const ids = Object.hasOwn(mappings, row.id) ? mappings[row.id] : null;
      if (!Array.isArray(ids) || !ids.length) return hold('missing source mapping');
      const sources = ids.map(id => key(id) && Object.hasOwn(refs, id) ? citation(refs[id]) : null);
      if (sources.some(ref => !ref)) return hold('incomplete citation');
      return { id: row.id, kind: row.kind, ar: row.ar, en: row.en, sources };
    });
  }
  return result;
}

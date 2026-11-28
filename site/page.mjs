const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const media = { team: {
  // Team-member selfie; all seven participants approved publication of this derivative.
  approved: true,
  file: 'junior-cancer-biologists.webp', width: 1280, height: 720,
  alt: { ar: 'صورة جماعية لسبعة من أعضاء الفريق، واسم Junior Cancer Biologists بخط أبيض أعلى الصورة.',
    en: 'Seven team members pose together beneath the handwritten Junior Cancer Biologists name.' },
}, videos: [] };

const names = ['أفرايم ماريو مختار', 'بولا إسحق كامل', 'ميخائيل سمير عطية', 'چوناثان إسامة لويس', 'دانا أشرف على', 'نور أحمد ماجد', 'چنى محمد مرشد'];
const coverArt = `<svg class="cover-art" aria-hidden="true" viewBox="0 0 360 320" fill="none">
  <circle cx="179" cy="160" r="136" fill="#0e3274"/><circle cx="179" cy="160" r="126" stroke="#709bee" stroke-dasharray="2 8"/>
  <ellipse cx="182" cy="160" rx="161" ry="65" transform="rotate(-29 182 160)" stroke="#739bdf"/>
  <g transform="rotate(20 180 160)" stroke-linecap="round"><path d="M143 42C247 109 247 139 179 163S107 235 219 281" stroke="#557cdb" stroke-width="19"/>
  <path d="M204 42C102 108 108 138 179 163S251 235 145 281" stroke="#ffb4aa" stroke-width="19"/>
  <path d="M153 75H194M141 90H207M131 108H217M136 126H211M157 144H193M159 181H198M142 197H216M135 218H222M147 239H209M161 254H191" stroke="#bdd4ff" stroke-width="5"/></g>
  <circle cx="62" cy="223" r="12" fill="#a7c3fc"/><circle cx="62" cy="223" r="5" fill="#5268ad"/><circle cx="288" cy="91" r="8" fill="#ffae9e"/></svg>`;

export function renderPage(lang, data, fonts = '') {
  const ar = lang === 'ar';
  const t = (a, e) => ar ? a : e;
  const locale = t('ar-EG', 'en');
  const rows = Object.values(data.sections).flat().filter(r => r.id);
  const byId = new Map(rows.map(r => [r.id, r]));
  const pending = `<p class="pending"><bdi>TODO</bdi> ${t('النص لسه تحت المراجعة.', 'This text is awaiting review.')}</p>`;
  const sourceLabels = new Map([
    ['gco.iarc.who.int', 'IARC / GLOBOCAN'],
    ['www.uspreventiveservicestaskforce.org', 'USPSTF'],
  ]);
  const ref = (s, compact = false) => `<a class="source" href="${esc(s.url)}">${esc((compact && sourceLabels.get(new URL(s.url).hostname)) || s.name[lang])} · <bdi>${esc(s.year)}</bdi></a>`;
  const refs = r => `<small class="citations">${r.sources.map(s => ref(s,true)).join(' · ')}</small>`;
  const entry = r => `<div class="entry" data-entry="${esc(r.id)}"><p>${r.kind === 'drug' ? `<a href="${esc(r.sources[0].url)}">${esc(r[lang])}</a>` : esc(r[lang])}</p>${refs(r)}</div>`;
  const entries = ids => ids.map(id => byId.get(id)).filter(Boolean).map(entry).join('') || pending;
  const sectionEntries = id => data.sections[id].filter(r => r.id).map(entry).join('') || pending;
  const scope = `<p>${t('هنا بتختار موضوع تقراه، مش موعد فحص خاص بيك.', 'You are choosing a topic to read, not a personal screening schedule.')}</p>${entries(['screening-context'])}`;
  const disclaimer = `<p class="disclaimer">${esc(data.disclaimer[lang])}</p>`;
  const detail = (title, body, group = '', open = false) => `<details class="fold"${group ? ` name="${group}"` : ''}${open ? ' open' : ''}><summary>${esc(title)}</summary><div class="inside">${body}</div></details>`;
  const picker = (group, choices) => choices.map(([label, ids], i) => detail(label, entries(ids), group, i === 0)).join('');
  const guide = choices => `<div class="guide" data-guide><div class="guide-start"><p>${t('حابب تقرا عن إيه؟', 'Which topic would you like to read about?')}</p><div class="actions">${choices.map(([label], i) => `<button type="button" data-choice="${i}">${esc(label)}</button>`).join('')}</div></div>${choices.map(([label, body], i) => `<div class="answer" data-answer="${i}"><h3 tabindex="-1">${esc(label)}</h3>${body}<div class="actions guide-controls"><button type="button" data-back>${t('ارجع للاختيارات', 'Back to topics')}</button><button type="button" data-reset>${t('ابدأ من جديد', 'Start again')}</button></div>${disclaimer}</div>`).join('')}</div>`;

  const statRows = data.sections['egypt-statistics'].filter(r => r.kind === 'statistic');
  const split = text => { const i = text.lastIndexOf(':'); return i < 0 ? [text, ''] : [text.slice(0, i), text.slice(i + 1).trim()]; };
  const [male, female] = ['eg-male-cases', 'eg-female-cases'].map(id => byId.get(id));
  let chart = '';
  if (male && female) {
    const pair = [male, female];
    const values = pair.map(r => Number(split(r.en)[1].replaceAll(',', '')));
    if (values.every(n => Number.isFinite(n) && n >= 0) && Math.max(...values) > 0) {
      chart = `<figure class="plot"><figcaption>${t('الحالات الجديدة حسب الجنس', 'New cases by sex')}</figcaption>${pair.map((r, i) => `<div class="bar"><span>${esc(r[lang])}</span><svg viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true"><rect width="200" height="8" rx="4" fill="#264775"/><rect width="${200 * values[i] / Math.max(...values)}" height="8" rx="4" fill="${i ? '#adc7ff' : '#ffae9e'}"/></svg>${refs(r)}</div>`).join('')}</figure>`;
    }
  }
  const table = statRows.length ? `<table><caption>${t('مصر، كل الأعمار، الجنسان معًا إلا لما نحدّد الجنس. تقديرات ٢٠٢٤.', 'Egypt, all ages, both sexes unless specified. Estimates for 2024.')}</caption><thead><tr><th scope="col">${t('المؤشر', 'Measure')}</th><th scope="col">${t('التقدير', 'Estimate')}</th></tr></thead><tbody>${statRows.map(r => { const [label, value] = split(r[lang]); return `<tr data-entry="${esc(r.id)}"><th scope="row">${esc(label)}${refs(r)}</th><td><bdi>${esc(value)}</bdi></td></tr>`; }).join('')}</tbody></table>` : pending;
  const statLead = ['eg-cases', 'eg-deaths'].map(id => byId.get(id)).filter(Boolean).map(r => { const [label, value] = split(r[lang]); return `<div><span>${esc(label)}</span><strong><bdi>${esc(value)}</bdi></strong>${refs(r)}</div>`; }).join('');
  const videos = media.videos.filter(v => v.approved === true);
  const topics = [
    ['biology','رحلة الخلية','Cell journey'], ['genes','جوه الخلية','Inside the cell'], ['risks','يا ترى مين الأكثر عرضة؟','Who is more at risk?'],
    ['statistics','مصر والعالم بالأرقام','Egypt and the world in numbers'], ['signs','علامات تستحق زيارة الطبيب','Signs worth a visit to the doctor'],
    ['screening','الفحص المبكر','Early detection'], ['guide','دليل الفحص','Screening guide'], ['myths','خرافات وحقائق','Myths and facts'],
    ['prevention','الوقاية والتغذية','Prevention and nutrition'], ['treatment','هل في طرق علاجية؟','What treatments are there?'],
    ['markers','ليه الدكاترة بيحلّلوا جينات الورم؟','Why do doctors analyse tumour genes?'], ['initiative','١٠٠ مليون صحة','100 Million Health'],
    ['references','المراجع','References'], ...(videos.length ? [['videos','فيديوهات الفريق','Team videos']] : []), ['team','Junior Cancer Biologists','Junior Cancer Biologists']
  ];
  const title = id => { const [, a, e] = topics.find(row => row[0] === id); return t(a,e); };
  const panel = (id, body, cls = '') => {
    const i = topics.findIndex(row => row[0] === id), next = topics[i + 1][0];
    const folio = `${t('فصل','Chapter')} ${(i + 1).toLocaleString(locale)} ${t('من','of')} ${topics.length.toLocaleString(locale)}`;
    return `<section class="chapter ${cls}" id="${id}" aria-labelledby="title-${id}"><h2 id="title-${id}">${esc(title(id))}</h2>${body}<div class="folio"><a href="#contents">${folio} · ${t('الفهرس','Contents')}</a><a href="#${next}">${t('التالي: ','Next: ')}${esc(title(next))}</a></div></section>`;
  };
  const options = [[t('تحليل براز FIT', 'FIT stool test'), byId.has('screening-context') ? ['fit'] : []], [t('منظار القولون', 'Colonoscopy'), byId.has('screening-context') ? ['colonoscopy'] : []]];
  const risk = [[t('عوامل يمكنك تغييرها', 'Factors you can change'), ['food-risk','activity-risk','tobacco-risk']], [t('عوامل لا يمكن تغييرها', 'Factors you cannot change'), ['age-risk','history-risk','inherited-risk']]];
  const methods = [[t('الجراحة والمنظار','Surgery and endoscopy'), ['surgery']], [t('العلاج الإشعاعي','Radiotherapy'), ['radiotherapy']], [t('العلاج الكيميائي','Chemotherapy'), ['chemotherapy']], [t('العلاج الموجّه','Targeted therapy'), ['targeted']], [t('العلاج المناعي','Immunotherapy'), ['immunotherapy']]];
  const drugs = data.sections.treatment.filter(r => r.kind === 'drug');
  const signs = ['sign-blood','sign-bowel','sign-pain','sign-emptying','sign-weight'].map(id=>byId.get(id)).filter(Boolean);
  const myths = ['symptoms','scope'].map(key=>['myth-','fact-'].map(p=>byId.get(p+key))).filter(pair=>pair.every(Boolean));
  const badges = ['MSI-H / dMMR','KRAS / NRAS','BRAF V600E','HER2','KRAS G12C','NTRK'];
  const sources = new Map(rows.flatMap(row => row.sources.map(s => [`${s.url}|${s.year}|${s.name.en}`, s])));
  const portrait = media.team.approved ? `<figure class="portrait"><img loading="lazy" decoding="async" src="${esc(media.team.file)}" width="${media.team.width}" height="${media.team.height}" alt="${esc(media.team.alt[lang])}"></figure>` : '';
  const film = videos.map(v => `<div data-film><button type="button" data-video="${esc(v.file)}">${t('افتح الفيديو: ','Load video: ')}${esc(v.title[lang])}</button><noscript><a href="${esc(v.file)}">${esc(v.title[lang])}</a></noscript></div>`).join('');

  const preload = fonts ? (ar ? ['arabic','latin'] : ['latin','arabic']).map(s => `<link rel="preload" as="font" type="font/woff2" crossorigin href="./cairo-${s}.woff2">`).join('') : '';
  return `<!doctype html><html lang="${locale}" dir="${t('rtl','ltr')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#091b3c"><meta name="referrer" content="no-referrer"><title>${t('سرطان القولون والمستقيم','Colorectal cancer')} | Junior Cancer Biologists</title>${preload}<style>${fonts}</style><link rel="stylesheet" href="./style.css"><script defer src="./brochure.js"></script></head><body>
<a class="skip" href="#main">${t('روح للمحتوى','Skip to content')}</a><header class="mast"><a class="wordmark" href="#cover"><span class="seal" aria-hidden="true">JCB</span><bdi>Junior Cancer Biologists</bdi></a><a class="locale" data-language="${t('en','ar')}" hreflang="${t('en','ar-EG')}" lang="${t('en','ar')}" href="./${t('en','index')}.html">${t('English','العربية')}</a></header>
<main id="main"><section id="cover" class="cover"><div class="cover-copy"><p class="byline">${t('جامعة بدر بالقاهرة · كلية التكنولوجيا الحيوية','Badr University in Cairo · School of Biotechnology')}</p><h1>${t('سرطان القولون والمستقيم','Colorectal cancer')}</h1><p>${t('مطوية تفاعلية من طلاب بيولوجيا السرطان', 'An interactive brochure from the cancer biology students')}</p>${sectionEntries('cover')}<div class="actions"><a class="primary" href="#contents">${t('افتح المطوية','Open the brochure')}</a><a href="#statistics">${t('شوف أرقام مصر','Explore Egypt’s figures')}</a></div></div>${coverArt}</section>
<nav id="contents" aria-labelledby="contents-label"><h2 id="contents-label">${t('اختار الصفحة اللي تهمك','Find your page')}</h2><div class="index">${topics.map(([id,a,e]) => `<a href="#${id}">${esc(t(a,e))}</a>`).join('')}</div></nav>
${panel('biology', `<h3>${t('ما هو سرطان القولون والمستقيم؟','What is colorectal cancer?')}</h3>${entries(['biology','journey'])}`)}
${panel('genes', `<h3>${t('ماذا يحدث داخل الخلية؟','What happens inside the cell?')}</h3>${picker('cell', [['APC',['apc']],['KRAS',['kras']]])}`)}
${panel('risks', guide(risk.map(([label, ids]) => [label, entries(ids)])))}
${panel('statistics', `<p class="byline">${t('مصر · تقديرات ٢٠٢٤ · كل الأعمار','Egypt · 2024 estimates · all ages')}</p><div class="numbers">${statLead}</div>${chart}${detail(t('اقرا جدول مصر بالكامل','Read the complete Egypt table'),table)}${detail(t('الأرقام اتحسبت إزاي؟','How were the figures estimated?'),entries(['eg-inc-method','eg-mort-method','eg-standard','eg-prev-method']))}${detail(t('العالم · بيانات ٢٠٢٢','Worldwide · 2022 data'),sectionEntries('statistics'))}`, 'atlas')}
${panel('signs', entries(['sign-context']) + signs.map((r,i)=>detail(t('افتح البطاقة ','Open card ')+(i+1).toLocaleString(locale),entry(r),'signs')).join(''))}
${panel('screening', scope + options.map(([label, ids]) => detail(label,entries(ids))).join(''))}
${panel('guide', scope + guide(options.map(([label, ids]) => [label, entries(ids)])))}
${panel('myths', myths.map(([myth,fact],i)=>detail(t('افتح المقارنة ','Open comparison ')+(i+1).toLocaleString(locale),`<h3>${t('خرافة','Myth')}</h3>${entry(myth)}<h3 class="fact">${t('الحقيقة','Fact')}</h3>${entry(fact)}`)).join('') || pending)}
${panel('prevention', entries(['produce','meat','movement','smoking']))}
${panel('treatment', `<p>${t('اختار موضوع تقرا عنه. الدليل مش بيختار علاج ليك.', 'Choose a topic to read about. This explorer does not select a treatment for you.')}</p>${picker('method',methods)}${detail(t('سرطان القولون: ماذا تعني المرحلة؟','Colon cancer: what does the stage mean?'),picker('stage',['I','II','III','IV'].map((s,i) => [t('المرحلة ','Stage ')+s,[`stage-${i+1}`]])))}${drugs.length ? detail(t('ملحق الموقع: أمثلة من قرارات FDA الأمريكية','Website supplement: selected US FDA decisions'),`<p>${t('هذه قرارات أمريكية مؤرخة، وليست توصيات شخصية أو دليلًا على تسجيل الدواء أو توافره أو تغطيته في مصر.', 'These are dated US decisions, not personal recommendations or evidence of registration, availability or coverage in Egypt.')}</p>` + drugs.map(entry).join('')) : ''}<a class="jump" href="#markers">${title('markers')}</a>`)}
${panel('markers', `<p class="byline">${t('ملحق الموقع · التكنولوجيا الحيوية','Website supplement · biotechnology')}</p>${picker('marker',badges.map((label,i) => [label,[['msi','ras','braf','her-two','kras-g','ntrk'][i]]]))}`)}
${panel('initiative', `${sectionEntries('hundred-million-health')}<a class="jump" href="https://100millionseha.eg">${t('موقع المبادرة الرسمي','Official initiative website')} <bdi>100millionseha.eg</bdi></a>`)}
${panel('references', `<ol class="refs">${[...sources.values()].map(s => `<li>${ref(s)}</li>`).join('')}</ol>`)}
${film ? panel('videos', film) : ''}
<section class="chapter team" id="team" aria-labelledby="title-team"><h2 id="title-team"><bdi lang="en" dir="ltr">Junior Cancer Biologists</bdi></h2><p class="byline">${t('كلية التكنولوجيا الحيوية · طلاب الفرقة الثالثة «بيولوجيا السرطان»','School of Biotechnology · third-year cancer biology students')}</p>${portrait}<h3>${t('فريق المطوية','The brochure team')}</h3><ul class="roster" lang="ar" dir="rtl">${names.map(n=>`<li>${n}</li>`).join('')}</ul><p>${t('تحت إشراف: أ.م.د هيثم محمد، أستاذ مساعد التكنولوجيا الحيوية','Supervised by Associate Professor of Biotechnology')}<span ${ar?'hidden':''} lang="ar" dir="rtl"> هيثم محمد</span></p><p>${t('تحت رعاية: أ.د وائل سمير، عميد كلية التكنولوجيا الحيوية','Under the patronage of the Dean of the School of Biotechnology, Professor')}<span ${ar?'hidden':''} lang="ar" dir="rtl"> وائل سمير</span></p></section>
</main><footer><a href="#contents">${t('ارجع للفهرس','Back to contents')}</a><p lang="ar" dir="rtl">${esc(data.disclaimer.ar)}</p>${ar?'':disclaimer}<bdi>Junior Cancer Biologists</bdi></footer></body></html>`;
}

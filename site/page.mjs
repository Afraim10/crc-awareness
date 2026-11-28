import { helix, specimen } from './specimen.mjs';
import { filmList, printView, quizBody } from './campaign.mjs';
import { icon, labPlate, lining, trifold } from './exhibition.mjs';
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const media = { team: {
  // Team-member selfie; all seven participants approved publication of this derivative.
  approved: true,
  file: 'junior-cancer-biologists.webp', width: 1280, height: 720,
  alt: { ar: 'صورة جماعية لسبعة من أعضاء الفريق، واسم Junior Cancer Biologists بخط أبيض أعلى الصورة.',
    en: 'Seven team members pose together beneath the handwritten Junior Cancer Biologists name.' },
} };

const names = ['أفرايم ماريو مختار', 'بولا إسحق كامل', 'ميخائيل سمير عطية', 'چوناثان إسامة لويس', 'دانا أشرف على', 'نور أحمد ماجد', 'چنى محمد مرشد'];

export function renderPage(lang, data, fonts = '', reviewPrint = false) {
  const ar = lang === 'ar';
  const t = (a, e) => ar ? a : e;
  const locale = t('ar-EG', 'en');
  const rows = Object.values(data.sections).flat().filter(r => r.id);
  const byId = new Map(rows.map(r => [r.id, r]));
  const pending = `<p class="pending"><bdi>TODO</bdi> ${t('النص لسه تحت المراجعة.', 'This text is awaiting review.')}</p>`;
  const sourceLabels = new Map([
    ['gco.iarc.who.int', 'IARC / GLOBOCAN'],
    ['www.uspreventiveservicestaskforce.org', 'USPSTF'],
    ['www.cancer.gov','NCI'], ['www.who.int','WHO'], ['www.fda.gov','FDA'], ['pmc.ncbi.nlm.nih.gov','ESMO'], ['medlineplus.gov','MedlinePlus'], ['www.niddk.nih.gov','NIDDK'],
  ]);
  const ref = (s, compact = false) => `<a class="source" href="${esc(s.url)}"${compact ? ` title="${esc(s.name[lang])}" aria-label="${esc(s.name[lang])} · ${esc(s.year)}"` : ''}>${esc((compact && sourceLabels.get(new URL(s.url).hostname)) || s.name[lang])} · <bdi>${esc(s.year)}</bdi></a>`;
  const refs = r => `<small class="citations">${r.sources.map(s => ref(s,true)).join(' · ')}</small>`;
  const entry = r => `<div class="entry" data-entry="${esc(r.id)}"><p>${r.kind === 'drug' ? `<a href="${esc(r.sources[0].url)}">${esc(r[lang])}</a>` : esc(r[lang])}</p>${refs(r)}</div>`;
  const entries = ids => ids.map(id => byId.get(id)).filter(Boolean).map(entry).join('') || pending;
  const sectionEntries = id => data.sections[id].filter(r => r.id).map(entry).join('') || pending;
  const scope = `<p>${t('هنا بتختار موضوع تقراه، مش موعد فحص خاص بيك.', 'You are choosing a topic to read, not a personal screening schedule.')}</p>${entries(['screening-context'])}`;
  const disclaimer = `<p class="disclaimer">${esc(data.disclaimer[lang])}</p>`;
  const detail = (title, body, group = '', open = false, glyph = '') => `<details class="fold"${group ? ` name="${group}"` : ''}${open ? ' open' : ''}><summary>${glyph ? icon(glyph) : ''}<bdi>${esc(title)}</bdi></summary><div class="inside">${body}</div></details>`;
  const picker = (group, choices) => choices.map(([label, ids], i) => detail(label, entries(ids), group, i === 0, ['method','cell'].includes(group) ? ids[0] : '')).join('');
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
  const quiz = quizBody(byId,t,locale,entry,esc);
  const topics = [
    ['biology','رحلة الخلية','Cell journey'], ['genes','جوه الخلية','Inside the cell'], ['risks','يا ترى مين الأكثر عرضة؟','Who is more at risk?'],
    ['statistics','مصر والعالم بالأرقام','Egypt and the world in numbers'], ['signs','علامات تستحق زيارة الطبيب','Signs worth a visit to the doctor'],
    ['screening','الفحص المبكر','Early detection'], ['guide','دليل الفحص','Screening guide'], ['myths','خرافات وحقائق','Myths and facts'],
    ['prevention','الوقاية والتغذية','Prevention and nutrition'], ['treatment','هل في طرق علاجية؟','What treatments are there?'],
    ['markers','ليه الدكاترة بيحلّلوا جينات الورم؟','Why do doctors analyse tumour genes?'], ['initiative','١٠٠ مليون صحة','100 Million Health'],
    ['videos','شاهد الحملة','Campaign films'], ...(quiz ? [['quiz','اختبر معلوماتك','Brochure quiz']] : []), ['references','المراجع','References'], ['team','Junior Cancer Biologists','Junior Cancer Biologists']
  ];
  const title = id => { const [, a, e] = topics.find(row => row[0] === id); return t(a,e); };
  const groups = [[t('فهم المرض','Understand the disease'),topics.slice(0,4)], [t('العلامات والفحص','Signs and screening'),topics.slice(4,9)], [t('العلاج والرعاية','Treatment and care'),topics.slice(9,12)], [t('شارك وتعلّم','Watch and learn'),topics.slice(12)]];
  const panel = (id, body, cls = '') => {
    const i = topics.findIndex(row => row[0] === id), next = topics[i + 1][0];
    const folio = `${t('فصل','Chapter')} ${(i + 1).toLocaleString(locale)} ${t('من','of')} ${topics.length.toLocaleString(locale)}`;
    return `<section class="chapter ${cls}" id="${id}" aria-labelledby="title-${id}"><div class="chapter-head"><span class="chapter-no">${icon(id)} ${t('فصل','Chapter')} <bdi>${(i+1).toLocaleString(locale,{minimumIntegerDigits:2})}</bdi></span><h2 id="title-${id}">${esc(title(id))}</h2>${id === 'genes' ? helix : id === 'markers' ? labPlate() : ''}</div><div class="chapter-body">${body}</div><div class="folio"><a href="#contents">${folio} · ${t('الفهرس','Contents')}</a><a href="#${next}">${t('التالي: ','Next: ')}${esc(title(next))}</a></div></section>`;
  };
  const options = [[t('تحليل براز FIT', 'FIT stool test'), byId.has('screening-context') ? ['fit'] : []], [t('منظار القولون', 'Colonoscopy'), byId.has('screening-context') ? ['colonoscopy'] : []]];
  const risk = [[t('عوامل يمكنك تغييرها', 'Factors you can change'), ['food-risk','activity-risk','tobacco-risk']], [t('عوامل لا يمكن تغييرها', 'Factors you cannot change'), ['age-risk','history-risk','inherited-risk']]];
  const methods = [[t('الجراحة والمنظار','Surgery and endoscopy'), ['surgery']], [t('العلاج الإشعاعي','Radiotherapy'), ['radiotherapy']], [t('العلاج الكيميائي','Chemotherapy'), ['chemotherapy']], [t('العلاج الموجّه','Targeted therapy'), ['targeted']], [t('العلاج المناعي','Immunotherapy'), ['immunotherapy']]];
  const drugs = data.sections.treatment.filter(r => r.kind === 'drug');
  const signs = ['sign-blood','sign-bowel','sign-pain','sign-emptying','sign-weight'].map(id=>byId.get(id)).filter(Boolean);
  const signLabels = {'sign-blood':t('دم أو نزيف','Blood or bleeding'),'sign-bowel':t('تغيّر عادات الإخراج','Changes in bowel habits'),'sign-pain':t('ألم أو انتفاخ','Pain or bloating'),'sign-emptying':t('الشعور بعدم الإفراغ','Incomplete emptying'),'sign-weight':t('الوزن والتعب','Weight and fatigue')};
  const myths = ['symptoms','scope'].map(key=>['myth-','fact-'].map(p=>byId.get(p+key))).filter(pair=>pair.every(Boolean));
  const badges = ['MSI-H / dMMR','KRAS / NRAS','BRAF V600E','HER2','KRAS G12C','NTRK'];
  const sources = new Map(rows.flatMap(row => row.sources.map(s => [`${s.url}|${s.year}|${s.name.en}`, s])));
  const portrait = media.team.approved ? `<figure class="portrait"><img loading="lazy" decoding="async" src="${esc(media.team.file)}" width="${media.team.width}" height="${media.team.height}" alt="${esc(media.team.alt[lang])}"></figure>` : '';

  const preload = fonts ? (ar ? ['arabic','latin'] : ['latin','arabic']).map(s => `<link rel="preload" as="font" type="font/woff2" crossorigin href="./cairo-${s}.woff2">`).join('') : '';
  return `<!doctype html><html lang="${locale}" dir="${t('rtl','ltr')}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#091b3c"><meta name="referrer" content="no-referrer"><title>${t('سرطان القولون والمستقيم','Colorectal cancer')} | Junior Cancer Biologists</title>${preload}<style>${fonts}</style><link rel="stylesheet" href="./style.css"><script defer src="./brochure.js"></script></head><body>
<a class="skip" href="#main">${t('روح للمحتوى','Skip to content')}</a><header class="mast"><a class="wordmark" href="#cover"><svg viewBox="0 0 32 42" width="28" height="37" aria-hidden="true" fill="none" stroke-linecap="round"><path d="M7 36L22 13Q27 2 16 3Q5 3 10 14l15 22" stroke="#83afce" stroke-width="6"/><path d="M7 36l11-17" stroke="#ffb4a4" stroke-width="6"/></svg><bdi>Junior Cancer Biologists</bdi></a><nav class="mast-nav" aria-label="${t('روابط سريعة','Quick links')}"><a href="#contents">${t('الفهرس','Chapters')}</a><a href="#statistics">${t('مصر بالأرقام','Egypt in numbers')}</a><a href="#team">${t('الفريق','The team')}</a></nav><a class="locale" data-language="${t('en','ar')}" hreflang="${t('en','ar-EG')}" lang="${t('en','ar')}" href="./${t('en','index')}.html">${t('English','العربية')}</a></header>
<div class="reading-progress" aria-hidden="true"></div><main id="main"><section id="cover" class="cover"><div class="cover-copy"><p class="byline">${t('جامعة بدر بالقاهرة · كلية التكنولوجيا الحيوية','Badr University in Cairo · School of Biotechnology')}</p><h1>${t('سرطان القولون والمستقيم','Colorectal cancer')}</h1><p class="deck">${t('مطوية تفاعلية من طلاب بيولوجيا السرطان.','An interactive brochure from the cancer biology students.')}</p><div class="actions"><a class="primary" href="#biology">${t('ابدأ رحلة الخلية','Start the cell journey')}</a><a href="#statistics">${t('مصر بالأرقام','Explore Egypt’s figures')}</a></div></div>${trifold(t)}${reviewPrint?printView(true,t):''}<aside class="cover-note" aria-label="${t('من الدليل','From the guide')}"><span class="note-label">${t('من الدليل','From the guide')}</span>${sectionEntries('cover')}</aside></section>
<nav id="contents" aria-labelledby="contents-label"><div class="index-heading"><h2 id="contents-label">${t('دليلك إلى الفصول','Explore the chapters')}</h2><span>${topics.length.toLocaleString(locale)} ${t('فصلًا','chapters')}</span></div><div class="index">${groups.map(([group,items])=>`<div><h3>${esc(group)}</h3>${items.map(([id,a,e]) => `<a href="#${id}">${icon(id)}<b>${esc(t(a,e))}</b><span>${(topics.findIndex(row=>row[0]===id)+1).toLocaleString(locale,{minimumIntegerDigits:2})}</span></a>`).join('')}</div>`).join('')}</div></nav>
${panel('biology', `<div class="cell-journey"><h3>${t('ما هو سرطان القولون والمستقيم؟','What is colorectal cancer?')}</h3>${['biology','journey'].map((id,i)=>`<div class="tissue-step">${lining(Boolean(i))}${entries([id])}</div>`).join('')}</div>${specimen(t)}`)}
${panel('genes', `<h3>${t('ماذا يحدث داخل الخلية؟','What happens inside the cell?')}</h3>${picker('cell', [['APC',['apc']],['KRAS',['kras']]])}`)}
${panel('risks', guide(risk.map(([label, ids]) => [label, entries(ids)])))}
${panel('statistics', `<p class="byline">${t('مصر · تقديرات ٢٠٢٤ · كل الأعمار','Egypt · 2024 estimates · all ages')}</p><div class="numbers">${statLead}</div>${chart}${detail(t('اقرا جدول مصر بالكامل','Read the complete Egypt table'),table)}${detail(t('الأرقام اتحسبت إزاي؟','How were the figures estimated?'),entries(['eg-inc-method','eg-mort-method','eg-standard','eg-prev-method']))}${detail(t('العالم · بيانات ٢٠٢٢','Worldwide · 2022 data'),sectionEntries('statistics'))}`, 'atlas')}
${panel('signs', entries(['sign-context']) + `<div class="sign-list">${signs.map(r=>detail(signLabels[r.id],entry(r),'signs',false,({'sign-emptying':'empty','sign-bowel':'bowel','sign-pain':'pain','sign-weight':'weight','sign-blood':'blood'})[r.id])).join('')}</div>`)}
${panel('screening', scope + options.map(([label, ids],i) => detail(label,entries(ids),'',false,i?'screening':'fit')).join(''))}
${panel('guide', scope + guide(options.map(([label, ids]) => [label, entries(ids)])))}
${panel('myths', myths.length ? `<div class="myth-pairs">${myths.map(([myth,fact])=>`<article><h3>${t('خرافة','Myth')}</h3>${entry(myth)}${detail(t('اكشف الحقيقة','Reveal the fact'),`<h3 class="fact">${t('الحقيقة','Fact')}</h3>${entry(fact)}`)}</article>`).join('')}</div>` : pending)}
${panel('prevention', `<div class="habits">${[['produce','prevention'],['meat','plate'],['movement','movement'],['smoking','smoke']].map(([id,glyph])=>`<div>${icon(glyph)}${entries([id])}</div>`).join('')}</div>`)}
${panel('treatment', `<p>${t('اختار موضوع تقرا عنه. الدليل مش بيختار علاج ليك.', 'Choose a topic to read about. This explorer does not select a treatment for you.')}</p>${picker('method',methods)}${detail(t('سرطان القولون: ماذا تعني المرحلة؟','Colon cancer: what does the stage mean?'),picker('stage',['I','II','III','IV'].map((s,i) => [t('المرحلة ','Stage ')+s,[`stage-${i+1}`]])))}${drugs.length ? detail(t('ملحق الموقع: أمثلة من قرارات FDA الأمريكية','Website supplement: selected US FDA decisions'),`<p>${t('هذه قرارات أمريكية مؤرخة، وليست توصيات شخصية أو دليلًا على تسجيل الدواء أو توافره أو تغطيته في مصر.', 'These are dated US decisions, not personal recommendations or evidence of registration, availability or coverage in Egypt.')}</p>` + drugs.map(entry).join('')) : ''}<a class="jump" href="#markers">${title('markers')}</a>`)}
${panel('markers', `<p class="byline">${t('ملحق الموقع · التكنولوجيا الحيوية','Website supplement · biotechnology')}</p>${picker('marker',badges.map((label,i) => [label,[['msi','ras','braf','her-two','kras-g','ntrk'][i]]]))}`)}
${panel('initiative', `${sectionEntries('hundred-million-health')}<a class="jump" href="https://100millionseha.eg">${t('موقع المبادرة الرسمي','Official initiative website')} <bdi>100millionseha.eg</bdi></a>`)}
${panel('videos', filmList(t))}
${quiz ? panel('quiz', quiz) : ''}
${panel('references', `<ol class="refs">${[...sources.values()].map(s => `<li>${ref(s)}</li>`).join('')}</ol>`)}
${reviewPrint?printView(false,t):''}
<section class="chapter team" id="team" aria-labelledby="title-team"><h2 id="title-team"><bdi lang="en" dir="ltr">Junior Cancer Biologists</bdi></h2><p class="byline">${t('كلية التكنولوجيا الحيوية · طلاب الفرقة الثالثة «بيولوجيا السرطان»','School of Biotechnology · third-year cancer biology students')}</p>${portrait}<p class="dedication">${t('لكل من يبحث عن إجابة، ولكل من يجلس إلى جواره ويقرأ معه.','For everyone looking for answers, and for the person sitting beside them, reading along.')}</p><h3>${t('فريق المطوية','The brochure team')}</h3><ul class="roster" lang="ar" dir="rtl">${names.map(n=>`<li>${n}</li>`).join('')}</ul><p>${t('تحت إشراف: أ.م.د هيثم محمد، أستاذ مساعد التكنولوجيا الحيوية','Supervised by Associate Professor of Biotechnology')}<span ${ar?'hidden':''} lang="ar" dir="rtl"> هيثم محمد</span></p><p>${t('تحت رعاية: أ.د وائل سمير، عميد كلية التكنولوجيا الحيوية','Under the patronage of the Dean of the School of Biotechnology, Professor')}<span ${ar?'hidden':''} lang="ar" dir="rtl"> وائل سمير</span></p></section>
</main><footer><a href="#contents">${t('ارجع للفهرس','Back to contents')}</a><p lang="ar" dir="rtl">${esc(data.disclaimer.ar)}</p>${ar?'':disclaimer}<bdi>Junior Cancer Biologists</bdi></footer><a class="to-cover" hidden href="#cover" aria-label="${t('العودة إلى الغلاف','Back to cover')}">↑</a>${reviewPrint?`<dialog class="print-dialog" aria-label="${t('المطوية الأصلية','Original brochure artwork')}"><form method="dialog"><button autofocus>${t('إغلاق','Close')}</button></form><img alt=""></dialog>`:''}</body></html>`;
}

import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { media } from '../site/page.mjs';

const base = `http://127.0.0.1:${Number(process.env.CRC_AUDIT_PORT || 4173)}/crc-awareness/`;
const previewTeam = process.argv.includes('--preview-team');
const results = fileURLToPath(new URL(previewTeam ? '../../crc-editorial/team-preview-audit/' : '../audit-results/', import.meta.url));
const browser = await chromium.launch();
await mkdir(results, {recursive:true});
const links = new Set();
try {
  for (const [file, lang, dir] of [['index.html','ar-EG','rtl'],['en.html','en','ltr']]) {
    const context = await browser.newContext({ viewport:{width:360,height:800}, reducedMotion:'reduce', serviceWorkers:'block' });
    const page = await context.newPage();
    const errors = [], unexpected = [];
    page.on('pageerror',err => errors.push(err.message));
    page.on('request', req => { if (!req.url().startsWith(base) || req.method() !== 'GET' || req.resourceType() === 'media') unexpected.push(req.url()); });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
    let bytes = 0;
    cdp.on('Network.loadingFinished', event => { bytes += event.encodedDataLength; });
    await page.goto(base+file, { waitUntil:'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const portrait = page.locator('#team .portrait img');
    const expectPhoto = media.team.approved === true;
    assert.equal(await portrait.count(), Number(expectPhoto), 'Unexpected team photo visibility');
    const checkPortrait = async () => {
      if (!expectPhoto) {
        assert.ok(!(await page.content()).includes(media.team.file), 'Uncleared derivative referenced');
        return;
      }
      await portrait.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#team .portrait img')?.naturalWidth > 0);
      const box = await portrait.evaluate(async img => {
        await img.decode();
        const section = img.closest('section'), cs = getComputedStyle(section);
        const {width, height} = img.getBoundingClientRect();
        return { width, height, w: img.naturalWidth, h: img.naturalHeight,
          available: section.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
          motion: getComputedStyle(img).animationName, fit: getComputedStyle(img).objectFit, transform: getComputedStyle(img).transform };
      });
      assert.equal(box.w, media.team.width); assert.equal(box.h, media.team.height);
      assert.equal(box.motion,'none'); assert.equal(box.fit,'contain');
      assert.equal(box.transform, 'none'); assert.ok(await portrait.isVisible());
      assert.ok(Math.abs(box.width-box.available) < 2 && Math.abs(box.height-box.width*box.h/box.w) < 1, 'Uncropped full-width team photo');
      assert.equal(await portrait.getAttribute('alt'),media.team.alt[lang === 'en' ? 'en' : 'ar']);
    };
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.skip').evaluate(el => el === document.activeElement && el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none' && el.getBoundingClientRect().top >= 0));
    await page.keyboard.press('Enter');
    await checkPortrait();
    await page.waitForLoadState('networkidle');
    assert.ok(bytes > 0 && bytes < 1500000, `Cold load: ${bytes}`);
    console.log(`${lang} cold load (local HTTP, cache disabled): ${bytes} transferred bytes before videos`);
    assert.equal(await page.locator('html').getAttribute('lang'), lang);
    assert.equal(await page.locator('html').getAttribute('dir'), dir);
    for (const width of [360,390,768,1280]) {
      await page.setViewportSize({width,height:width<768?844:900});
      await page.evaluate(()=>scrollTo(0,0));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `${width}px page overflow`);
      const paper=page.locator('.paper-sheet i').first();
      await page.locator('#face-outer').focus(); await page.keyboard.press('ArrowDown');
      assert.ok(await page.locator('#face-inner').isChecked());
      assert.match(await paper.evaluate(el=>getComputedStyle(el).backgroundImage),/fold-inner\.webp/);
      assert.equal(await page.locator('.print-stage').evaluate(el=>getComputedStyle(el).animationName),'none');
      if(width===1280) await page.locator('.trifold').screenshot({path:`${results}/${lang}-brochure-reverse.png`});
      await page.keyboard.press('ArrowUp'); assert.ok(await page.locator('#face-outer').isChecked());
      await page.locator('#face-outer').evaluate(el=>el.blur());
      await page.screenshot({path:`${results}/${lang}-hero-${width}.png`});
      if(width===390 || width===1280) for (const id of ['biology','statistics','treatment','markers','team']) {
        const chapter=page.locator('#'+id);
        await chapter.evaluate(el=>el.scrollIntoView());
        await page.waitForFunction(id=>document.querySelector('.index a[aria-current]')?.hash==='#'+id,id);
        await page.screenshot({path:`${results}/${lang}-${id}-${width}.png`});
      }
    }
    await page.setViewportSize({width:360,height:800});
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits(), '360px layout overflow');
    assert.equal(await page.locator('.cover-art').evaluate(el => getComputedStyle(el).animationName),'none');
    await page.locator('#lens-anatomy').focus();
    await page.keyboard.press('ArrowDown');
    assert.ok(await page.locator('#lens-cell').isChecked());
    await page.locator('#plate-zoom').focus(); await page.keyboard.press('Space');
    assert.ok(await page.locator('.loupe .cell-art use').isVisible());
    assert.equal(await page.locator('.light-control').isVisible(),false);
    assert.equal(await page.locator('.loupe').evaluate(el => getComputedStyle(el).animationName),'none');
    assert.ok(await page.locator('.cell-caption a[href="#genes"]').isVisible());
    assert.ok(!(await page.locator('.anatomy-caption').isVisible()));
    await page.locator('.specimen').screenshot({path:`${results}/${lang}-cells.png`});
    await page.locator('label[for="lens-anatomy"]').click();
    assert.ok(await page.locator('.loupe .anatomy-art use').isVisible());
    await page.locator('label[for="plate-zoom"]').click();
    assert.ok(!await page.locator('.loupe').isVisible());
    assert.ok(await page.locator('.anatomy-caption a[href="#biology"]').isVisible());
    assert.ok(await page.evaluate(() => document.fonts.check('16px Cairo') && [...document.fonts].some(f=>f.family==='Cairo' && f.status==='loaded')));
    const chapterLinks = await page.locator('#contents a').all();
    const folioLinks = await page.locator('.folio a').all();
    assert.equal(await page.locator('#references .refs a').count(),20);
    assert.equal(await page.locator('#team .roster li').count(),7);
    assert.equal(await page.locator('main > section:last-child').getAttribute('id'),'team');
    assert.equal(await page.locator('#videos a[href^="https://www.youtube.com/watch?v="]').count(),3);
    assert.equal(await page.locator('iframe,video').count(),0);
    assert.equal(await page.locator('[data-print]').count(),previewTeam?2:0);
    for (const print of await page.locator('.print-view img').all()) {
      await print.scrollIntoViewIfNeeded(); await print.evaluate(el=>el.decode());
      assert.deepEqual(await print.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1120,840]);
      await print.locator('..').focus(); await page.keyboard.press('Enter');
      await page.locator('.print-dialog[open] img').evaluate(el=>el.decode());
      assert.deepEqual(await page.locator('.print-dialog img').evaluate(el=>[el.naturalWidth,el.naturalHeight]),[4000,3000]);
      await page.keyboard.press('Escape'); await page.locator('.print-dialog').waitFor({state:'hidden'});
    }
    for (const link of [...chapterLinks, ...folioLinks]) {
      const hash = await link.getAttribute('href');
      await link.focus(); await page.keyboard.press('Enter');
      await page.waitForURL(url => url.hash === hash);
      assert.ok(await page.locator(hash + ' h2').isVisible(), hash);
    }
    await page.locator('#genes summary').last().focus();
    await page.keyboard.press('Enter');
    assert.ok(await page.locator('#genes details').last().evaluate(el => el.open));
    const before = page.url();
    for (const section of await page.locator('[data-guide]').all()) {
      for (const [i, choice] of (await section.locator('[data-choice]').all()).entries()) for (const action of ['reset','back']) {
      await choice.focus();
      await page.keyboard.press('Enter');
       assert.ok(await section.locator('[data-answer]:visible .disclaimer').isVisible());
       assert.ok(await section.locator('[data-answer]:visible [data-entry] .source').first().isVisible(), 'Guide answer needs cited educational content');
      assert.equal(await section.locator('[data-answer]:visible').getAttribute('data-answer'), String(i));
      assert.equal(page.url(),before);
      const control = section.locator(`[data-answer]:visible [data-${action}]`);
      await control.focus(); await page.keyboard.press('Enter');
      assert.equal(await section.locator('[data-answer]:visible').count(),0);
     }
    }
    assert.deepEqual(await page.evaluate(() => [Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
    assert.deepEqual(await context.cookies(),[]);
    const quiz = page.locator('[data-quiz]');
    const cards = await quiz.locator('[data-question]').all();
    assert.equal(cards.length,10);
    for (const [i,card] of cards.entries()) {
      assert.ok(await card.isVisible() && !(await quiz.locator('[data-next]').isVisible()));
      const pick = card.locator(i%2===0?'[data-option][data-right]':'[data-option]:not([data-right])').first();
      await pick.focus(); await page.keyboard.press('Space');
      assert.equal(await quiz.locator('progress').getAttribute('value'),String(i+1));
      assert.equal(await card.locator('[data-option]:disabled').count(),4);
      assert.equal(await card.getAttribute('data-graded'),i%2===0?'yes':'no');
      assert.ok(await card.locator('.quiz-feedback .source').first().isVisible());
      assert.ok(await card.locator('.quiz-feedback').evaluate(el=>el===document.activeElement));
      if (!i) await quiz.screenshot({path:`${results}/${lang}-quiz.png`});
      await quiz.locator('[data-next]').focus(); await page.keyboard.press('Enter');
    }
    const format = new Intl.NumberFormat(lang);
    assert.equal(await quiz.locator('[data-score]').textContent(),`${format.format(5)} / ${format.format(10)}`);
    await quiz.locator('[data-retry]').click();
    assert.ok(await cards[0].isVisible() && !(await quiz.locator('[data-next]').isVisible()));
    assert.equal(await quiz.locator('[data-picked],[data-graded]').count(),0);
    assert.deepEqual(await page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
    await page.locator('#statistics details').first().locator('summary').click();
    assert.ok(await page.locator('table').isVisible());
    assert.ok(await fits(), 'expanded table overflow');
    const disclosures = await page.locator('details > summary').all();
    for (const summary of disclosures) {
      if (!await summary.evaluate(el => el.parentElement.open)) {
        await summary.focus(); await page.keyboard.press('Enter');
      }
       assert.ok(await summary.evaluate(el => el.parentElement.open));
       if (await summary.evaluate(el => ['cell','signs','method','stage','marker'].includes(el.parentElement.name))) {
         assert.ok(await summary.locator('..').locator('[data-entry] .source').first().isVisible(), 'Expanded explanation needs a visible citation');
       }
      assert.ok(await fits(), 'open disclosure overflow');
    }
    for (const group of await page.locator('details[name="method"], #statistics details, #screening details').all()) await group.evaluate(el => { el.open = true; });
    for (const row of await page.locator('[data-entry]:visible').all()) assert.ok(await row.locator('.citations .source').first().isVisible(), 'missing adjacent citation');
    console.log(`${lang}: ${chapterLinks.length} chapters, ${folioLinks.length} reading links, ${disclosures.length} disclosures, 20 bibliography entries, seven-person team finale`);
    for (const url of await page.locator('a[href^="https://"]').evaluateAll(as=>as.map(a=>a.href))) links.add(url);
    await page.addScriptTag({content:axe.source});
    const violations = await page.evaluate(async () => (await window.axe.run(document,{runOnly:{ type:'tag', values:['wcag2a','wcag2aa','wcag21aa'] }})).violations.map(v=>`${v.id}: ${v.nodes.map(n=>n.target).join(' ')}`));
    assert.deepEqual(violations,[], 'Accessibility scan');
    await page.goto(base+file,{waitUntil:'networkidle'});
    await page.evaluate(()=>document.fonts.ready);
    await checkPortrait();
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:`${results}/${lang}-mobile.png`});
    // Keep the reviewer's full-resolution private artwork out of full-page captures.
    if (!previewTeam) await page.screenshot({path:`${results}/${lang}-360.png`,fullPage:true});
    await page.setViewportSize({width:1280,height:900});
    assert.ok(await fits(), 'desktop overflow');
    await checkPortrait();
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:`${results}/${lang}-1280.png`});
    if (!previewTeam) await page.screenshot({path:`${results}/${lang}-desktop-full.png`,fullPage:true});
    if (expectPhoto) await page.locator('#team').screenshot({path:`${results}/${lang}-team.png`});
    await page.locator('#contents a[href="#team"]').focus();
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#team');
    await page.locator('[data-language]').click();
    await page.waitForURL(url => url.pathname.endsWith(lang==='en' ? 'index.html' : 'en.html'));
    assert.equal(await page.locator('html').getAttribute('dir'), dir==='ltr'?'rtl':'ltr');
    assert.equal(new URL(page.url()).hash, '#team', 'Preserve the team chapter when switching languages');
    assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['jcb-language']);
    assert.deepEqual(errors,[]); assert.deepEqual(unexpected,[]);
    await context.close();
    const plain = await browser.newContext({javaScriptEnabled:false,hasTouch:true,reducedMotion:'no-preference',viewport:{width:320,height:700}});
    const plainPage = await plain.newPage();
    await plainPage.goto(base+file);
    assert.equal(await plainPage.locator('[data-question]:visible').count(),10);
    assert.equal(await plainPage.locator('.quiz-feedback:visible').count(),10);
    await plainPage.locator('.light-control').tap();
    assert.equal(await plainPage.locator('.slide-light').evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
    await plainPage.locator('.light-control').tap();
    assert.equal(await plainPage.locator('.slide-light').evaluate(el=>getComputedStyle(el).animationPlayState),'running');
    await plainPage.locator('label[for="plate-zoom"]').tap();
    await plainPage.locator('label[for="lens-cell"]').tap();
    assert.ok(await plainPage.locator('.loupe .cell-art use').isVisible());
    assert.ok(await plainPage.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),'320px phone overflow');
    await plainPage.evaluate(()=>{document.documentElement.style.fontSize='200%';});
    assert.ok(await plainPage.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),'320px with enlarged text');
    for (const control of await plainPage.locator('.specimen label').all()) {
      const box = await control.boundingBox();
      assert.ok(box && box.x >= -1 && box.x + box.width <= 321 && box.height >= 44,'Enlarged atlas control outside phone viewport');
    }
    assert.ok(await plainPage.locator('.cell-caption a').isVisible());
    await plainPage.locator('.cell-caption a').click();
    assert.equal(new URL(plainPage.url()).hash,'#genes');
    await plain.close();
    console.log(`${lang}: direction, 360px, desktop, keyboard, guide privacy, reduced motion, language switch and accessibility checks passed`);
  }
  const failures = [];
  const reader = await browser.newPage();
  for (const url of links) {
    if (process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_SHA && process.env.REGIONAL_LINK_PROOF === process.env.GITHUB_SHA && ['www.fda.gov','100millionseha.eg'].includes(new URL(url).hostname)) {
      console.log(`External reference verified by reader-network check for ${process.env.GITHUB_SHA}: ${url}`);
      continue;
    }
    try {
      const resp = await fetch(url,{signal:AbortSignal.timeout(20000)});
      console.log(`External reference: ${resp.status} ${url}`);
      await resp.body?.cancel();
      if (resp.ok) continue;
    } catch (error) { console.warn(`${url}: ${error.cause?.message ?? error.message}`); }
    try {
      const visit = await reader.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
      console.log(`Browser navigation: ${visit?.status()} ${reader.url()} | ${await reader.title()}`);
      if (!visit?.ok()) failures.push(url);
    } catch (error) { failures.push(`${url}: ${error.message}`); }
  }
  assert.deepEqual(failures,[],'Unverified external destinations');
} finally { await browser.close(); }

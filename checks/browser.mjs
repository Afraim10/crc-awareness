import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { media } from '../site/page.mjs';

const base = 'http://127.0.0.1:4173/crc-awareness/';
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
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    assert.ok(await fits(), '360px layout overflow');
    assert.equal(await page.locator('.cover-art').evaluate(el => getComputedStyle(el).animationName),'none');
    assert.ok(await page.evaluate(() => document.fonts.check('16px Cairo') && [...document.fonts].some(f=>f.family==='Cairo' && f.status==='loaded')));
    const chapterLinks = await page.locator('#contents a').all();
    const folioLinks = await page.locator('.folio a').all();
    assert.equal(await page.locator('#references .refs a').count(),20);
    assert.equal(await page.locator('#team .roster li').count(),7);
    assert.equal(await page.locator('main > section:last-child').getAttribute('id'),'team');
    assert.equal(await page.locator('#videos, a[href="#videos"], [data-video]').count(),0);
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
    await page.screenshot({path:`${results}/${lang}-360.png`,fullPage:true});
    await page.setViewportSize({width:1280,height:900});
    assert.ok(await fits(), 'desktop overflow');
    await checkPortrait();
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:`${results}/${lang}-1280.png`});
    await page.screenshot({path:`${results}/${lang}-desktop-full.png`,fullPage:true});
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
    console.log(`${lang}: direction, 360px, desktop, keyboard, guide privacy, reduced motion, language switch and accessibility checks passed`);
  }
  const failures = [];
  const reader = await browser.newPage();
  for (const url of links) {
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
  if (failures.some(url => url.startsWith('https://www.fda.gov/'))) {
    const index = await reader.goto('https://www.fda.gov/drugs/resources-information-approved-drugs/oncology-cancerhematologic-malignancies-approval-notifications',{waitUntil:'domcontentloaded'});
    console.log(`FDA index (${index?.status()}):`,await reader.locator('main a[href]').evaluateAll(a => a.filter(el=>/colorectal|NTRK gene fusion/i.test(el.textContent)).map(el=>el.href)));
  }
  assert.deepEqual(failures,[],'Unverified external destinations');
} finally { await browser.close(); }

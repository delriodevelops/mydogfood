// Drives real sessions of the running site (npm run dev -> http://127.0.0.1:8803): phone + desktop, light + dark,
// with the OS "reduce motion" setting on. Saves screenshots to shots/. Usage: node tools/session.mjs [baseUrl]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/Del Rio/.claude/skills/immersive-web/.data/node_modules/playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const base = (process.argv[2] || 'http://127.0.0.1:8803').replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'chrome' });
const fails = [];
let passes = 0;
const ok = (cond, msg) => { console.log((cond ? 'PASS ' : 'FAIL ') + msg); if (cond) passes++; else fails.push(msg); };
const DARK = /^rgb\(1[0-9], 1[0-9], 1[0-9]\)$/;

async function session(theme, vp, w, h) {
  const mobile = vp === 'phone', tag = `${theme}-${vp}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' });
  if (theme === 'dark') await ctx.addInitScript(() => { try { localStorage.setItem('mdf-theme', 'dark'); } catch {} });
  // count what the client script redraws in the printed page (it should take it over untouched)
  await ctx.addInitScript(() => {
    window.__mut = [];
    document.addEventListener('DOMContentLoaded', () => {
      for (const id of ['ans', 'morein', 'cats', 'urgencias']) {
        const n = document.getElementById(id);
        if (n && n.firstElementChild) new MutationObserver(l => window.__mut.push(id + ':' + l.length)).observe(n, { childList: true, subtree: true, characterData: true });
      }
    });
  });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') { console.log(`[${tag}] console:`, m.text()); fails.push(`${tag} console error: ${m.text()}`); } });
  page.on('pageerror', e => { console.log(`[${tag}] pageerror:`, e.message); fails.push(`${tag} pageerror: ${e.message}`); });
  const shot = async step => { await page.waitForTimeout(1300); await page.screenshot({ path: path.join(here, '..', 'shots', `mdf-live-${tag}-${step}.png`) }); };
  const P = s => `${tag}: ${s}`;
  const tail = () => decodeURIComponent(page.url().slice(base.length));
  const load = async p => { const r = await page.goto(base + p, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready); return r; };
  const type = async t => { await page.locator('#q').click(); await page.fill('#q', ''); await page.locator('#q').pressSequentially(t, { delay: 25 }); await page.waitForTimeout(150); };
  const ans = () => page.evaluate(() => {
    const a = document.querySelector('#ans'); if (a.hidden) return null;
    const r = a.querySelector('.ans__line').getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(a.querySelector('.ans__word')); const wr = rg.getBoundingClientRect();
    return { word: a.querySelector('.ans__word').innerText.replace(/\s+/g, ' '), line: a.querySelector('.ans__line').innerText, bottom: r.bottom, wordRight: wr.right, cls: a.className, paths: a.querySelectorAll('.mark path').length };
  });
  const noOverflow = async s => ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), P(`${s}: no horizontal overflow`));
  const bg = () => page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);

  await load('/');
  const home = await page.evaluate(() => {
    const r = document.querySelector('#q').getBoundingClientRect();
    const vis = [...document.querySelectorAll('main *')].filter(e => e.children.length === 0 && e.offsetParent && e.innerText && e.innerText.trim()).map(e => e.innerText.trim());
    const taps = [...document.querySelectorAll('.top a, .top button, .sugg a, .hl a, #q')].map(e => e.getBoundingClientRect().height).filter(x => x > 0);
    const hl = document.querySelector('#hl').getBoundingClientRect(), foot = document.querySelector('.foot').getBoundingClientRect();
    return { qTop: r.top, qBottom: r.bottom, focused: document.activeElement.id === 'q', vis, minTap: Math.min(...taps), scrolls: document.documentElement.scrollHeight > innerHeight, hlBottom: hl.bottom, footBottom: foot.bottom };
  });
  console.log(tag, 'home:', JSON.stringify(home));
  ok(home.qBottom <= h && home.qTop > 0 && !home.scrolls, P('question and field visible without scroll'));
  ok(home.hlBottom <= h && home.footBottom <= h, P(`the two links and the vet line are on the first screen (${Math.round(home.hlBottom)}/${Math.round(home.footBottom)} of ${h})`));
  ok(home.vis.length <= 15, P(`home shows ${home.vis.length} text items in main`));
  ok(home.minTap >= 44, P(`min tap target ${home.minTap}px`));
  if (!mobile) ok(home.focused, P('field focused on load'));
  ok(/no sustituye a tu veterinario/i.test(await page.locator('body').innerText()), P('vet line present'));
  ok((theme === 'dark') === DARK.test(await bg()), P(`theme is ${theme} (${await bg()})`));
  await noOverflow('home');
  await shot('home');

  const cr = await page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement), hex = n => cs.getPropertyValue(n).trim();
    const lum = x => { const c = [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const b = lum(hex('--bg')), out = {};
    for (const n of ['--ink', '--muted', '--si', '--ojo', '--no']) { const l = lum(hex(n)); out[n] = +((Math.max(l, b) + .05) / (Math.min(l, b) + .05)).toFixed(2); }
    return out;
  });
  console.log(tag, 'contrast:', JSON.stringify(cr));
  ok(Object.values(cr).every(v => v >= 4.5), P('all text colours >= 4.5:1'));

  await type('uva');
  let a = await ans();
  ok(a && a.word === 'No' && /Uvas/.test(a.line), P(`"uva" -> ${a && a.word} / ${a && a.line}`));
  ok(a.cls.includes('v-no') && a.paths === 9, P('NO mark is the octagon contour'));
  ok(tail() === '/?q=uva', P(`query in URL (${tail()})`));
  ok(await page.evaluate(() => document.querySelector('#gc').textContent) === 's', P('sentence completes itself (uva+s)'));
  // the mark draws itself even with reduce-motion on
  const anim = await page.evaluate(async () => {
    const p = document.querySelector('#ans .mark path:last-child'); const n = getComputedStyle(p).animationName;
    await new Promise(r => setTimeout(r, 1200));
    return { n, off: getComputedStyle(p).strokeDashoffset, run: p.getAnimations().length, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches };
  });
  ok(/draw/.test(anim.n) && parseFloat(anim.off) === 0 && anim.run > 0 && anim.reduce, P(`mark animates under prefers-reduced-motion (${JSON.stringify(anim)})`));
  if (!mobile) {
    const g = await page.evaluate(() => { const b = document.querySelector('.blank').getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(document.querySelector('.ghost')); return { blank: b.width, text: r.getBoundingClientRect().width }; });
    ok(g.blank - g.text < 16, P(`underline hugs "uvas": line ${g.blank.toFixed(0)}px, word ${g.text.toFixed(0)}px`));
  }
  if (mobile) ok(a.bottom <= h * .58, P(`answer ends at ${Math.round(a.bottom)}px (<= ${Math.round(h * .58)})`));
  ok(await page.locator('#others a').count() <= 4, P('at most 4 other matches'));
  await noOverflow('answer');
  await shot('answer-no');

  await type('queso');
  a = await ans(); ok(a && a.word === 'Con cuidado' && /Queso/.test(a.line), P(`"queso" -> ${a && a.word}`));
  ok(w - a.wordRight >= (mobile ? 40 : 100), P(`"Con cuidado" ends ${Math.round(w - a.wordRight)}px from the right edge`));
  await noOverflow('answer ojo');
  await shot('answer-ojo');

  await type('manzana');
  a = await ans(); ok(a && a.word === 'Sí' && /Manzana/.test(a.line) && a.paths === 3, P(`"manzana" -> ${a && a.word} (${a && a.paths} lines: rings + tick)`));
  await shot('answer-si');

  await type('platano');
  a = await ans(); ok(a && /Plátano/.test(a.line), P(`"platano" (no accent) -> ${a && a.line}`));
  await type('banana');
  a = await ans(); ok(a && /Plátano/.test(a.line), P(`"banana" (synonym) -> ${a && a.line}`));
  await type('muesli');
  a = await ans(); ok(a && a.word === 'No' && /esconde/.test(a.line), P(`"muesli" (hides in) -> ${a && a.line}`));

  await type('chocolte');
  const miss = await page.locator('#miss').innerText();
  ok(/chocolate/i.test(miss) && !(await ans()), P(`typo -> ${miss}`));
  await shot('typo');
  await page.keyboard.press('Enter');
  a = await ans(); ok(a && /Chocolate/.test(a.line), P('Enter on a typo takes the suggestion'));

  if (!mobile) { // keyboard path
    await type('pa');
    await page.keyboard.press('ArrowDown');
    const f1 = await page.evaluate(() => document.activeElement.closest('#others') ? document.activeElement.innerText : '');
    ok(!!f1, P(`ArrowDown focuses another match (${f1.replace(/\n/g, ' ')})`));
    await page.keyboard.press('ArrowUp');
    ok(await page.evaluate(() => document.activeElement.id === 'q'), P('ArrowUp returns to the field'));
    await type('uv'); await page.keyboard.press('ArrowRight');
    ok(await page.inputValue('#q') === 'uvas', P('ArrowRight accepts the completion'));
    await page.keyboard.press('Escape');
    ok(tail() === '/' && await page.inputValue('#q') === '', P('Esc clears the question'));
  }

  await type('uva');
  if (mobile) await page.locator('#ans .ans__word').tap(); else await page.keyboard.press('Enter');
  await page.waitForTimeout(700);
  ok(tail() === '/alimento/uvas', P(`detail has its own URL (${tail()})`));
  const det = await page.evaluate(() => ({ open: document.querySelector('#more').classList.contains('open'), secs: [...document.querySelectorAll('#morein .sec h2')].map(e => e.innerText), urg: !!document.querySelector('.ans__urg a'), val: document.querySelector('#q').value, h: document.querySelector('#morein').getBoundingClientRect().height, title: document.title }));
  ok(det.open && det.h > 200 && det.secs.includes('Por qué') && det.urg && det.val === 'uvas', P('detail unfolds with reading column and the urgent line'));
  ok(det.title === '¿Pueden los perros comer uvas? No · MyDogFood', P(`detail title: ${det.title}`));
  await noOverflow('detail');
  await shot('detail');
  await page.goBack(); await page.waitForTimeout(350);
  ok(tail() === '/?q=uva' && !(await page.evaluate(() => document.querySelector('#more').classList.contains('open'))) && (await ans()).word === 'No', P(`Back returns to the answer (${tail()})`));
  if (!mobile) {
    await page.locator('#q').focus();
    await page.keyboard.press('Enter'); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(350);
    ok(tail() === '/?q=uva', P(`Enter opens, Esc closes (${tail()})`));
  }
  await type('manzana');
  await page.locator('.ans__go a').click(); await page.waitForTimeout(700);
  ok(tail() === '/alimento/manzana', P('link opens the SÍ detail'));
  await shot('detail-si');
  await page.locator('#morein .links a').first().click(); await page.waitForTimeout(500);
  ok(/^\/alimento\//.test(tail()) && tail() !== '/alimento/manzana', P(`related link -> ${tail()}`));

  // cold loads: the page arrives printed and the script takes it over without redrawing
  let r = await load('/alimento/uvas');
  a = await ans();
  const cold = await page.evaluate(() => ({ mut: window.__mut, open: document.querySelector('#more').classList.contains('open'), canon: document.querySelector('link[rel=canonical]').href, val: document.querySelector('#q').value }));
  ok(r.status() === 200 && a && a.word === 'No' && cold.open && cold.val === 'uvas' && cold.mut.length === 0, P(`cold /alimento/uvas: printed, taken over with ${cold.mut.length} redraws`));
  ok(cold.canon === base + '/alimento/uvas', P('canonical on the food page'));
  await shot('cold-detail');
  await page.locator('[data-close]').click(); await page.waitForTimeout(350);
  ok(tail() === '/?q=uvas' && (await ans()).word === 'No', P(`Cerrar on a cold detail -> ${tail()}`));
  r = await load('/alimento/queso');
  ok((await ans()).word === 'Con cuidado', P('cold /alimento/queso'));
  await shot('cold-detail-ojo');

  r = await load('/indice');
  const idx = await page.evaluate(() => ({ mut: window.__mut, n: document.querySelectorAll('#cats li:not([hidden])').length, cats: document.querySelectorAll('.cat:not([hidden])').length, minTap: Math.min(...[...document.querySelectorAll('#cats a, #filter a')].map(e => e.getBoundingClientRect().height)), cur: document.querySelector('.top [aria-current]')?.innerText }));
  ok(r.status() === 200 && idx.n === 155 && idx.cats === 10 && idx.cur === 'Índice' && idx.mut.length === 0, P(`cold /indice: ${idx.n} foods in ${idx.cats} categories, ${idx.mut.length} redraws`));
  if (mobile) ok(idx.minTap >= 44, P(`índice min tap ${idx.minTap}px`));
  await noOverflow('indice');
  await shot('indice');
  await page.locator('#filter [data-v="no"]').click(); await page.waitForTimeout(250);
  let no = await page.evaluate(() => ({ n: document.querySelectorAll('#cats li:not([hidden])').length, all: [...document.querySelectorAll('#cats li:not([hidden])')].every(li => li.dataset.v === 'no') }));
  ok(no.n === 27 && no.all && tail() === '/indice?v=no', P(`Índice filtered by NO: ${no.n} foods (${tail()})`));
  await page.locator('#cats li:not([hidden]) a').first().click(); await page.waitForTimeout(600);
  ok(/^\/alimento\//.test(tail()), P(`índice entry opens its detail (${tail()})`));
  await page.goBack(); await page.waitForTimeout(300);
  ok(tail() === '/indice?v=no', P('Back returns to the filtered Índice'));
  r = await load('/indice?v=no');
  no = await page.evaluate(() => ({ mut: window.__mut, n: document.querySelectorAll('#cats li:not([hidden])').length, title: document.title, cur: document.querySelector('#filter [aria-current]')?.dataset.v }));
  ok(no.n === 27 && no.cur === 'no' && no.mut.length === 0 && /^27 alimentos/.test(no.title), P(`cold /indice?v=no: ${no.n} foods, "${no.title}"`));
  await shot('indice-no');
  await page.locator('#filter [data-v="no"]').click(); await page.waitForTimeout(200);
  ok(tail() === '/indice' && await page.evaluate(() => document.querySelectorAll('#cats li:not([hidden])').length) === 155, P('filter toggles off'));

  r = await load('/urgencias');
  const urg = await page.evaluate(() => ({ mut: window.__mut, steps: document.querySelectorAll('.steps li').length, tel: /\b\d{3}[ .]?\d{2,3}[ .]?\d{2,3}\b/.test(document.querySelector('#urgencias').innerText), links: document.querySelectorAll('#urgencias .links a').length }));
  ok(r.status() === 200 && urg.steps === 4 && !urg.tel && urg.links === 12 && urg.mut.length === 0, P('cold /urgencias: 4 steps, 12 foods, no phone numbers'));
  await noOverflow('urgencias');
  await shot('urgencias');
  await page.locator('#home').click(); await page.waitForTimeout(250);
  ok(tail() === '/' && await page.evaluate(() => !document.querySelector('#ask').hidden && document.querySelector('#ask').dataset.mode === 'home'), P('wordmark returns home'));
  await page.locator('[data-nav-p="indice"]').click(); await page.waitForTimeout(300);
  ok(tail() === '/indice' && await page.evaluate(() => document.querySelectorAll('#cats li').length) === 155, P('client navigation to Índice from home'));
  await page.locator('[data-nav-p="urgencias"]').click(); await page.waitForTimeout(300);
  ok(tail() === '/urgencias' && await page.evaluate(() => document.querySelectorAll('.steps li').length) === 4, P('client navigation to Urgencias'));

  page.removeAllListeners('console'); // the browser itself logs the 404 status as a console error
  r = await page.goto(base + '/no-existe', { waitUntil: 'networkidle' });
  const nf = await page.evaluate(() => ({ msg: document.querySelector('#nf').innerText, shown: !document.querySelector('#nf').hidden, q: !!document.querySelector('#q').offsetParent, title: document.title }));
  ok(r.status() === 404 && nf.shown && nf.q && /No encontrado/.test(nf.title), P(`404: status ${r.status()}, "${nf.msg}", search offered`));
  await shot('404');
  await type('uva');
  ok(tail() === '/?q=uva' && (await ans()).word === 'No' && await page.evaluate(() => document.querySelector('#nf').hidden), P('the 404 answers a question'));

  if (theme === 'light') { // the toggle
    await load('/');
    await page.locator('#theme').click();
    ok(DARK.test(await bg()), P('toggle switches to dark'));
    await load('/alimento/uvas');
    ok(DARK.test(await bg()), P('dark is remembered on the next page'));
    await page.locator('#theme').click();
    ok(!DARK.test(await bg()) && await page.evaluate(() => localStorage.getItem('mdf-theme')) === 'light', P('toggle switches back to light'));
  }
  await ctx.close();
}

for (const theme of ['light', 'dark']) { await session(theme, 'phone', 390, 844); await session(theme, 'desktop', 1440, 900); }
await browser.close();
console.log(`\n${passes} passed, ${fails.length} failed` + (fails.length ? ':\n- ' + fails.join('\n- ') : ''));
process.exit(fails.length ? 1 : 0);

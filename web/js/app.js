/* MyDogFood · the browser side. One question, one answer. State lives in the URL: / (?q=) · /alimento/<slug> · /indice (?v=) · /urgencias.
   The Worker prints each page with js/render.js; this script takes the printed page over and from then on navigates with the History API. */
import { esc, norm, V, prepare, parseRoute, urlFor, ansHTML, detailHTML, indexHTML, urgHTML, mainHTML, meta, tiny } from './render.js';

const $ = (s, r = document) => r.querySelector(s);
const root = document.documentElement;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const href = over => esc(urlFor({ q: '', a: '', p: '', v: '', ...over }));

/* ---------- theme: light by default, remembered ---------- */
const themeBtn = $('#theme');
function paintTheme() {
  const dark = root.dataset.theme === 'dark', label = dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
  themeBtn.setAttribute('aria-label', label); themeBtn.title = label; themeBtn.setAttribute('aria-pressed', String(dark));
}
themeBtn.addEventListener('click', () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  if (next === 'dark') root.dataset.theme = 'dark'; else delete root.dataset.theme;
  try { localStorage.setItem('mdf-theme', next); } catch { /* private mode: the choice lasts for this page */ }
  paintTheme();
});
paintTheme();

let ctx, FOODS = [], BY = new Map(), el;
const state = { q: '', a: '', p: '', v: '' };
let nf = false, best = null, near = [], ansKey = '', moreKey = '';
const route = loc => parseRoute(loc.pathname, new URLSearchParams(loc.search), s => BY.has(s));

/* ---------- search ---------- */
function index(f) {
  f._n = norm(f.name);
  f._s = norm(f.inSentence || f.name);
  f._al = (f.aliases || []).map(a => [a, norm(a)]);
  f._hid = (f.hiddenIn || []).map(a => [a, norm(a)]);
  f._all = [f._n, f._s, ...f._al.map(a => a[1]), ...f._hid.map(a => a[1])].join(' | ');
}
const wordStart = (hay, q) => hay.startsWith(q) || hay.includes(' ' + q);
function rank(f, q) {
  if (f._n === q || f._s === q) return { r: -1 };
  if (f._n.startsWith(q) || f._s.startsWith(q)) return { r: 0 };
  if (wordStart(f._n, q)) return { r: 1 };
  if (f._n.includes(q)) return { r: 2 };
  for (const [raw, n] of f._al) if (wordStart(n, q)) return { r: n === q ? .5 : 3, hint: raw };
  for (const [raw, n] of f._al) if (n.includes(q)) return { r: 4, hint: raw };
  for (const [raw, n] of f._hid) if (q.length > 2 && n.includes(q)) return { r: 5, hint: 'en ' + raw, hid: raw };
  const t = q.split(/\s+/);
  if (t.length > 1 && t.every(w => f._all.includes(w))) return { r: 7 };
  return null;
}
function search(q) {
  const qn = norm(q), out = [];
  if (qn.length < 2) return out;
  for (const f of FOODS) { const m = rank(f, qn); if (m) out.push({ f, ...m }); }
  return out.sort((a, b) => a.r - b.r || (b.f.popular - a.f.popular) || a.f._n.localeCompare(b.f._n));
}
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
function suggest(q) {
  const qn = norm(q); if (qn.length < 2) return [];
  const scored = [];
  for (const f of FOODS) {
    let d = 9;
    const own = [f._n, f._s, ...f._n.split(/\s+/)], cands = [...own, ...f._al.flatMap(a => [a[1], ...a[1].split(/\s+/)])];
    cands.forEach((c, i) => { if (c.length < 3) return; const pen = i < own.length ? 0 : .3; d = Math.min(d, lev(qn, c) + pen, c.length > qn.length ? lev(qn, c.slice(0, qn.length)) + .5 + pen : 9); });
    if (d <= (qn.length < 5 ? 1.5 : 2.5)) scored.push({ f, d });
  }
  scored.sort((a, b) => a.d - b.d || (b.f.popular - a.f.popular) || a.f._n.localeCompare(b.f._n));
  const cut = scored.length ? scored[0].d + .25 : 0;
  return scored.filter(s => s.d <= cut).slice(0, 3).map(s => s.f);
}
/* what is left of the food's name after what has been typed, so the sentence completes itself */
function completion(f, typed) {
  const qn = norm(typed); if (!qn || typed !== typed.trimStart()) return '';
  for (const c of [f.inSentence, f.name.toLowerCase(), ...(f.aliases || [])]) {
    if (!c) continue; const n = c.normalize('NFC');
    if (norm(n).length === n.length && norm(n).startsWith(norm(typed)) && n.length >= typed.length && norm(n.slice(0, typed.length)) === norm(typed)) return n.slice(typed.length);
  }
  return '';
}

/* ---------- ask: home, answer, detail ---------- */
function renderAsk() {
  const f = state.a ? BY.get(state.a) : null, q = state.q;
  let m = null, others = [];
  near = [];
  if (f) best = f;
  else {
    const res = search(q);
    best = res.length ? res[0].f : null; m = res[0]; others = res.slice(1, 5);
    if (!best && norm(q).length > 1) near = suggest(q);
  }
  const mode = f ? 'detail' : best ? 'answer' : norm(q).length > 1 ? 'miss' : 'home';
  el.ask.dataset.mode = mode;
  el.nf.hidden = !nf;
  el.h1.textContent = f ? `¿Pueden los perros comer ${f.inSentence}?` : '¿Puede comer esto mi perro?';

  const want = f ? f.inSentence : q;
  if (el.q.value !== want) el.q.value = want;
  el.gt.textContent = '​' + el.q.value;
  el.gc.textContent = mode === 'answer' ? completion(best, el.q.value) : '';

  el.sugg.hidden = mode !== 'home';
  el.ans.hidden = !best;
  if (best) {
    const key = best.slug + (f ? '+' : '') + (m && m.hid || '');
    if (key !== ansKey) {
      const html = ansHTML(best, { open: !!f, hid: m && m.hid, q });
      const same = ansKey.split('+')[0] === best.slug && el.ans.firstElementChild;
      if (same) { // keep the drawn mark, swap only the words
        const tmp = document.createElement('div'); tmp.innerHTML = html;
        tmp.firstElementChild.remove(); const keep = el.ans.firstElementChild;
        el.ans.replaceChildren(keep, ...tmp.children);
      } else el.ans.innerHTML = html;
      el.ans.className = 'ans v-' + best.verdict; ansKey = key;
    }
  } else { el.ans.innerHTML = ''; ansKey = ''; }

  el.miss.hidden = mode !== 'miss';
  if (mode === 'miss') {
    const qq = `«${esc(q.trim())}»`;
    el.miss.innerHTML = near.length
      ? `${qq} no está en la guía. ¿Quizá ${near.map(n => `<a href="${href({ q: n.inSentence })}" data-nav>${esc(n.inSentence)}</a>`).join(near.length > 2 ? ', ' : ' o ').replace(/, ([^,]*)$/, ' o $1')}?`
      : `${qq} no está en la guía. Prueba con el ingrediente principal y, ante la duda, no se lo des.`;
  }

  el.others.hidden = mode !== 'answer' || !others.length;
  el.others.innerHTML = mode === 'answer' ? others.map(o => `<li><a href="${href({ a: o.f.slug })}" data-nav>${tiny(o.f.verdict)}<b>${esc(o.f.name)}</b><span>${V[o.f.verdict]}${o.hint ? ' · ' + esc(o.hint) : ''}</span></a></li>`).join('') : '';

  if (f) {
    if (moreKey !== f.slug) { el.morein.innerHTML = detailHTML(f, ctx); moreKey = f.slug; }
    el.more.inert = false;
    requestAnimationFrame(() => el.more.classList.add('open'));
  } else { el.more.classList.remove('open'); el.more.inert = true; }
}

/* ---------- índice ---------- */
function renderIndex() {
  if (!el.idx.firstElementChild) { el.idx.innerHTML = indexHTML(ctx, state.v); return; }
  const filter = $('#filter', el.idx);
  filter.classList.toggle('has', !!state.v);
  filter.querySelectorAll('a').forEach(a => {
    const on = a.dataset.v === state.v;
    if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    a.href = urlFor({ p: 'indice', v: on ? '' : a.dataset.v });
  });
  el.idx.querySelectorAll('.cat').forEach(c => {
    let n = 0;
    c.querySelectorAll('li').forEach(li => { const on = !state.v || li.dataset.v === state.v; li.hidden = !on; if (on) n++; });
    c.hidden = !n;
  });
}

/* ---------- render + navigation ---------- */
let view = '';
function render() {
  const next = state.p || 'ask';
  for (const [id, node] of [['ask', el.ask], ['indice', el.idx], ['urgencias', el.urg]]) node.hidden = id !== next;
  document.querySelectorAll('[data-nav-p]').forEach(a => a.dataset.navP === state.p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (next === 'ask') renderAsk();
  else if (next === 'indice') renderIndex();
  else if (!el.urg.firstElementChild) el.urg.innerHTML = urgHTML(ctx);
  document.title = meta(state, ctx, { nf }).title;
  if (next !== view) { if (view) scrollTo(0, 0); view = next; }
}
function go(next, { push = true, sheet = false } = {}) {
  Object.assign(state, next); nf = false;
  const url = urlFor(state);
  if (push) history.pushState(sheet ? { sheet: true } : null, '', url); else history.replaceState(history.state, '', url);
  render();
}
function openDetail(slug) {
  const fromPage = state.p, was = state.a;
  go({ a: slug, p: '', v: '', q: fromPage ? '' : state.q }, { push: !was, sheet: !was });
  if (was) scrollTo({ top: 0, behavior: 'smooth' });
}
function closeDetail() {
  if (!state.a) return;
  if (history.state && history.state.sheet) { history.back(); return; }
  const f = BY.get(state.a);
  go({ a: '', q: state.q || f.inSentence }, { push: false });
}
function setQ(q, focus) {
  go({ q, a: '', p: '', v: '' }, { push: !!state.p });
  if (history.state && history.state.sheet) history.replaceState(null, '', urlFor(state));
  if (focus) { el.q.focus({ preventScroll: true }); el.q.setSelectionRange(q.length, q.length); }
}

function bind() {
  el.q.addEventListener('input', () => {
    state.q = el.q.value; state.a = ''; nf = false;
    history.replaceState(null, '', urlFor(state));
    renderAsk(); document.title = meta(state, ctx).title;
  });
  el.form.addEventListener('submit', e => {
    e.preventDefault();
    if (state.a) return;
    if (best) openDetail(best.slug); else if (near.length) setQ(near[0].inSentence, true);
  });
  el.ans.addEventListener('click', e => { if (!state.a && best && !e.target.closest('a')) openDetail(best.slug); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target === '_blank') return;
    if (a.hasAttribute('data-print')) { e.preventDefault(); print(); return; }
    if (a.origin !== location.origin) return;
    const n = route(a);
    if (!n) return; // not one of ours: let the browser load it
    e.preventDefault();
    if (a.hasAttribute('data-close')) { closeDetail(); return; }
    if (a.hasAttribute('data-again')) { setQ('', false); scrollTo({ top: 0 }); el.q.focus({ preventScroll: true }); return; }
    if (n.a) openDetail(n.a);
    else if (n.p) { if (n.p !== state.p) go(n); else if (n.v !== state.v) go({ v: n.v }, { push: false }); }
    else setQ(n.q, fine.matches);
  });
  addEventListener('popstate', () => { const n = route(location); nf = !n; Object.assign(state, n || { q: '', a: '', p: '', v: '' }); render(); });

  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target, typing = t === el.q;
    if (e.key === 'Escape') {
      if (state.a) { e.preventDefault(); closeDetail(); if (fine.matches) el.q.focus({ preventScroll: true }); }
      else if (!state.p && state.q) { e.preventDefault(); setQ('', true); }
      return;
    }
    if (state.p) return;
    if (e.key === '/' && !typing) { e.preventDefault(); el.q.focus(); el.q.select(); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const rows = [...el.ask.querySelectorAll('[data-nav]')].filter(r => r.offsetParent); if (!rows.length) return;
      const i = rows.indexOf(document.activeElement), down = e.key === 'ArrowDown';
      if (typing) { if (down) { e.preventDefault(); rows[0].focus(); } return; }
      if (i < 0) return;
      e.preventDefault();
      if (!down && i === 0) el.q.focus(); else rows[Math.max(0, Math.min(rows.length - 1, i + (down ? 1 : -1)))].focus();
      return;
    }
    if (e.key === 'ArrowRight' && typing && el.gc.textContent && el.q.selectionStart === el.q.value.length) { e.preventDefault(); setQ(el.q.value + el.gc.textContent, true); return; }
    // typing anywhere on the question goes to the blank
    if (!typing && e.key.length === 1 && e.key !== ' ' && !t.closest('input, textarea, button')) { if (state.a) scrollTo({ top: 0 }); el.q.focus({ preventScroll: true }); if (state.a) el.q.select(); }
  });
}

/* ---------- boot ---------- */
fetch('/data/foods.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
  ctx = prepare(d); FOODS = ctx.foods; BY = ctx.by;
  FOODS.forEach(index);
  const n = route(location);
  nf = !n; Object.assign(state, n || {});
  const main = $('main');
  if (!main.firstElementChild) main.innerHTML = mainHTML(state, ctx, { nf }); // opened without the Worker
  el = { ask: $('#ask'), nf: $('#nf'), h1: $('#h1'), q: $('#q'), gt: $('#gt'), gc: $('#gc'), form: $('#form'), sugg: $('#sugg'), ans: $('#ans'), miss: $('#miss'), others: $('#others'), more: $('#more'), morein: $('#morein'), idx: $('#indice'), urg: $('#urgencias') };
  // take over what the Worker printed: same answer, same detail, nothing redrawn
  const printed = el.ask.dataset.ssr;
  if (printed && printed === state.a) {
    if (el.q.value === BY.get(printed).inSentence) { ansKey = printed + '+'; moreKey = printed; }
    else { state.q = el.q.value; state.a = ''; history.replaceState(null, '', urlFor(state)); } // typed before the guide arrived
  } else if (!state.a && !state.p && el.q.value && el.q.value !== state.q) { state.q = el.q.value; history.replaceState(null, '', urlFor(state)); }
  bind(); render();
  if (fine.matches && !state.a && !state.p) el.q.focus({ preventScroll: true });
}).catch(err => {
  const miss = $('#miss'); if (miss) { miss.hidden = false; miss.textContent = 'No se ha podido cargar la guía. Recarga la página.'; }
  console.error(err);
});

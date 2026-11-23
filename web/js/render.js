/* MyDogFood · the one renderer. Pure functions, no DOM: worker/index.js prints pages with it and js/app.js takes them over with it. */
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const norm = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
export const dot = s => /[.!?…]$/.test(s) ? s : s + '.';

export const SITE = 'MyDogFood';
export const V = { si: 'Sí', ojo: 'Con cuidado', no: 'No' };
export const VO = ['si', 'ojo', 'no'];
export const HOME = ['manzana', 'chocolate', 'queso', 'uvas', 'huevo', 'aguacate'];

/* ---------- data ---------- */
export function prepare(data) {
  const foods = data.foods.slice().sort((a, b) => norm(a.name).localeCompare(norm(b.name)));
  return {
    data, foods,
    by: new Map(foods.map(f => [f.slug, f])),
    cats: data.categories.slice().sort((a, b) => a.order - b.order),
    count: v => foods.filter(f => f.verdict === v).length,
  };
}

/* ---------- URLs: / (?q=) · /alimento/<slug> · /indice (?v=) · /urgencias ---------- */
export function parseRoute(pathname, params, has) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return { p: '', a: '', q: params.get('q') || '', v: '' };
  if (path === '/indice') return { p: 'indice', a: '', q: '', v: VO.includes(params.get('v')) ? params.get('v') : '' };
  if (path === '/urgencias') return { p: 'urgencias', a: '', q: '', v: '' };
  const m = /^\/alimento\/([^/]+)$/.exec(path);
  if (m && has(m[1])) return { p: '', a: m[1], q: '', v: '' };
  return null;
}
export function urlFor(s) {
  if (s.p === 'indice') return '/indice' + (s.v ? '?v=' + s.v : '');
  if (s.p === 'urgencias') return '/urgencias';
  if (s.a) return '/alimento/' + s.a;
  const q = (s.q || '').trim();
  return '/' + (q ? '?' + new URLSearchParams({ q }) : '');
}
const href = over => esc(urlFor({ q: '', a: '', p: '', v: '', ...over }));

/* ---------- the verdict mark: contour lines; the more care, the more lines ---------- */
const LINES = { si: [1, .7], ojo: [1, .84, .68, .52, .36, .2], no: [1, .89, .78, .67, .56, .45, .34, .23, .12] };
const BOX = { si: '-100 -100 200 200', ojo: '-100 -128.75 200 200', no: '-100 -100 200 200' };
const ngon = (R, n, a0) => 'M' + Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return (R * Math.cos(a)).toFixed(2) + ' ' + (R * Math.sin(a)).toFixed(2); }).join('L') + 'Z';
const outline = (v, s) => {
  if (v === 'si') { const r = (95 * s).toFixed(2); return `M0 -${r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 -${r}Z`; }
  return v === 'ojo' ? ngon(115 * s, 3, -90) : ngon(102 * s, 8, -112.5);
};
/* Sí is a yes, not a target: the outer ring carries the weight and the centre is a tick drawn in the same line. */
const TICK = 'M-30 3L-9.5 23.5L32 -22';
export function mark(v) {
  const L = LINES[v], n = L.length + (v === 'si' ? 1 : 0), last = n - 1;
  const line = (d, k, cls) => `<path${cls ? ` class="${cls}"` : ''} pathLength="1" d="${d}" style="--d:${Math.round(k * 150 / last)}ms;--w:${(.75 + k * .34).toFixed(2)}s;--b:${(1 - .05 * k / last * (k ? 1 : 0)).toFixed(4)}"/>`;
  return `<svg class="mark" viewBox="${BOX[v]}" aria-hidden="true">${L.map((s, k) => line(outline(v, s), k, v === 'si' && !k ? 'hv' : '')).join('')}${v === 'si' ? line(TICK, last, 'tk') : ''}</svg>`;
}
export const TINY = {
  si: '<svg class="t" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -9A9 9 0 1 1 0 9A9 9 0 1 1 0 -9Z"/></svg>',
  ojo: `<svg class="t" viewBox="-12 -14.800 24 24" aria-hidden="true"><path d="${ngon(11.2, 3, -90)}"/></svg>`,
  no: `<svg class="t" viewBox="-12 -12 24 24" aria-hidden="true"><path class="f" d="${ngon(10.4, 8, -112.5)}"/></svg>`,
};
export const tiny = v => `<span class="v-${v}" style="display:contents">${TINY[v]}</span>`;

/* ---------- ask: the answer and its detail ---------- */
export function ansHTML(f, { open = false, hid = '', q = '' } = {}) {
  const hidden = hid ? ` <span>Se esconde en ${esc(hid)}.</span>` : '';
  return `${mark(f.verdict)}
      <p class="ans__word">${V[f.verdict]}</p>
      <p class="ans__line"><b>${esc(dot(f.name))}</b> ${esc(dot(cap(f.nuance)))}${hidden}</p>
      ${open && f.verdict === 'no' ? `<p class="ans__urg"><a href="${href({ p: 'urgencias' })}">¿Ya se lo ha comido? Qué hacer ahora →</a></p>` : ''}
      <p class="ans__go">${open ? `<a href="${href({ q: q || f.inSentence })}" data-close>Cerrar ↑</a>` : `<a href="${href({ a: f.slug })}">Por qué y cómo ↓</a>`}</p>`;
}
const sec = (title, body) => body ? `<section class="sec"><h2>${title}</h2><div>${body}</div></section>` : '';
const para = s => s ? `<p>${esc(s)}</p>` : '';
const list = arr => arr && arr.length ? `<p>${esc(dot(cap(arr.join(', '))))}</p>` : '';
const foodLinks = arr => `<p class="links">${arr.map(r => `<a href="${href({ a: r.slug })}">${tiny(r.verdict)}<span>${esc(r.name)}<span class="sr">: ${V[r.verdict]}</span></span></a>`).join('')}</p>`;
export function detailHTML(f, ctx) {
  const p = f.portion;
  const portion = p ? `<dl>${[['Pequeño', p.small], ['Mediano', p.medium], ['Grande', p.large]].filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${p.frequency ? `<p>${esc(dot(cap(p.frequency)))}</p>` : ''}` : '';
  const rel = (f.related || []).map(s => ctx.by.get(s)).filter(Boolean);
  const src = (f.sources || []).map(id => ctx.data.sources.find(s => s.id === id)).filter(Boolean);
  const eaten = f.ifEaten ? `<p>${esc(f.ifEaten)}</p>${f.verdict !== 'no' ? `<p><a href="${href({ p: 'urgencias' })}">Qué hacer ahora →</a></p>` : ''}` : '';
  return [
    f.verdict === 'no' ? sec('Si ya se lo ha comido', eaten || para('Llama a tu veterinario y cuéntale qué ha comido, cuánto y hace cuánto. No esperes a ver síntomas.')) : '',
    sec('Por qué', para(f.why)),
    sec('Cómo servirlo', para(f.serve)),
    sec('Cuánto', portion),
    sec('Qué quitar', list(f.remove)),
    sec('Qué vigilar', list(f.watch)),
    f.verdict !== 'no' ? sec('Si se ha comido mucho', eaten) : '',
    sec('Dónde se esconde', list(f.hiddenIn)),
    sec('Hay debate', para(f.debate)),
    rel.length ? sec('Relacionados', foodLinks(rel)) : '',
    `<div class="end">${src.length ? `<p>Fuentes: ${src.map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>`).join(', ')}.</p>` : ''}<a href="${href({})}" data-again class="noprint">Otra pregunta ↑</a></div>`,
  ].join('');
}
export const suggHTML = () => `<li class="sugg__l" aria-hidden="true">Por ejemplo</li>` + HOME.map(w => `<li><a href="${href({ q: w })}" data-nav>${w}</a></li>`).join('');

/* ---------- índice ---------- */
export function indexHTML(ctx, v = '') {
  const filter = VO.map(k => `<a class="v-${k}" href="${href({ p: 'indice', v: k === v ? '' : k })}" data-v="${k}"${k === v ? ' aria-current="true"' : ''}>${TINY[k]}<span>${V[k]}</span></a>`).join('');
  const cats = ctx.cats.map(c => {
    const all = ctx.foods.filter(f => f.category === c.id), on = all.filter(f => !v || f.verdict === v).length;
    return `<section class="cat"${on ? '' : ' hidden'}><h2>${esc(c.name)}</h2><ul>${all.map(f =>
      `<li data-v="${f.verdict}"${!v || f.verdict === v ? '' : ' hidden'}><a href="${href({ a: f.slug })}">${tiny(f.verdict)}<span>${esc(f.name)}<span class="sr">: ${V[f.verdict]}</span></span></a></li>`).join('')}</ul></section>`;
  }).join('');
  return `<h1 class="xl">Índice</h1>
    <div class="filter${v ? ' has' : ''}" id="filter" role="group" aria-label="Filtrar por veredicto">${filter}</div>
    <div id="cats">${cats}</div>`;
}

/* ---------- urgencias ---------- */
export function urgHTML(ctx) {
  const top = ctx.foods.filter(f => f.urgency === 3);
  return `<h1 class="xl">Primero, respira.<br>Después, esto.</h1>
      <ol class="steps">
        <li><div><b>Retira lo que quede.</b><span>Aparta a tu perro y recoge los restos. Guarda el envase o hazle una foto a la etiqueta: ingredientes y gramos son lo primero que te van a preguntar.</span></div></li>
        <li><div><b>Apunta tres cosas.</b><span>Qué ha comido, cuánto y hace cuánto. Y lo que pesa tu perro. Si no lo sabes con exactitud, calcula por lo alto.</span></div></li>
        <li><div><b>Llama ya a tu veterinario.</b><span>O a un servicio de urgencias veterinarias 24 h. No esperes a ver síntomas: con uvas o xilitol pueden tardar horas; con cebolla o ajo, días.</span></div></li>
        <li><div><b>No improvises.</b><span>Nada de provocarle el vómito, ni leche, ni sal, ni aceite, ni agua oxigenada, salvo que te lo diga un veterinario.</span></div></li>
      </ol>
      ${sec('Señales de alarma', '<p>Vómitos o diarrea que no paran, temblores o convulsiones, se tambalea, encías pálidas, jadeo o pulso disparado, babeo, mucha sed, no quiere levantarse, barriga hinchada y dura, no responde.</p>')}
      ${sec('Cuándo ir', '<p>Con cualquiera de esas señales, no llames para preguntar: ve. Y con los alimentos de la lista de abajo, llama aunque esté bien.</p>')}
      ${sec('Qué decirle al veterinario', '<p>Qué ha comido, con el envase o la foto de la etiqueta delante. Cuánto, aunque sea a ojo, y hace cuánto. Cuánto pesa tu perro y qué edad tiene. Si toma medicación o tiene alguna enfermedad. Qué le notas y desde cuándo.</p>')}
      ${sec('El teléfono', '<p>Esta guía no da ningún número de urgencias: cambian según dónde vivas. Busca hoy, con calma, el de tu veterinario y el del servicio 24 h más cercano, y guárdalos en tus contactos.</p>')}
      ${sec('Llama aunque esté bien', foodLinks(top))}
      <div class="end noprint"><a href="#" data-print>Imprimir esta página</a></div>`;
}

/* ---------- the page: what goes inside <main>, for a route ({ q, a, p, v }) or for a 404 (nf) ---------- */
export const NF = 'Esa página no existe. La pregunta sigue en pie:';
export function mainHTML(s, ctx, { nf = false } = {}) {
  const f = s.a ? ctx.by.get(s.a) : null;
  const mode = f ? 'detail' : 'home';
  const val = f ? f.inSentence : '';
  const h1 = f ? `¿Pueden los perros comer ${esc(f.inSentence)}?` : '¿Puede comer esto mi perro?';
  const n = ctx.foods.length;
  return `
  <section class="view ask" id="ask" data-mode="${mode}"${f ? ` data-ssr="${esc(f.slug)}"` : ''}${s.p ? ' hidden' : ''}>
    <p class="nf" id="nf"${nf ? '' : ' hidden'}>${NF}</p>
    <h1 class="sr" id="h1">${h1}</h1>
    <form class="q" id="form" role="search" autocomplete="off" action="/" method="get">
      <label for="q">¿Puede comer</label>
      <span class="blank"><span class="ghost" aria-hidden="true"><i id="gt">​${esc(val)}</i><b id="gc"></b></span><input id="q" name="q" type="text" value="${esc(val)}" aria-label="Alimento" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search"></span>
      <label for="q">mi perro?</label>
    </form>
    <div id="live" aria-live="polite">
      <ul class="sugg" id="sugg"${f ? ' hidden' : ''}>${suggHTML()}</ul>
      <div class="ans${f ? ' v-' + f.verdict : ''}" id="ans"${f ? '' : ' hidden'}>${f ? ansHTML(f, { open: true }) : ''}</div>
      <p class="miss" id="miss" hidden></p>
    </div>
    <ul class="others" id="others" hidden></ul>
    <div class="more${f ? ' open' : ''}" id="more"><div class="more__in" id="morein">${f ? detailHTML(f, ctx) : ''}</div></div>
    <nav class="hl" id="hl" aria-label="Más">
      <a href="${href({ p: 'indice' })}"><b>Índice</b><span>Los ${n} alimentos, de un vistazo.</span></a>
      <a href="${href({ p: 'urgencias' })}"><b>Urgencias</b><span>Si ya se lo ha comido: qué hacer ahora.</span></a>
    </nav>
  </section>

  <section class="view idx" id="indice"${s.p === 'indice' ? '' : ' hidden'}>${s.p === 'indice' ? indexHTML(ctx, s.v) : ''}</section>

  <section class="view urg" id="urgencias"${s.p === 'urgencias' ? '' : ' hidden'}>${s.p === 'urgencias' ? urgHTML(ctx) : ''}</section>
`;
}

/* ---------- <head>: title, description, canonical path ---------- */
const LIST = { si: 'sí pueden comer', ojo: 'pueden comer con cuidado', no: 'no pueden comer' };
export function meta(s, ctx, { nf = false } = {}) {
  const n = ctx.foods.length;
  if (nf) return { title: `No encontrado · ${SITE}`, description: 'Esa página no existe. Escribe un alimento y mira si tu perro puede comerlo.', path: '' };
  const f = s.a ? ctx.by.get(s.a) : null;
  if (f) return { title: `¿Pueden los perros comer ${f.inSentence}? ${V[f.verdict]} · ${SITE}`, description: `${f.summary} Por qué, cuánto y qué vigilar.`, path: urlFor(s) };
  if (s.p === 'indice') return s.v
    ? { title: `${ctx.count(s.v)} alimentos que los perros ${LIST[s.v]} · ${SITE}`, description: `La lista de los ${ctx.count(s.v)} alimentos que los perros ${LIST[s.v]}, por categoría y con fuentes veterinarias.`, path: urlFor(s) }
    : { title: `Índice: ${n} alimentos que tu perro puede o no puede comer · ${SITE}`, description: `Los ${n} alimentos de la guía, por categoría y por veredicto: sí, con cuidado o no.`, path: urlFor(s) };
  if (s.p === 'urgencias') return { title: `Mi perro ha comido algo que no debía: qué hacer · ${SITE}`, description: 'Cuatro pasos para ahora mismo, las señales de alarma y qué decirle al veterinario si tu perro ha comido algo tóxico.', path: '/urgencias' };
  return { title: `${SITE} · ¿Puede comer esto mi perro?`, description: `Escribe un alimento y mira si tu perro puede comerlo: sí, con cuidado o no. ${n} alimentos con fuentes veterinarias.`, path: '/' };
}
export function headHTML(m, origin) {
  const url = m.path ? origin + m.path : '';
  return `<title>${esc(m.title)}</title>
<meta name="description" content="${esc(m.description)}">
${url ? `<link rel="canonical" href="${esc(url)}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="${m.path.startsWith('/alimento/') ? 'article' : 'website'}">
<meta property="og:site_name" content="${SITE}">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="${esc(m.title.replace(` · ${SITE}`, ''))}">
<meta property="og:description" content="${esc(m.description)}">${url ? `\n<meta property="og:url" content="${esc(url)}">` : ''}
<meta name="twitter:card" content="summary">`;
}

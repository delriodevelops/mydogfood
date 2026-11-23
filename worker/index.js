// MyDogFood on Cloudflare Workers. web/ is the site (assets binding); this Worker prints the pages so that every URL
// arrives with its content already in the HTML, using the same renderer the browser runs (web/js/render.js):
//   /                     the question (the shell, with its canonical)
//   /alimento/<slug>      one food: its own <title>, description, canonical, Open Graph, verdict and full text
//   /alimento/<number>    301 to the slug (the old site's URLs were numeric ids); unknown number: 302 to /
//   /indice (?v=)         the 155 foods, optionally only one verdict
//   /urgencias
//   /sitemap.xml, /robots.txt
//   anything else that is not a file in web/: the 404, which still asks the question
// Set SITE_ORIGIN (wrangler.jsonc "vars") once the domain is decided; until then canonical URLs use the request's origin.
import data from '../web/data/foods.json';
import { prepare, parseRoute, urlFor, mainHTML, meta, headHTML, norm } from '../web/js/render.js';

const ctx = prepare(data);
const legacy = new Map(); // old numeric id -> slug
const alias = new Map();  // "uva", "banana"… -> slug, so a guessed URL lands on the food
for (const f of ctx.foods) {
  for (const id of [f.legacyId, ...(f.legacyAlso || [])]) if (id != null) legacy.set(Number(id), f.slug);
  for (const a of [f.inSentence, f.name, ...(f.aliases || [])]) { const k = norm(a).replace(/\s+/g, '-'); if (k && !alias.has(k)) alias.set(k, f.slug); }
}
for (const f of ctx.foods) alias.set(f.slug, f.slug);

const HTML = { 'content-type': 'text/html; charset=utf-8', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' };
const xml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const redirect = (url, to, status = 301) => new Response(null, { status, headers: { location: new URL(to, url).href, 'cache-control': status === 301 ? 'public, max-age=3600' : 'no-store' } });

// web/index.html is the shell: the Worker fills its <!--head--> and <!--main--> slots.
async function page(request, env, url, origin, state, { nf = false } = {}) {
  const res = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: { accept: 'text/html' } }));
  if (!res.ok) return new Response('MyDogFood no está disponible ahora mismo.', { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  const html = (await res.text())
    .replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => headHTML(meta(state, ctx, { nf }), origin))
    .replace(/<!--main-->[\s\S]*?<!--\/main-->/, () => mainHTML(state, ctx, { nf }))
    .replace(/(<a [^>]*data-nav-p="([^"]+)")/g, (m, a, p) => p === state.p ? `${a} aria-current="page"` : a);
  return new Response(request.method === 'HEAD' ? null : html, { status: nf ? 404 : 200, headers: { ...HTML, 'cache-control': nf ? 'no-store' : 'public, max-age=300, s-maxage=3600' } });
}

function sitemap(origin) {
  const urls = ['/', '/indice', ...['si', 'ojo', 'no'].map(v => `/indice?v=${v}`), '/urgencias', ...ctx.foods.map(f => `/alimento/${f.slug}`)];
  const body = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + urls.map(u => `  <url><loc>${xml(origin + u)}</loc><lastmod>${data.reviewed}</lastmod></url>`).join('\n') + '\n</urlset>\n';
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
const robots = origin => new Response(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);
    const origin = String(env.SITE_ORIGIN || url.origin).replace(/\/+$/, '');
    const path = url.pathname;
    if (path === '/sitemap.xml') return sitemap(origin);
    if (path === '/robots.txt') return robots(origin);

    const food = /^\/alimento\/([^/]+)\/?$/.exec(path);
    if (food) {
      let raw = food[1];
      try { raw = decodeURIComponent(raw); } catch { return page(request, env, url, origin, urlState(), { nf: true }); }
      if (/^\d+$/.test(raw)) return legacy.has(Number(raw)) ? redirect(url, `/alimento/${legacy.get(Number(raw))}`) : redirect(url, '/', 302);
      const slug = alias.get(norm(raw).replace(/[\s_]+/g, '-'));
      if (!slug) return page(request, env, url, origin, urlState(), { nf: true });
      if (path !== `/alimento/${slug}`) return redirect(url, `/alimento/${slug}`); // trailing slash, capitals, accents, an alias
    }
    if (path === '/alimento' || path === '/alimento/') return redirect(url, '/indice');

    const state = parseRoute(path, url.searchParams, s => ctx.by.has(s));
    if (!state) return page(request, env, url, origin, urlState(), { nf: true });
    const clean = urlFor(state).split('?')[0];
    if (path !== clean) return redirect(url, clean + (state.p === 'indice' && state.v ? `?v=${state.v}` : '')); // /indice/ -> /indice
    return page(request, env, url, origin, state);
  },
};
const urlState = () => ({ q: '', a: '', p: '', v: '' });

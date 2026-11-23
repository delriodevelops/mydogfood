# MyDogFood

¿Puede comer esto mi perro? Una frase con un hueco: escribes el alimento y la respuesta aparece en el sitio — **Sí**, **Con cuidado** o **No** — con el porqué, la cantidad y qué vigilar. 155 alimentos, en español, con fuentes veterinarias.

HTML, CSS y módulos ES sin paso de compilación, servidos por un Cloudflare Worker.

```bash
npm install
npm run dev      # http://localhost:8803
npm run deploy   # wrangler deploy
```

## Cómo está hecho

| Ruta | Qué es |
|---|---|
| `web/data/foods.json` | El contenido. Única fuente: la web y el Worker leen de aquí. |
| `web/js/render.js` | El renderizador (funciones puras, sin DOM). Lo importan el Worker y el navegador. |
| `web/js/app.js` | El navegador: búsqueda, teclado, History API, tema claro/oscuro. |
| `web/index.html`, `web/app.css` | La carcasa de la página y los estilos. |
| `worker/index.js` | Imprime cada página con su contenido ya en el HTML, redirige las URL antiguas, `sitemap.xml`, `robots.txt` y el 404. |
| `tools/session.mjs` | Sesiones reales con Playwright (móvil y escritorio, claro y oscuro) contra `npm run dev`; guarda capturas en `shots/`. |

URL: `/` (`?q=` mientras escribes), `/alimento/<slug>`, `/indice` (`?v=si|ojo|no`), `/urgencias`. Las antiguas `/alimento/<número>` redirigen (301) a su ficha.

Cuando haya dominio, ponlo en `SITE_ORIGIN` (`wrangler.jsonc`, `vars`) para que las URL canónicas y el sitemap lo usen.

## Contenido

`CONTENT-NOTES.md` lista los veredictos que cambiaron respecto a la guía original y por qué. La guía es informativa: no sustituye al veterinario y no da teléfonos de urgencias.

`web-old/` y `proposals/` son diseños anteriores y prototipos; no forman parte de la web.

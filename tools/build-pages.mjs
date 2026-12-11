// Builds the Cloudflare Pages version of this site in .pages/ (deploy: npm run deploy:pages).
// It copies the static files from wrangler.jsonc "assets.directory" and wraps the Worker in _worker.js so
// requests reach the Worker exactly as on Workers: paths in "run_worker_first" and paths that are not a file go
// to the Worker, everything else is served as a file.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const src = path.join(root, cfg.assets.directory);
const out = path.join(root, '.pages');

const ignoreFile = path.join(src, '.assetsignore');
const ignore = fs.existsSync(ignoreFile)
  ? fs.readFileSync(ignoreFile, 'utf8').split('\n').map((l) => l.trim().replace(/^\/|\/$/g, '')).filter((l) => l && !l.startsWith('#'))
  : [];
const skip = (rel) => rel.split('/').some((part) => part.startsWith('.')) || ignore.some((p) => rel === p || rel.startsWith(p + '/'));

fs.rmSync(out, { recursive: true, force: true });
const files = [];
for (const rel of fs.readdirSync(src, { recursive: true }).map((p) => p.split(path.sep).join('/'))) {
  const from = path.join(src, rel);
  if (!fs.statSync(from).isFile() || skip(rel)) continue;
  fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
  fs.copyFileSync(from, path.join(out, rel));
  files.push('/' + rel);
}

const main = path.relative(out, path.join(root, cfg.main)).split(path.sep).join('/');
const first = [].concat(cfg.assets.run_worker_first || []);
fs.writeFileSync(path.join(out, '_worker.js'), `import worker from ${JSON.stringify(main)};
const FILES = new Set(${JSON.stringify(files)});
const FIRST = ${JSON.stringify(first)};
const first = (p) => FIRST.some((f) => (f.endsWith('/*') ? p === f.slice(0, -2) || p.startsWith(f.slice(0, -1)) : p === f));
const isFile = (p) => FILES.has(p) || FILES.has(p.replace(/\\/?$/, '/index.html')) || FILES.has(p + '.html');
export default {
  fetch(request, env, ctx) {
    let p = new URL(request.url).pathname;
    try { p = decodeURIComponent(p); } catch {}
    return !first(p) && isFile(p) ? env.ASSETS.fetch(request) : worker.fetch(request, env, ctx);
  },
};
`);
console.log(`.pages/: ${files.length} files + _worker.js (${cfg.main})`);

// Todo href/src interno em dist/**/*.html precisa existir em dist. Rodar depois de `npm run build`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const base = '/atlas-de-engenharia/';

const html = (dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? html(p) : p.endsWith('.html') ? [p] : [];
  });

const exists = (path) => {
  const p = join(dist, decodeURIComponent(path));
  return existsSync(p) && (statSync(p).isFile() || existsSync(join(p, 'index.html')));
};

let failed = 0;
const files = html(dist);
for (const file of files) {
  const page = '/' + file.slice(dist.length).replace(/index\.html$/, '');
  for (const [, raw] of readFileSync(file, 'utf8').matchAll(/\s(?:href|src)="([^"#?]*)[^"]*"/g)) {
    if (!raw || /^[a-z]+:/i.test(raw) || raw.startsWith('//')) continue;
    let path;
    if (raw.startsWith(base)) path = raw.slice(base.length);
    else if (raw.startsWith('/')) path = null;
    else path = new URL(raw, `http://x${page}`).pathname.slice(1);
    if (path === null || !exists(path)) {
      failed++;
      console.log(`FALHA ${file.slice(dist.length)} -> ${raw}`);
    }
  }
}
console.log(`${files.length} páginas, ${failed} links quebrados.`);
process.exit(failed ? 1 : 0);

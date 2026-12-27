// The repository holds only openly licensed code: every adapted work is credited, its licence text is included, nothing forbids commercial use.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]));
const credits = fs.readdirSync(path.join(root, 'docs/credits')).flatMap((f) => JSON.parse(read('docs/credits/' + f)).map((c) => ({ ...c, file: f }))), notices = read('THIRD_PARTY_NOTICES.md');
const CLOSED = /\bNC\b|non-?commercial use|Prosperity|all rights reserved/i, OPEN = /^(MIT|BSD|Apache|CC BY(-SA)? 4|SIL Open Font)/;

test('every credit has a title, a licence and a use', () => { for (const c of credits) for (const k of ['title', 'author', 'licence', 'used']) assert.ok(c[k]?.trim(), `${c.file}: ${c.title} lacks ${k}`); });
test('no credited code is closed to commercial use', () => { for (const c of credits) assert.doesNotMatch(c.licence, CLOSED, `${c.file}: ${c.title}`); });
test('no source file names a licence that is closed to commercial use', () => { for (const f of [...walk('src'), ...walk('tools')].filter((f) => /\.(m?js|html|py)$/.test(f))) assert.doesNotMatch(read(f), /\bBY-NC\b|NC-SA|Prosperity/, f); });
test('every openly licensed work stands in THIRD_PARTY_NOTICES.md', () => {
  const key = (u) => { const m = u.match(/github\.com\/([^/]+)\//); return m ? `github.com/${m[1]}/` : u.replace(/\/$/, ''); };
  for (const c of credits.filter((c) => OPEN.test(c.licence))) assert.ok(notices.includes(key(c.url)), `${c.file}: ${c.title} (${key(c.url)})`);
  for (const t of ['Permission is hereby granted', 'Redistributions in binary form', 'Apache License', 'SIL OPEN FONT LICENSE', 'creativecommons.org/licenses/by-sa/4.0']) assert.ok(notices.includes(t), t);
});
test('the bundled three.js has the notice that is quoted', () => { const l = read('node_modules/three/LICENSE'); assert.ok(notices.includes(l.match(/Copyright.*/)[0].trim())); assert.ok(notices.includes(l.slice(l.indexOf('Permission is hereby')).trim())); });
test('the build carries the notices', () => { assert.ok(read('src/index.template.html').includes('__NOTICES__')); assert.ok(read('tools/build.mjs').includes('THIRD_PARTY_NOTICES.md')); });
test('tools and sources hold no path of a single machine', () => { for (const f of [...walk('src'), ...walk('tools')].filter((f) => /\.(m?js|py|html)$/.test(f))) assert.doesNotMatch(read(f), /['"`](\/opt\/|\/home\/|\/root\/|\/tmp\/|[A-Z]:\\\\)/, f); });

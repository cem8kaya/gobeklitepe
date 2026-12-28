// Bundles everything into dist/index.html (single file, no network at runtime).
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), dev = process.argv.includes('--dev');
const credits = {}; for (const f of fs.readdirSync(path.join(root, 'docs/credits')).filter((f) => f.endsWith('.json')).sort()) credits[f.replace('.json', '')] = JSON.parse(fs.readFileSync(path.join(root, 'docs/credits', f), 'utf8'));
const r = await build({ entryPoints: [path.join(root, 'src/main.js')], bundle: true, write: false, format: 'iife', minify: !dev, target: 'es2022', legalComments: 'inline', charset: 'utf8', loader: { '.woff2': 'dataurl', '.png': 'dataurl' }, define: { __CREDITS__: JSON.stringify(credits), __VERSION__: JSON.stringify(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version) }, logLevel: 'warning' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const html = fs.readFileSync(path.join(root, 'src/index.template.html'), 'utf8').replace('__NOTICES__', () => fs.readFileSync(path.join(root, 'THIRD_PARTY_NOTICES.md'), 'utf8').replace(/<(?=\/?script|!--)/gi, '&lt;')).replace('/*__BUNDLE__*/', () => js);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true }); fs.writeFileSync(path.join(root, 'dist/index.html'), html); console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
// the page that introduces the game: dist/tanitim/, plain files beside it
const site = path.join(root, 'site'), out = path.join(root, 'dist/tanitim'); fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(site, out, { recursive: true }); for (const f of ['faculty-glyphic-latin.woff2', 'faculty-glyphic-latin-ext.woff2']) fs.copyFileSync(path.join(root, 'src/ui/fonts', f), path.join(out, f)); console.log('dist/tanitim/');

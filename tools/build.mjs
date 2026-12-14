// Builds the site.
//   docs/index.html + docs/assets/geist.woff2   the real site (GitHub Pages serves /docs): one small HTML file and one font
//   preview.html                                the same page with the font inlined, for opening directly
import { build, transform } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defs, stage, ILLO } from '../src/draw.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = (f) => readFileSync(path.join(root, 'src', f), 'utf8');
const fontFile = path.join(root, 'node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2');

const js = (await build({ entryPoints: [path.join(root, 'src/main.js')], bundle: true, format: 'iife', minify: true, write: false, target: 'es2019' })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = (await transform(src('styles.css'), { loader: 'css', minify: true })).code;

let html = src('index.html')
  .replace('<!--DEFS-->', defs())
  .replace('<!--STAGE-->', stage())
  .replace(/<!--ILLO:(\w+)-->/g, (_, k) => ILLO[k]())
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js)
  .replace(/\n\s*<!--[^>]*-->/g, '');

const face = (url) => `@font-face{font-family:"Geist";src:url(${url}) format("woff2");font-weight:100 900;font-style:normal;font-display:swap}`;
mkdirSync(path.join(root, 'docs/assets'), { recursive: true });
copyFileSync(fontFile, path.join(root, 'docs/assets/geist.woff2'));
const site = html.replace('<!--FONT_PRELOAD-->', '<link rel="preload" href="assets/geist.woff2" as="font" type="font/woff2" crossorigin>').replace('/*__FONTS__*/', face('assets/geist.woff2'));
const preview = html.replace('<!--FONT_PRELOAD-->', '').replace('/*__FONTS__*/', face('data:font/woff2;base64,' + readFileSync(fontFile).toString('base64')));
writeFileSync(path.join(root, 'docs/index.html'), site);
writeFileSync(path.join(root, 'preview.html'), preview);
writeFileSync(path.join(root, 'docs/.nojekyll'), '');

const kb = (n) => (n / 1024).toFixed(1) + ' kB';
console.log(`docs/index.html  ${kb(site.length)}  (gzip ${kb(gzipSync(site).length)})   js ${kb(js.length)}  css ${kb(css.length)}`);
console.log(`font             ${kb(readFileSync(fontFile).length)}`);
console.log(`preview.html     ${kb(preview.length)}`);

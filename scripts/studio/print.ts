/**
 * Prints the flat artwork the studio renders need: the exam sheets laid on the
 * desk, and the relief struck into the medal.
 *
 * Each sheet is an A4 page set in HTML, with its problem typeset by KaTeX in
 * the site's own faces, photographed by a headless browser at 150 dpi. The
 * result is a texture with real mathematical typesetting on it. The medal's
 * face is drawn in SVG as a height map: white is raised.
 *
 *   npx tsx scripts/studio/print.ts <out-dir>
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import katex from 'katex';

// Playwright is a machine-wide tool here rather than a project dependency; CommonJS resolution finds it on
// NODE_PATH. Only the little of its API this script uses is described.
interface Tab {
  goto(url: string): Promise<unknown>;
  evaluate(fn: () => unknown): Promise<unknown>;
  screenshot(options: { path: string; omitBackground?: boolean }): Promise<unknown>;
}
interface Browser {
  newPage(options: { viewport: { width: number; height: number }; deviceScaleFactor: number }): Promise<Tab>;
  close(): Promise<void>;
}
const { chromium } = createRequire(import.meta.url)('playwright') as { chromium: { launch(): Promise<Browser> } };
import { ANSWER_FORMAT, SHEETS } from '../../src/components/landing/studio/sheets';

const out = resolve(process.argv[2] ?? 'scripts/studio/.out/sheets');
mkdirSync(out, { recursive: true });
const root = resolve('.');
const asset = (path: string) => pathToFileURL(resolve(root, path)).href;

const SEGMENT = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;

function typeset(text: string): string {
  let html = '';
  let last = 0;
  for (const match of text.matchAll(SEGMENT)) {
    html += escape(text.slice(last, match.index));
    const [, dd, db, ip, id] = match;
    const display = dd !== undefined || db !== undefined;
    html += katex.renderToString(dd ?? db ?? ip ?? id, { displayMode: display, throwOnError: false });
    last = (match.index ?? 0) + match[0].length;
  }
  return html + escape(text.slice(last));
}

function escape(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n+/g, ' ');
}

const page = (index: number) => {
  const sheet = SHEETS[index];
  const answer = sheet.choices
    ? `<ol class="choices">${sheet.choices.map((choice, i) => `<li><span>(${'ABCDE'[i]})</span> ${katex.renderToString(choice)}</li>`).join('')}</ol>`
    : sheet.family === 'AIME'
      ? '<div class="boxes"><i></i><i></i><i></i></div>'
      : '<div class="proof"><em>Proof.</em>' + '<hr>'.repeat(9) + '</div>';
  return `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${asset('node_modules/katex/dist/katex.min.css')}">
<style>
@font-face { font-family: Newsreader; src: url(${asset('node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-normal.woff2')}) format('woff2'); font-weight: 200 800; }
@font-face { font-family: Newsreader; font-style: italic; src: url(${asset('node_modules/@fontsource-variable/newsreader/files/newsreader-latin-opsz-italic.woff2')}) format('woff2'); font-weight: 200 800; }
@font-face { font-family: 'Geist Mono'; src: url(${asset('node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
@font-face { font-family: Geist; src: url(${asset('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; }
body { width: 1240px; height: 1754px; background: #fbfaf6; color: #15222b; font-family: Newsreader, Georgia, serif; position: relative; overflow: hidden; }
.page { position: absolute; inset: 120px 124px 110px; display: flex; flex-direction: column; }
.head { display: flex; justify-content: space-between; font: 500 22px/1 'Geist Mono', monospace; letter-spacing: .14em; color: #5f6a72; padding-bottom: 22px; border-bottom: 2px solid #d8d2c4; }
.brand { font: 600 22px/1 Geist, sans-serif; letter-spacing: -.02em; color: #15222b; text-transform: none; }
.num { margin-top: 70px; font: 600 30px/1 Geist, sans-serif; color: #15222b; }
.prompt { margin-top: 26px; font-size: 44px; line-height: 1.5; text-wrap: pretty; }
.prompt .katex { font-size: 1.04em; }
.label { margin-top: 70px; font: 500 20px/1 'Geist Mono', monospace; letter-spacing: .16em; color: #7a838a; }
.choices { list-style: none; padding: 0; margin: 26px 0 0; display: flex; justify-content: space-between; font-size: 40px; }
.choices span { color: #6b747b; margin-right: 6px; }
.boxes { margin-top: 26px; display: flex; gap: 16px; }
.boxes i { width: 84px; height: 104px; border: 3px solid #b9b2a3; border-radius: 6px; }
.proof { margin-top: 22px; font-size: 38px; color: #6b747b; }
.proof hr { border: 0; border-top: 2px solid #e0dbcf; margin: 62px 0 0; }
.foot { margin-top: auto; display: flex; justify-content: space-between; font: 500 19px/1 'Geist Mono', monospace; letter-spacing: .14em; color: #9a9f9f; }
</style></head><body><div class="page">
<div class="head"><span>${escape(sheet.contest.toUpperCase())} · ${sheet.year}</span><span class="brand">calculixhub</span></div>
<div class="num">Problem ${escape(sheet.label)}</div>
<div class="prompt">${typeset(sheet.prompt)}</div>
<div class="label">ANSWER</div>
${answer}
<div class="foot"><span>${ANSWER_FORMAT[sheet.family].toUpperCase()}</span><span>${index + 1} / ${SHEETS.length}</span></div>
</div></body></html>`;
};

const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1240, height: 1754 }, deviceScaleFactor: 1 });
for (let index = 0; index < SHEETS.length; index += 1) {
  const file = resolve(out, `sheet-${String(index).padStart(2, '0')}.html`);
  writeFileSync(file, page(index));
  await tab.goto(pathToFileURL(file).href);
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: resolve(out, `sheet-${String(index).padStart(2, '0')}.png`) });
}

// The medal: a rim, an inscription round the edge, a laurel, and a star.
const leaves = [-1, 1].flatMap(side => Array.from({ length: 12 }, (_, index) => {
  const angle = (Math.PI / 180) * (112 + index * 11.5);
  const x = 1024 + side * Math.cos(angle) * 560;
  const y = 1024 + Math.sin(angle) * 560;
  const tilt = (side * (angle * 180) / Math.PI) + (side > 0 ? 50 : 130);
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="54" ry="20" transform="rotate(${tilt.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
})).join('');
const medal = `<!doctype html><html><head><style>
@font-face { font-family: Geist; src: url(${asset('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; background: #000; }
</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2048 2048">
<defs><filter id="soft"><feGaussianBlur stdDeviation="4"/></filter>
<path id="ring" d="M1024,1024 m0,-800 a800,800 0 1,1 -0.01,0"/></defs>
<g filter="url(#soft)" fill="#fff" stroke="#fff">
<circle cx="1024" cy="1024" r="990" fill="none" stroke-width="40"/>
<circle cx="1024" cy="1024" r="690" fill="none" stroke-width="16"/>
<text font-family="Geist" font-weight="600" font-size="112" letter-spacing="30" stroke="none"><textPath href="#ring" startOffset="0" textLength="4990" lengthAdjust="spacing">CALCULIXHUB · COMPETITION MATHEMATICS · AMC TO IMO ·</textPath></text>
<g stroke="none">${leaves}</g>
<path stroke="none" d="M1024 590 L1124 860 L1412 868 L1186 1046 L1268 1323 L1024 1162 L780 1323 L862 1046 L636 868 L924 860 Z"/>
</g></svg></body></html>`;
writeFileSync(resolve(out, 'medal.html'), medal);
const square = await browser.newPage({ viewport: { width: 2048, height: 2048 }, deviceScaleFactor: 1 });
await square.goto(pathToFileURL(resolve(out, 'medal.html')).href);
await square.evaluate(() => document.fonts.ready);
await square.screenshot({ path: resolve(out, 'medal-height.png') });

// The protractor's scale, printed in ink on clear plastic: the alpha channel is the ink. The image spans
// x from -R to R and y from 0 to R, the plate's own footprint.
const ticks = Array.from({ length: 181 }, (_, degree) => {
  const angle = Math.PI - (degree * Math.PI) / 180;
  const long = degree % 10 === 0 ? 120 : degree % 5 === 0 ? 80 : 46;
  const r1 = 1010;
  const r2 = r1 - long;
  const point = (r: number) => `${(1024 + Math.cos(angle) * r).toFixed(1)},${(1024 - Math.sin(angle) * r).toFixed(1)}`;
  const label = degree % 10 === 0 && degree > 0 && degree < 180
    ? `<text x="${(1024 + Math.cos(angle) * 820).toFixed(1)}" y="${(1024 - Math.sin(angle) * 820).toFixed(1)}" transform="rotate(${90 - degree} ${(1024 + Math.cos(angle) * 820).toFixed(1)} ${(1024 - Math.sin(angle) * 820).toFixed(1)})">${degree}</text>`
    : '';
  return `<polyline points="${point(r1)} ${point(r2)}" stroke-width="${degree % 10 === 0 ? 7 : 4}"/>${label}`;
}).join('');
const protractor = `<!doctype html><html><head><style>
@font-face { font-family: Geist; src: url(${asset('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; background: transparent; }
</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="1024" viewBox="0 0 2048 1024" fill="#000" stroke="#000">
<g font-family="Geist" font-weight="500" font-size="62" text-anchor="middle" dominant-baseline="middle">${ticks}</g>
<path d="M 424 1024 A 600 600 0 0 1 1624 1024" fill="none" stroke-width="5"/>
<polyline points="984,1024 1064,1024" stroke-width="6"/><polyline points="1024,1024 1024,950" stroke-width="6"/>
<text x="1024" y="700" font-family="Geist" font-weight="600" font-size="64" text-anchor="middle" stroke="none">calculixhub</text>
</svg></body></html>`;
writeFileSync(resolve(out, 'protractor.html'), protractor);
const wide = await browser.newPage({ viewport: { width: 2048, height: 1024 }, deviceScaleFactor: 1 });
await wide.goto(pathToFileURL(resolve(out, 'protractor.html')).href);
await wide.evaluate(() => document.fonts.ready);
await wide.screenshot({ path: resolve(out, 'protractor.png'), omitBackground: true });

await browser.close();
console.log(`printed ${SHEETS.length} sheets, the medal and the protractor to ${out}`);

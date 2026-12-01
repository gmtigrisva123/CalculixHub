/**
 * Prints the flat artwork the desk needs: everything in the photographs that
 * is ink, pencil or a struck relief.
 *
 * Each piece is set in HTML and photographed by a headless browser. The exam
 * sheets are typeset by KaTeX in Computer Modern, the face real contest papers
 * are set in, and their text is read from the archive itself, so what lies on
 * the desk is the problem as the archive holds it. Pencil work is drawn in SVG
 * and roughened with a turbulence filter, the way graphite catches on a page.
 *
 *   npx tsx scripts/studio/print.ts <out-dir>
 */

import { mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import katex from 'katex';

// Playwright is a machine-wide tool here rather than a project dependency; CommonJS resolution finds it on
// NODE_PATH. Only the little of its API this script uses is described.
interface Tab {
  setContent(html: string, options?: { waitUntil?: string }): Promise<unknown>;
  goto(url: string): Promise<unknown>;
  evaluate<T>(fn: () => T): Promise<T>;
  setViewportSize(size: { width: number; height: number }): Promise<void>;
  screenshot(options: { path: string; omitBackground?: boolean }): Promise<unknown>;
}
interface Browser {
  newPage(options: { viewport: { width: number; height: number }; deviceScaleFactor: number }): Promise<Tab>;
  close(): Promise<void>;
}
const { chromium } = createRequire(import.meta.url)('playwright') as { chromium: { launch(): Promise<Browser> } };

const out = resolve(process.argv[2] ?? 'scripts/studio/.art');
mkdirSync(out, { recursive: true });
const root = resolve('.');
const file = (path: string) => pathToFileURL(resolve(root, path)).href;

interface Question { id: string; label: string; prompt: string; options?: string[] }
const paper = (id: string): Question[] => (JSON.parse(readFileSync(resolve(root, `src/data/examArchive/papers/${id}.json`), 'utf8')) as { questions: Question[] }).questions;
const question = (paperId: string, id: string): Question => {
  const found = paper(paperId).find(entry => entry.id === id);
  if (!found) throw new Error(`no ${id} in ${paperId}`);
  return found;
};

const SEGMENT = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Prose with its mathematics typeset. */
function typeset(text: string): string {
  let html = '';
  let last = 0;
  for (const match of text.matchAll(SEGMENT)) {
    html += escape(text.slice(last, match.index));
    const [, dd, db, ip, id] = match;
    html += katex.renderToString(dd ?? db ?? ip ?? id, { displayMode: dd !== undefined || db !== undefined, throwOnError: false });
    last = (match.index ?? 0) + match[0].length;
  }
  return (html + escape(text.slice(last))).replace(/\n+/g, ' ');
}

const FACES = `
<link rel="stylesheet" href="${file('node_modules/katex/dist/katex.min.css')}">
<style>
@font-face { font-family: 'CM'; src: url(${file('node_modules/katex/dist/fonts/KaTeX_Main-Regular.woff2')}) format('woff2'); }
@font-face { font-family: 'CM'; font-weight: 700; src: url(${file('node_modules/katex/dist/fonts/KaTeX_Main-Bold.woff2')}) format('woff2'); }
@font-face { font-family: 'CM'; font-style: italic; src: url(${file('node_modules/katex/dist/fonts/KaTeX_Main-Italic.woff2')}) format('woff2'); }
@font-face { font-family: 'CM Type'; src: url(${file('node_modules/katex/dist/fonts/KaTeX_Typewriter-Regular.woff2')}) format('woff2'); }
@font-face { font-family: 'CM Caps'; src: url(${file('node_modules/katex/dist/fonts/KaTeX_SansSerif-Regular.woff2')}) format('woff2'); }
@font-face { font-family: 'Hand'; src: url(${file('node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2')}) format('woff2'); font-weight: 400 700; }
html, body { margin: 0; background: #fff; }
body { font-family: 'CM', serif; color: #17181b; -webkit-font-smoothing: antialiased; }
.katex { font-size: 1em; }
</style>`;

/** The pencil: graphite is never an even line, so the stroke is broken up and its edge shaken a little. */
const PENCIL = `
<svg width="0" height="0" style="position:absolute"><defs>
  <filter id="pencil" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="grain"/>
    <feDisplacementMap in="SourceGraphic" in2="grain" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="shaken"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="3" seed="9" result="tooth"/>
    <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.3 1.62" result="gaps"/>
    <feComposite in="shaken" in2="gaps" operator="in"/>
  </filter>
</defs></svg>`;

const A4 = { width: 1240, height: 1754 };  // 150 dpi

function examSheet(): string {
  const q = question('amc12-2023b', 'amc12-2023b-p21');
  const choices = (q.options ?? []).map((option, index) => `<li><b>(${'ABCDE'[index]})</b>${typeset(option)}</li>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>
body { width: ${A4.width}px; height: ${A4.height}px; position: relative; overflow: hidden; }
.page { position: absolute; inset: 118px 128px 104px 150px; display: flex; flex-direction: column; }
.head { display: flex; justify-content: space-between; align-items: baseline; font: 400 25px/1 'CM'; letter-spacing: .2em; text-transform: uppercase; padding-bottom: 20px; border-bottom: 1.5px solid #17181b; }
.head b { font-weight: 400; letter-spacing: .12em; }
.problem { margin-top: 96px; position: relative; font-size: 44.5px; line-height: 1.52; text-align: justify; hyphens: manual; }
.problem .n { position: absolute; left: -92px; top: 0; font-weight: 700; }
.choices { list-style: none; margin: 58px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; row-gap: 26px; font-size: 44.5px; }
.choices li { white-space: nowrap; }
.choices li > b { font-weight: 700; margin-right: 14px; }
.foot { margin-top: auto; display: flex; justify-content: space-between; font: 400 21px/1 'CM'; letter-spacing: .06em; color: #3c3e44; padding-top: 16px; border-top: 1px solid #8f9197; }
</style></head><body><div class="page">
  <div class="head"><span>AMC 12B</span><b>2023</b></div>
  <div class="problem"><span class="n">${q.label}.</span>${typeset(q.prompt)}</div>
  <ol class="choices">${choices}</ol>
  <div class="foot"><span>calculixhub &middot; from the archive</span><span>Problem ${q.label} of 25</span></div>
</div></body></html>`;
}

/** The first page of the newest paper in the archive: what lies on top of the pile. */
function coverSheet(): string {
  const questions = paper('aime-2026').slice(0, 5);
  const items = questions.map(q => `<li><b>${q.label}.</b> ${typeset(q.prompt)}</li>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>
body { width: ${A4.width}px; height: ${A4.height}px; position: relative; overflow: hidden; }
.page { position: absolute; inset: 120px 126px 100px; }
h1 { margin: 0; font: 700 40px/1.1 'CM'; text-align: center; letter-spacing: .04em; }
h2 { margin: 12px 0 0; font: 400 25px/1.2 'CM'; text-align: center; letter-spacing: .16em; text-transform: uppercase; }
hr { border: 0; border-top: 1.5px solid #17181b; margin: 34px 0 30px; }
ol { list-style: none; margin: 0; padding: 0; font-size: 27px; line-height: 1.42; text-align: justify; }
li { margin-bottom: 24px; }
</style></head><body><div class="page">
  <h1>American Invitational Mathematics Examination</h1><h2>AIME &middot; 2026</h2><hr>
  <ol>${items}</ol>
</div></body></html>`;
}

/** Scratch work: the first problem of the first IMO, done by hand, with a false start left in. */
function scratchSheet(): string {
  const lines: [number, number, number, string, number?][] = [
    [128, 150, -1.6, 'IMO 1959 / 1', 54],
    [128, 262, -0.8, '(21n + 4) / (14n + 3)   irreducible for every n ?', 52],
    [150, 378, 0.9, 'try n = 1 :  25 / 17   ok', 48],
    [150, 462, -0.5, 'n = 2 :  46 / 31   ok      n = 3 :  67 / 45   ok', 48],
    [150, 590, 1.1, 'common factor d  divides  21n + 4  and  14n + 3', 50],
    [150, 690, -1.2, 'then d divides  (21n + 4) − (14n + 3)  =  7n + 1', 50],
    [150, 790, 0.4, 'and  (14n + 3) − 2(7n + 1)  =  1', 50],
    [150, 902, -0.9, 'so  d = 1 .', 58],
    [150, 1040, 1.3, 'or in one line:   3(14n + 3) − 2(21n + 4) = 1', 50],
  ];
  const text = lines.map(([x, y, turn, words, size]) => `<text x="${x}" y="${y}" font-size="${size ?? 50}" transform="rotate(${turn} ${x} ${y})">${escape(words)}</text>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>body{width:${A4.width}px;height:${A4.height}px;overflow:hidden}</style></head><body>${PENCIL}
<svg width="${A4.width}" height="${A4.height}" viewBox="0 0 ${A4.width} ${A4.height}">
  <g filter="url(#pencil)" fill="#3f4147" font-family="Hand" font-weight="500" opacity=".92">${text}</g>
  <g filter="url(#pencil)" fill="none" stroke="#3f4147" stroke-width="3.2" stroke-linecap="round" opacity=".88">
    <path d="M146 396 C 300 372, 470 392, 610 366"/><path d="M148 478 C 420 452, 760 474, 1030 446"/>
    <path d="M140 930 C 220 944, 300 936, 372 942"/><path d="M140 946 C 230 956, 300 950, 366 958"/>
    <path d="M356 866 C 330 880, 334 918, 372 922 C 420 926, 438 884, 404 866 C 388 858, 366 860, 352 872"/>
  </g>
</svg></body></html>`;
}

/** The two circles and every line tangent to both, drawn with compasses and a rule. */
function circlesSheet(): string {
  const unit = 86;                        // one unit of the problem on the page
  const a = { x: 330, y: 640, r: 2 * unit };
  const b = { x: 330 + 6.3 * unit, y: 790, r: 3 * unit };
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  const base = Math.atan2(b.y - a.y, b.x - a.x);
  const tangents: string[] = [];
  // Outer tangents lean by asin((R - r)/d); inner ones by asin((R + r)/d).
  for (const [sum, signs] of [[b.r - a.r, [1, -1]], [b.r + a.r, [1, -1]]] as [number, number[]][]) {
    const inner = sum === b.r + a.r;
    for (const sign of signs) {
      const lean = Math.asin(sum / d) * sign;
      const dir = base + lean;
      const nx = -Math.sin(dir), ny = Math.cos(dir);
      const side = inner ? sign : -sign;
      const p = { x: a.x + nx * a.r * side, y: a.y + ny * a.r * side };
      const ux = Math.cos(dir), uy = Math.sin(dir);
      tangents.push(`<path d="M${p.x - ux * 250} ${p.y - uy * 250}L${p.x + ux * (d + 250)} ${p.y + uy * (d + 250)}"/>`);
    }
  }
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>body{width:${A4.width}px;height:${A4.height}px;overflow:hidden}</style></head><body>${PENCIL}
<svg width="${A4.width}" height="${A4.height}" viewBox="0 0 ${A4.width} ${A4.height}">
  <g transform="rotate(-9 620 800)">
  <g filter="url(#pencil)" fill="none" stroke="#3a3c42" stroke-linecap="round" opacity=".9">
    <circle cx="${a.x}" cy="${a.y}" r="${a.r}" stroke-width="3.4"/>
    <circle cx="${b.x}" cy="${b.y}" r="${b.r}" stroke-width="3.4"/>
    <g stroke-width="2.6">${tangents.join('')}</g>
    <g stroke-width="2.4"><path d="M${a.x} ${a.y}L${a.x - a.r * 0.71} ${a.y - a.r * 0.71}"/><path d="M${b.x} ${b.y}L${b.x + b.r * 0.6} ${b.y - b.r * 0.8}"/>
    <path d="M${a.x - 9} ${a.y}h18M${a.x} ${a.y - 9}v18M${b.x - 9} ${b.y}h18M${b.x} ${b.y - 9}v18"/></g>
  </g>
  <g filter="url(#pencil)" fill="#3a3c42" font-family="Hand" font-weight="500" font-size="54" opacity=".92">
    <text x="${a.x - 118}" y="${a.y - 40}">2</text><text x="${b.x + 64}" y="${b.y - 128}">3</text>
    <text x="170" y="1300" font-size="52">all the lines tangent to both:  k = 4 here</text>
    <text x="170" y="1388" font-size="52">move them closer  →  k = ?</text>
  </g>
  </g>
</svg></body></html>`;
}

/** Squared paper, 5 mm, printed in the pale blue such paper is printed in. */
function graphSheet(): string {
  const step = A4.width / 42;  // 5 mm at this scale
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}</style></head><body>
<svg width="${A4.width}" height="${A4.height}" viewBox="0 0 ${A4.width} ${A4.height}"><defs>
  <pattern id="fine" width="${step}" height="${step}" patternUnits="userSpaceOnUse"><path d="M${step} 0H0V${step}" fill="none" stroke="#9cc0d6" stroke-width="1.5"/></pattern>
  <pattern id="bold" width="${step * 2}" height="${step * 2}" patternUnits="userSpaceOnUse"><path d="M${step * 2} 0H0V${step * 2}" fill="none" stroke="#7fa9c4" stroke-width="2.4"/></pattern>
</defs><rect width="100%" height="100%" fill="url(#fine)"/><rect width="100%" height="100%" fill="url(#bold)"/></svg></body></html>`;
}

function card(value: number): string {
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>
body { width: 630px; height: 880px; position: relative; overflow: hidden; color: #1b2a44; }
.frame { position: absolute; inset: 34px; border: 3px solid #1b2a44; border-radius: 18px; }
.big { position: absolute; inset: 0; display: grid; place-items: center; font: 700 430px/1 'CM'; padding-bottom: 30px; }
.corner { position: absolute; font: 700 84px/1 'CM'; }
.a { left: 70px; top: 62px; } .b { right: 70px; bottom: 62px; transform: rotate(180deg); }
</style></head><body><div class="frame"></div><div class="big">${value}</div><div class="corner a">${value}</div><div class="corner b">${value}</div></body></html>`;
}

/** A coin's face as a height map: white stands proud. Rim, beading, a numeral and a legend, softened as a die-struck edge is. */
function coinRelief(): string {
  const beads = Array.from({ length: 72 }, (_, k) => {
    const angle = (k / 72) * Math.PI * 2;
    return `<circle cx="${512 + 432 * Math.cos(angle)}" cy="${512 + 432 * Math.sin(angle)}" r="9"/>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>html,body{margin:0;background:#000}</style></head><body>
<svg width="1024" height="1024" viewBox="0 0 1024 1024"><defs><filter id="soft"><feGaussianBlur stdDeviation="3.2"/></filter>
<path id="arc" d="M 512 512 m -330 0 a 330 330 0 1 1 660 0 a 330 330 0 1 1 -660 0"/></defs>
<rect width="1024" height="1024" fill="#4a4a4a"/>
<g filter="url(#soft)">
  <circle cx="512" cy="512" r="486" fill="none" stroke="#f4f4f4" stroke-width="52"/>
  <g fill="#c9c9c9">${beads}</g>
  <text x="512" y="512" text-anchor="middle" dominant-baseline="central" font-family="CM" font-weight="700" font-size="470" fill="#ededed">1</text>
  <text font-family="CM" font-weight="700" font-size="74" letter-spacing="14" fill="#d6d6d6"><textPath href="#arc" startOffset="2%">ONE UNIT &#183; ONE UNIT &#183; ONE UNIT &#183; ONE UNIT &#183;</textPath></text>
</g></svg></body></html>`;
}

/**
 * The gold stamped into the book's cloth, as a mask across the case laid flat: the back board over the left
 * two fifths, the spine across the middle fifth, the front board over the right two fifths.
 */
function bookStamp(): string {
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>
html, body { margin: 0; background: #000; } body { width: 2048px; height: 1024px; position: relative; overflow: hidden; color: #fff; font-family: 'CM'; }
.front { position: absolute; left: 1229px; top: 0; width: 819px; height: 1024px; }
.front .rule { position: absolute; inset: 62px 70px; border: 5px solid #fff; } .front .rule::after { content: ''; position: absolute; inset: 12px; border: 2px solid #fff; }
.front h1 { position: absolute; left: 0; right: 0; top: 300px; margin: 0; text-align: center; font: 700 74px/1.08 'CM'; letter-spacing: .16em; text-indent: .16em; }
.front p { position: absolute; left: 0; right: 0; top: 566px; margin: 0; text-align: center; font: 400 48px/1 'CM'; letter-spacing: .3em; text-indent: .3em; }
.spine { position: absolute; left: 819px; top: 0; width: 410px; height: 1024px; }
.spine .title { position: absolute; left: 50%; top: 50%; width: 760px; margin-left: -380px; margin-top: -95px; height: 190px; display: grid; place-items: center; transform: rotate(90deg); font: 700 100px/1 'CM'; letter-spacing: .14em; white-space: nowrap; }
.spine i { position: absolute; left: 24px; right: 24px; height: 12px; background: #fff; } .spine i:nth-of-type(1) { top: 70px; } .spine i:nth-of-type(2) { top: 96px; height: 4px; }
.spine i:nth-of-type(3) { bottom: 70px; } .spine i:nth-of-type(4) { bottom: 96px; height: 4px; }
</style></head><body>
<div class="spine"><i></i><i></i><div class="title">PROBLEMS</div><i></i><i></i></div>
<div class="front"><div class="rule"></div><h1>PROBLEMS</h1><p>1959 &#8211; 2026</p></div>
</body></html>`;
}

/** Row and column numbers for the 6 x 6 board, inlaid along two edges of its border. */
function boardNumbers(): string {
  const side = 0.03 * 6 + 0.016 * 2;
  const px = (metres: number) => (metres / side) * 1024;
  const marks = Array.from({ length: 6 }, (_, k) => {
    const along = px(0.016 + 0.03 * (k + 0.5));
    return `<text x="${along}" y="${1024 - px(0.008)}">${k + 1}</text><text x="${px(0.008)}" y="${1024 - along}">${k + 1}</text>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>html,body{margin:0;background:#000}</style></head><body>
<svg width="1024" height="1024" viewBox="0 0 1024 1024"><g fill="#fff" font-family="CM" font-weight="700" font-size="46" text-anchor="middle" dominant-baseline="central">${marks}</g>
<rect x="${px(0.0155)}" y="${px(0.0155)}" width="${px(0.181)}" height="${px(0.181)}" fill="none" stroke="#fff" stroke-width="3"/></svg></body></html>`;
}

/** A dated slip left in the pile, typed. The year sits at the end that hangs out. */
function slip(year: number): string {
  return `<!doctype html><html><head><meta charset="utf-8">${FACES}<style>
body { width: 360px; height: 1100px; position: relative; overflow: hidden; }
b { position: absolute; left: 0; right: 0; bottom: 84px; text-align: center; font: 400 116px/1 'CM Type'; color: #24262b; letter-spacing: .02em; }
i { position: absolute; left: 50px; right: 50px; bottom: 66px; border-top: 3px solid #a23b2a; }
</style></head><body><b>${year}</b><i></i></body></html>`;
}

async function main() {
  const browser = await chromium.launch();
  const tab = await browser.newPage({ viewport: A4, deviceScaleFactor: 1 });
  const print = async (name: string, html: string, width: number, height: number) => {
    await tab.setViewportSize({ width, height });
    await tab.setContent(html, { waitUntil: 'load' });
    await tab.evaluate(() => document.fonts.ready.then(() => undefined));
    await tab.screenshot({ path: resolve(out, name) });
    console.log(name);
  };
  // Fonts referenced by file URL only load into a page that is itself a file: give the tab one to stand on.
  await tab.goto(file('package.json'));
  await print('sheet-lamp.png', examSheet(), A4.width, A4.height);
  await print('sheet-cover.png', coverSheet(), A4.width, A4.height);
  await print('sheet-scratch.png', scratchSheet(), A4.width, A4.height);
  await print('sheet-circles.png', circlesSheet(), A4.width, A4.height);
  await print('sheet-graph.png', graphSheet(), A4.width, A4.height);
  for (let value = 1; value <= 6; value += 1) await print(`card-${value}.png`, card(value), 630, 880);
  await print('coin-relief.png', coinRelief(), 1024, 1024);
  await print('book-stamp.png', bookStamp(), 2048, 1024);
  await print('board-numbers.png', boardNumbers(), 1024, 1024);
  for (const year of [1959, 1970, 1980, 1990, 2000, 2010, 2020]) await print(`slip-${year}.png`, slip(year), 360, 1100);
  await browser.close();
}

void main();

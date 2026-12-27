// dist의 모든 쪽을 파일 하나로 묶는다. 서버 없이 열어 보거나 보여 줄 때 쓴다.
// 글꼴은 preview-fonts/의 subset(g, p4, p6.woff2)이 있으면 넣고, 없으면 기기 글꼴로 보인다.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../src/build.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// REAL_DATA가 있으면 그 파일의 값으로 만든다. 파일 모양은 .cache/latest.json의 data와 같다.
const real = process.env.REAL_DATA && JSON.parse(await readFile(process.env.REAL_DATA, 'utf8'));
const { pages } = await build({ env: { SITE_URL: '' }, loaded: real && { data: real, sample: false, stale: null } });
const read = (p) => readFile(join(ROOT, p), 'utf8');
const id = (path) => decodeURIComponent(path).replace(/\.html$/, '').replaceAll('/', '-');

const templates = Object.entries(pages).map(([path, html]) => {
  const notice = html.match(/<p class="notice"[\s\S]*?<\/p>/)?.[0] ?? '';
  const main = html.match(/<main id="main">([\s\S]*?)<\/main>/)[1];
  const title = html.match(/<title>(.*?)<\/title>/)[1];
  return `<template id="page-${id(path)}" data-title="${title}">${notice}<main id="main">${link(main, path)}</main></template>`;
});
function link(html, path) {
  return html.replace(/href="([^"#:]+\.html)(#[\w-]+)?"/g, (_, ref, at) => `href="#${id(normalize(join(dirname(path), ref)))}"${at ? ` data-at="${at.slice(1)}"` : ''}`);
}

const home = pages['index.html'];
const shell = home.slice(home.indexOf('<div class="ruler">'), home.indexOf('<main id="main">')).replace(/<p class="notice"[\s\S]*?<\/p>/, '');
const footer = home.slice(home.indexOf('<footer>'), home.indexOf('</footer>') + 9);
const strip = (js) => js.replace(/^import .*$/gm, '').replace(/^export /gm, '');
const scripts = [await read('src/hand.mjs'), await read('public/smear.js'), await read('public/app.js')].map(strip).join('\n').replace(/\ninitPage\(\);\s*$/, '\n');
const faces = await Promise.all([['g', 'Gasoek One', 400], ['p4', 'IBM Plex Sans KR', 400], ['p6', 'IBM Plex Sans KR', 600]].map(async ([f, family, weight]) => {
  const b = await readFile(join(ROOT, 'preview-fonts', `${f}.woff2`)).catch(() => null);
  return b ? `@font-face{font-family:'${family}';font-weight:${weight};src:url(data:font/woff2;base64,${b.toString('base64')}) format('woff2')}` : '';
}));

const out = `<!DOCTYPE html>
<html lang="ko" data-hand="left"><head><meta charset="utf-8">
<title>그거, 왼손도 돼요?</title>
<meta name="claude:search" content="AI가 추천한 마우스, 주방칼, 통기타, 드라이버, 릴, 펜을 왼손으로 쓸 수 있는지 보여 주는 웹 서비스의 시제품. 초록 재단판과 눈금자 모양이고, 손을 고르면 화면이 뒤집힌다. ${real ? '추천 횟수와 답변은 GenRank.com의 값이다.' : '추천 횟수와 답변은 예시 데이터다.'}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>${faces.join('')}
${await read('public/style.css')}</style></head><body>
${link(shell, 'index.html')}<div id="view"></div>
${link(footer, 'index.html')}
${templates.join('\n')}
<script type="module">
${scripts}
let jump = null;
addEventListener('click', (e) => { jump = e.target.closest?.('a')?.dataset.at ?? null; });
function show() {
  const page = document.getElementById('page-' + (decodeURIComponent(location.hash.slice(1)) || 'index'));
  if (!page && location.hash) return;
  document.getElementById('view').replaceChildren(page.content.cloneNode(true));
  document.title = page.dataset.title;
  scrollTo(0, 0);
  initPage();
  if (jump) document.getElementById(jump)?.scrollIntoView();
  jump = null;
}
addEventListener('hashchange', show);
show();
</script></body></html>
`;
await mkdir(join(ROOT, 'preview'), { recursive: true });
await writeFile(join(ROOT, 'preview/index.html'), out);
console.log(`preview/index.html ${(out.length / 1024).toFixed(0)}KB`);

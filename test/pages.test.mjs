import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, normalize } from 'node:path';
import { JSDOM } from 'jsdom';
import { build } from '../src/build.mjs';
import { createClient } from '../src/genrank-client.mjs';

const quiet = { log: () => {} };
const tmp = async (t) => { const d = await mkdtemp(join(tmpdir(), 'lh-')); t.after(() => rm(d, { recursive: true, force: true })); return d; };

test('예시 데이터로 만든 모든 쪽', async (t) => {
  const out = await tmp(t);
  const { pages } = await build({ env: {}, out, ...quiet });
  for (const [path, html] of Object.entries(pages)) {
    const { document } = new JSDOM(html).window;
    assert.ok(document.title && document.querySelector('meta[name=description]').content, path);
    assert.equal(document.querySelectorAll('h1').length, 1, path);
    if (['checked.html', 'about.html'].includes(path)) assert.equal(document.querySelector('.notice'), null, `${path}: 실제 내용이라 예시 표시가 없다`);
    else assert.match(document.querySelector('.notice').textContent, /예시 데이터/, path);
    assert.equal(document.querySelector('meta[name=robots]').content, 'noindex', path);
    assert.ok(!document.body.textContent.includes('출처: GenRank.com'), `${path}: 지어낸 값에 출처를 달지 않는다`);
    assert.ok(!/undefined|NaN|\[object/.test(document.body.textContent), path);
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
    assert.equal(new Set(ids).size, ids.length, `${path}: 같은 id`);
    for (const el of document.querySelectorAll('a[href], link[href], script[src]')) {
      const ref = el.getAttribute('href') ?? el.getAttribute('src');
      if (/^(https?:|#)/.test(ref)) continue;
      const file = join(out, normalize(join(dirname(path), decodeURIComponent(ref.split('#')[0]))));
      assert.ok((await stat(file)).isFile(), `${path} -> ${ref}`);
    }
  }
});

const live = () => {
  const E = [{ id: '1', slug: 'razer-deathadder-v3-pro', name: 'Razer DeathAdder V3 Pro' }, { id: '2', slug: 'lift', name: 'Lift' }, { id: '3', slug: 'x', name: '<b>이상한 이름</b>' }];
  return createClient({ apiKey: 'grk_secret', minGapMs: 0, fetchImpl: async (url) => {
    const week = '2026-12-27';
    const body = url.pathname.endsWith('/runs') ? { runs: [{ week_start: week, status: 'completed', scope: 'national', language: 'ko' }] }
      : url.pathname.endsWith('/history') ? { entities: E, points: E.map((e, i) => ({ week_start: week, entity_id: e.id, model_id: null, mentioned: true, rank: i + 1 })) }
        : { week_start: week, entities: E, models: [{ model_id: 'm', name: 'AI 하나' }], responses: [{ model_id: 'm', status: 'ok', response_text: '<script>alert(1)</script> 왼손용도 있습니다.' }], cells_4w: { cells: [] } };
    return new Response(JSON.stringify(body));
  } });
};

test('실제 응답 모양이면 출처, 측정 주, 원래 순위가 나온다', async (t) => {
  const out = await tmp(t); const cacheDir = await tmp(t);
  const { pages } = await build({ env: { SITE_URL: 'https://example.com/app/', REPO_URL: 'https://github.com/a/b' }, out, cacheDir, client: live(), ...quiet });
  const { document } = new JSDOM(pages['t/mouse.html']).window;
  const text = document.body.textContent;
  assert.match(text, /출처: GenRank\.com, 2026년 12월 27일 시작 주 측정/);
  assert.equal(document.querySelector('.verdict h2').textContent, '왼손용이 있는 첫 번째는 2위예요');
  assert.deepEqual([...document.querySelectorAll('.ranks .place')].map((e) => e.textContent), ['1위', '2위', '3위']);
  assert.ok(document.querySelector('a[href="https://www.genrank.com/ko-kr/q/keyboards-mice-gaming-ko"]'));
  assert.equal(document.querySelector('.notice'), null);
  assert.equal(document.querySelector('meta[name=robots]'), null);
  assert.equal(document.querySelector('link[rel=canonical]').href, 'https://example.com/app/t/mouse.html');
  assert.equal(document.querySelectorAll('.quotes script, .ranks b').length, 0, '받은 글자를 그대로 태그로 쓰지 않는다');
  assert.ok(pages['b/mouse-lift.html'].includes('https://www.genrank.com/ko-kr/e/lift'));
  assert.ok(pages['b/mouse-x.html'].includes('github.com/a/b/issues/new'));
  for (const [p, html] of Object.entries(pages)) assert.ok(!html.includes('grk_secret'), p);
  assert.match(await readFile(join(out, 'sitemap.xml'), 'utf8'), /app\/t\/knife\.html/);
});

test('화면 조작: 손 바꾸기, 엄지로 긋기, 문장 복사', async (t) => {
  const out = await tmp(t);
  const { pages } = await build({ env: {}, out, ...quiet });
  const run = async (html) => {
    const dom = new JSDOM(html, { url: 'https://example.com/', pretendToBeVisual: true });
    const w = dom.window; let copied = null;
    w.HTMLCanvasElement.prototype.getContext = () => null;
    const saved = {};
    const set = { window: w, document: w.document, localStorage: w.localStorage, location: w.location, navigator: { clipboard: { writeText: async (s) => { copied = s; } } } };
    for (const [k, v] of Object.entries(set)) { saved[k] = Object.getOwnPropertyDescriptor(globalThis, k); Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); }
    await import(`${join(out, 'app.js')}?${Math.random()}`);
    return { w, d: w.document, copied: () => copied, restore() { for (const [k, v] of Object.entries(saved)) { if (v) Object.defineProperty(globalThis, k, v); else delete globalThis[k]; } } };
  };
  await import('node:fs/promises').then((fs) => fs.writeFile(join(out, 'package.json'), '{"type":"module"}'));

  let s = await run(pages['index.html']);
  s.d.querySelector('[data-set-hand=right]').click();
  assert.equal(s.d.documentElement.dataset.hand, 'right');
  assert.equal(s.w.localStorage.getItem('hand'), 'right');
  const pad = s.d.querySelector('#swipe-pad');
  const fire = (type, x, y) => { const e = new s.w.MouseEvent(type, { clientX: x, clientY: y, bubbles: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); pad.dispatchEvent(e); };
  for (let i = 0; i <= 20; i += 1) { const a = ((80 - i * 2.75) * Math.PI) / 180; fire(i ? 'pointermove' : 'pointerdown', 20 + 240 * Math.cos(a), 300 - 240 * Math.sin(a)); }
  fire('pointerup', 0, 0);
  assert.equal(s.d.documentElement.dataset.hand, 'left');
  assert.match(s.d.querySelector('#swipe-result').textContent, /왼손이시네요/);
  s.restore();

  s = await run(pages['t/mouse.html']);
  s.d.querySelector('[data-copy]').click();
  await new Promise((r) => setTimeout(r, 10));
  assert.match(s.copied(), /^예시 마우스 D 왼손용 있나요/);
  assert.match(s.d.querySelector('#action-result').textContent, /복사했어요/);
  s.restore();
});

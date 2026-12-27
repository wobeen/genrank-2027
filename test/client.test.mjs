import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '../src/genrank-client.mjs';
import { completedWeeks, loadLive } from '../src/load.mjs';
import { THINGS } from '../src/things.mjs';

const reply = (body, { status = 200, headers = {} } = {}) => new Response(JSON.stringify(body), { status, headers });
const quick = { apiKey: 'grk_test', minGapMs: 0, sleep: async () => {} };

test('키는 헤더로만 보내고 주소에는 넣지 않는다', async () => {
  let seen;
  const c = createClient({ ...quick, fetchImpl: async (url, init) => { seen = { url: String(url), auth: init.headers.Authorization }; return reply({ runs: [] }); } });
  await c.results('가-slug', '2026-12-27');
  assert.equal(seen.auth, 'Bearer grk_test');
  assert.ok(!seen.url.includes('grk_test'));
  assert.equal(seen.url, 'https://www.genrank.com/api/v2/questions/%EA%B0%80-slug/results?language=ko&week=2026-12-27');
  assert.throws(() => createClient({}), { code: 'NO_KEY' });
});

test('분당 한도에 걸리면 알려 준 시간만큼 쉬고 한 번 더 부른다', async () => {
  const waits = []; let n = 0;
  const c = createClient({ ...quick, sleep: async (ms) => waits.push(ms), fetchImpl: async () => (n++ ? reply({ runs: [] }) : reply({ error: 'x', code: 'RATE_LIMITED' }, { status: 429, headers: { 'retry-after': '7' } })) });
  await c.runs();
  assert.equal(n, 2); assert.ok(waits.includes(7000));
});

test('하루 한도와 잘못된 키는 다시 부르지 않는다', async () => {
  for (const [status, code] of [[429, 'QUOTA_EXCEEDED'], [401, 'UNAUTHORIZED']]) {
    let n = 0;
    const c = createClient({ ...quick, fetchImpl: async () => { n += 1; return reply({ error: 'x', code }, { status }); } });
    await assert.rejects(c.runs(), { code }); assert.equal(n, 1);
  }
});

test('부르는 간격을 지킨다', async () => {
  const waits = [];
  const c = createClient({ apiKey: 'k', minGapMs: 2200, sleep: async (ms) => waits.push(ms), fetchImpl: async () => reply({}) });
  await c.runs(); await c.runs();
  assert.equal(waits.length, 1); assert.ok(waits[0] > 2000);
});

test('끝난 전국 한국어 측정 주만 고른다', () => {
  const r = (week_start, over = {}) => ({ week_start, status: 'completed', scope: 'national', language: 'ko', ...over });
  assert.deepEqual(completedWeeks({ runs: [r('2026-12-27', { status: 'running' }), r('2026-12-20'), r('2026-12-13', { language: null }), r('2026-12-20', { language: 'en' }), r('2026-12-06', { scope: 'regional' })] }), ['2026-12-13', '2026-12-20']);
});

function fakeApi(state) {
  return createClient({ ...quick, fetchImpl: async (url) => {
    state.calls.push(url.pathname);
    if (state.down) return reply({ error: 'x', code: 'UNAUTHORIZED' }, { status: 401 });
    if (url.pathname.endsWith('/runs')) return reply({ runs: state.weeks.map((w) => ({ week_start: w, status: 'completed', scope: 'national', language: 'ko' })) });
    if (state.break && url.pathname.includes(state.break)) return reply({ error: 'x', code: 'INTERNAL_ERROR' }, { status: 500 });
    if (url.pathname.endsWith('/history')) return reply({ entities: [], points: [] });
    if (url.searchParams.get('week') === state.missing) return reply({ error: 'x', code: 'WEEK_NOT_MEASURED' }, { status: 404 });
    return reply({ week_start: url.searchParams.get('week'), responses: [], entities: [] });
  } });
}

test('저장해 두고, 새 주만 다시 받고, 막히면 지난 값을 쓴다', async (t) => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'lh-')); t.after(() => rm(cacheDir, { recursive: true }));
  const state = { calls: [], weeks: ['2026-12-13', '2026-12-20'], missing: '2026-12-13' };
  const run = () => { state.calls = []; return loadLive({ client: fakeApi(state), things: THINGS, cacheDir, log: () => {} }); };

  const first = await run();
  assert.equal(first.stale, null);
  assert.equal(first.data.mouse.results.length, 1, '측정하지 않은 주는 건너뛴다');
  assert.equal(state.calls.length, 1 + THINGS.length * 3);

  await run();
  assert.equal(state.calls.length, 1, '같은 주면 목록만 확인한다');

  state.weeks.push('2026-12-27'); state.break = 'pens-everyday'; state.missing = null;
  const partial = await run();
  assert.deepEqual(partial.stale, { week: '2026-12-20' });
  assert.equal(partial.data.pen.results.at(-1).week_start, '2026-12-20', '못 받은 것은 지난 값');
  assert.equal(partial.data.mouse.results.at(-1).week_start, '2026-12-27');

  state.down = true;
  assert.deepEqual((await run()).stale, { week: '2026-12-20' });
});

test('저장한 값도 없는데 막히면 이유를 알리고 멈춘다', async (t) => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'lh-')); t.after(() => rm(cacheDir, { recursive: true }));
  await assert.rejects(loadLive({ client: fakeApi({ calls: [], down: true }), things: THINGS, cacheDir, log: () => {} }), { code: 'UNAUTHORIZED' });
});

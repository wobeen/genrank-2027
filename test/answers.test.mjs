import test from 'node:test';
import assert from 'node:assert/strict';
import { buildThing, countLeft, countMentions, findFact, leftQuote, mentionsLeft, verdict } from '../src/answers.mjs';
import { thingBySlug } from '../src/things.mjs';

test('왼손잡이를 위한 말만 세고 쓰는 방법 설명은 세지 않는다', () => {
  for (const s of ['왼손잡이라면 피하세요', '왼손용 모델이 있습니다', '좌타 전용 시타채', '레프티 기타', 'left-handed version', 'A lefty can use it']) assert.ok(mentionsLeft(s), s);
  for (const s of ['왼손으로 줄을 누르고 오른손으로 칩니다', '양손으로 드세요', 'leftover', '', null]) assert.ok(!mentionsLeft(s), String(s));
});

test('인용은 왼손을 말한 문장만 짧게 꺼낸다', () => {
  assert.equal(leftQuote('가격이 쌉니다. **왼손용**은 주문해야 합니다. 배송은 빠릅니다.'), '왼손용은 주문해야 합니다.');
  const long = leftQuote(`${'가'.repeat(200)} 왼손용 ${'나'.repeat(200)}`);
  assert.ok(long.length <= 112 && long.includes('왼손용'));
  assert.equal(leftQuote('좋습니다.'), null);
});

test('빈 답과 실패한 답은 전체 수에 넣지 않는다', () => {
  const r = [{ responses: [{ status: 'ok', response_text: '왼손용 있음' }, { status: 'empty', response_text: '' }, { status: 'failed', response_text: null }, { status: 'ok', response_text: '좋음' }] }];
  assert.deepEqual(countLeft(r), { total: 2, left: 1 });
});

const E = (n) => ({ id: `e${n}`, slug: `s-${n}`, name: `물건 ${n}` });
const cell = (n, mentions, mean_rank = 1, model_id = 'm') => ({ entity_id: `e${n}`, model_id, trials: 4, mentions, mean_rank });
const result = (cells = [], n = 3) => ({ week_start: '2026-12-27', entities: Array.from({ length: n }, (_, i) => E(i + 1)), responses: [], models: [], cells_4w: { cells } });

test('AI마다 센 언급을 더하고, 같으면 답에서 앞에 나온 것을 먼저 둔다', () => {
  const got = countMentions(result([cell(1, 1, 5), cell(1, 1, 3, 'n'), cell(3, 3), cell(2, 2, 2), cell(9, 4)]));
  assert.equal(got.answers, 8, 'AI 2곳이 4번씩 답했다');
  assert.deepEqual(got.items.map((e) => [e.id, e.mentions]), [['e3', 3], ['e2', 2], ['e1', 2]]);
  assert.deepEqual(countMentions(result([cell(1, 0, null)])).items, [], '한 번도 안 나온 것은 뺀다');
  assert.deepEqual(countMentions(null), { answers: 0, items: [] });
});

test('손 정보는 같은 물건 종류에서 이름이나 slug가 같을 때만 붙인다', () => {
  const facts = [{ thing: 'mouse', names: ['Logitech Lift', 'Lift'], hand: 'version' }];
  assert.equal(findFact(facts, 'mouse', { slug: 'x', name: 'logitech  lift' })?.hand, 'version');
  assert.equal(findFact(facts, 'mouse', { slug: 'x', name: 'Lift 2' }), null);
  assert.equal(findFact(facts, 'knife', { slug: 'x', name: 'Lift' }), null);
});

const thing = thingBySlug('mouse');
const make = (hands, limit) => buildThing({
  thing, limit, results: [result(hands.map((_, i) => cell(i + 1, 4, i + 1)), hands.length)],
  facts: hands.flatMap((hand, i) => (hand ? [{ thing: 'mouse', names: [`물건 ${i + 1}`], hand }] : [])),
});

test('판정 문장', () => {
  const head = (...hands) => verdict(make(hands)).head;
  assert.equal(head('both', 'right'), '가장 많이 추천한 것은 왼손으로 써도 돼요');
  assert.equal(head('version', 'right'), '가장 많이 추천한 것은 왼손용도 있어요');
  assert.equal(head('right', 'right', 'version'), '세 번째로 많이 추천한 것은 왼손용도 있어요');
  assert.equal(head('right', 'partial'), '두 번째로 많이 추천한 것은 옆 버튼이 불편해요');
  assert.equal(head('right', 'right', 'right'), '3개 모두 왼손에 맞지 않아요');
  assert.match(verdict(make(['right', 'both'])).body, /많이 추천한 1개는 왼손으로 쓰기 어려워요/);
  assert.match(verdict(make([null, 'both'])).body, /많이 추천한 1개는 왼손에 맞지 않거나 확인하지 못했어요/);
  assert.match(verdict(make([null, null, 'right'])).body, /3개 가운데 2개/);
  assert.match(verdict(make(['partial', 'right', 'both'])).body, /버튼까지 맞는 것은 물건 3부터 있어요/);
  assert.match(verdict(make(['partial'])).body, /이 목록에 없어요/);
  assert.equal(verdict(buildThing({ thing, results: [], facts: [] })).head, '아직 받아 온 추천이 없어요');
});

test('질문에 섞인 키보드는 목록에서 빼고 뺐다고 적는다', () => {
  const t = make(['other', 'right', 'other', null, 'both', 'other'], 3);
  assert.deepEqual(t.list.map((e) => [e.place, e.name]), [[1, '물건 2'], [2, '물건 4'], [3, '물건 5']]);
  assert.deepEqual(t.skipped, ['물건 1', '물건 3']);
  const more = buildThing({ thing, results: [result([cell(1, 1)])], facts: [{ thing: 'mouse', names: ['물건 1'], hand: 'right' }, { thing: 'mouse', names: ['다른 물건'], hand: 'version' }] });
  assert.match(verdict(more).body, /이 목록 밖에서는 다른 물건 왼손용을 찾았어요/);
});

test('왼손을 말한 문장은 최근 주부터 모으고 어느 주인지 적는다', () => {
  const w = (week_start, response_text) => ({ ...result(), week_start, models: [{ model_id: 'm', name: 'AI' }], responses: [{ model_id: 'm', status: 'ok', response_text }] });
  const t = buildThing({ thing, facts: [], results: [w('2026-12-20', '- 왼손용도 있습니다.'), w('2026-12-27', '왼손잡이에게 좋습니다.')] });
  assert.deepEqual(t.quotes.map((q) => [q.week, q.text]), [['2026-12-27', '왼손잡이에게 좋습니다.'], ['2026-12-20', '왼손용도 있습니다.']]);
});

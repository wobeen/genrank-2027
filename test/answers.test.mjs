import test from 'node:test';
import assert from 'node:assert/strict';
import { buildThing, countLeft, findFact, leftQuote, mentionsLeft, rankEntities, verdict } from '../src/answers.mjs';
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
const result = (over = {}) => ({ week_start: '2026-12-27', entities: [E(1), E(2), E(3)], responses: [], models: [], cells_4w: { cells: [] }, ...over });
const history = (points) => ({ entities: [E(1), E(2), E(3)], points });
const P = (n, rank, over = {}) => ({ week_start: '2026-12-27', entity_id: `e${n}`, model_id: null, mentioned: true, rank, ...over });

test('순위는 이번 주, 전체 AI 기준 값만 쓰고 고치지 않는다', () => {
  const got = rankEntities(result(), history([P(2, 1), P(1, 4), P(3, 1, { week_start: '2026-12-20' }), P(3, 2, { model_id: 'm' })]));
  assert.equal(got.basis, 'rank');
  assert.deepEqual(got.items.map((e) => [e.id, e.rank]), [['e2', 1], ['e1', 4]]);
});

test('순위가 없으면 언급이 많은 순서로 두고 순위라고 하지 않는다', () => {
  const cells = [{ entity_id: 'e1', mentions: 1 }, { entity_id: 'e3', mentions: 3 }, { entity_id: 'e1', mentions: 1 }, { entity_id: 'e2', mentions: 0 }];
  const got = rankEntities(result({ cells_4w: { cells } }), null);
  assert.equal(got.basis, 'mentions');
  assert.deepEqual(got.items.map((e) => [e.id, e.rank]), [['e3', null], ['e1', null]]);
});

test('손 정보는 같은 물건 종류에서 이름이나 slug가 같을 때만 붙인다', () => {
  const facts = [{ thing: 'mouse', names: ['Logitech Lift', 'Lift'], hand: 'version' }];
  assert.equal(findFact(facts, 'mouse', { slug: 'x', name: 'logitech  lift' })?.hand, 'version');
  assert.equal(findFact(facts, 'mouse', { slug: 'x', name: 'Lift 2' }), null);
  assert.equal(findFact(facts, 'knife', { slug: 'x', name: 'Lift' }), null);
});

const thing = thingBySlug('mouse');
const make = (hands, points = hands.map((_, i) => P(i + 1, i + 1))) => buildThing({
  thing, results: [result()], history: history(points),
  facts: hands.flatMap((hand, i) => (hand ? [{ thing: 'mouse', names: [`물건 ${i + 1}`], hand }] : [])),
});

test('판정 문장', () => {
  assert.equal(verdict(make(['both', 'right', 'right'])).head, '1위를 왼손으로 써도 돼요');
  assert.equal(verdict(make(['version', 'right'])).head, '1위는 왼손용도 있어요');
  assert.equal(verdict(make(['right', 'right', 'version'])).head, '왼손용이 있는 첫 번째는 3위예요');
  assert.equal(verdict(make(['right', 'right', 'both'])).head, '왼손으로 쓸 첫 번째는 3위예요');
  assert.match(verdict(make(['right', null, 'version'])).body, /확인하지 못했어요/);
  assert.equal(verdict(make([null, 'both'])).head, '왼손에 맞는다고 확인한 첫 번째는 2위예요');
  assert.equal(verdict(make(['right', 'right', 'right'])).head, '3개 모두 왼손에 맞지 않아요');
  assert.match(verdict(make([null, null, 'right'])).body, /3개 가운데 2개/);
  assert.equal(verdict(buildThing({ thing, results: [], history: null, facts: [] })).head, '아직 받아 온 추천이 없어요');
});

test('질문에 섞인 키보드는 순위를 그대로 두고 판정에서만 뺀다', () => {
  const t = make(['other', 'right', 'partial']);
  assert.deepEqual(t.list.map((e) => e.place), [1, 2, 3]);
  assert.equal(verdict(t).head, '3위는 옆 버튼만 불편해요');
  assert.match(verdict(t).body, /이 목록에 없어요/);
  const more = buildThing({ thing, results: [result()], history: history([P(1, 1)]), facts: [{ thing: 'mouse', names: ['물건 1'], hand: 'right' }, { thing: 'mouse', names: ['다른 물건'], hand: 'version' }] });
  assert.match(verdict(more).body, /이 목록 밖에서는 다른 물건 왼손용을 찾았어요/);
  assert.match(verdict(make(['partial', 'right', 'both'])).body, /버튼까지 맞는 첫 번째는 물건 3, 3위/);
  assert.equal(verdict(make(['other', 'version'])).head, '2위는 왼손용도 있어요');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { findFact } from '../src/answers.mjs';
import { THINGS, thingBySlug } from '../src/things.mjs';

const facts = JSON.parse(await readFile(new URL('../data/hand-facts.json', import.meta.url), 'utf8'));

test('확인한 물건마다 근거가 있고 이름이 겹치지 않는다', () => {
  const seen = new Set();
  for (const f of facts) {
    const thing = thingBySlug(f.thing);
    assert.ok(thing, f.thing);
    assert.ok(f.hand === 'unknown' || thing.labels[f.hand], `${f.names[0]}: ${f.hand}`);
    assert.ok(f.note, f.names[0]);
    if (f.hand !== 'other') {
      assert.match(f.source, /^https:\/\//, f.names[0]);
      assert.ok(f.sourceName && /^\d{4}-\d\d-\d\d$/.test(f.checked), f.names[0]);
    }
    const mine = new Set(f.names.map((n) => `${f.thing}/${n.toLowerCase().replace(/[\s\-_·.,()'"]/g, '')}`));
    for (const n of mine) { assert.ok(!seen.has(n), n); seen.add(n); }
  }
  assert.equal(new Set(facts.map((f) => f.thing)).size, THINGS.length);
});

test('GenRank.com에 실제로 적힌 이름과 맞는다', () => {
  const cases = [
    ['mouse', 'Logitech G Pro X Superlight 2', 'partial'], ['mouse', 'Logitech G Pro X Superlight 2 DEX', 'right'], ['mouse', 'Wooting 80HE', 'other'], ['mouse', '레이저 헌츠맨 V3 프로', 'other'], ['knife', '카이 슌', 'version'], ['driver', '트랙맨', 'other'],
    ['knife', '슌', 'version'], ['knife', '즈윌링', 'both'], ['guitar', '콜트 AD880CE', 'version'], ['guitar', 'Yamaha F310', 'unknown'], ['driver', '핑 (PING) G430 MAX', 'version'],
    ['reel', '다이와 레가리스 LT', 'switch'], ['reel', '다이와 레가리스 LT (25년형)', undefined], ['pen', '유니볼 제트스트림 (Uni-ball Jetstream) 0.7mm', 'both'],
  ];
  for (const [thing, name, hand] of cases) assert.equal(findFact(facts, thing, { slug: '-', name })?.hand, hand, name);
});

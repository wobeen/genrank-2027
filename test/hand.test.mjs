import test from 'node:test';
import assert from 'node:assert/strict';
import { guessHand } from '../src/hand.mjs';
import { createSmear, palmBox } from '../public/smear.js';

const arc = (cx, cy, r, from, to, noise = 0) => Array.from({ length: 24 }, (_, i) => {
  const a = ((from + (to - from) * (i / 23)) * Math.PI) / 180;
  return { x: cx + r * Math.cos(a) + noise * Math.sin(i * 7), y: cy - r * Math.sin(a) + noise * Math.cos(i * 5) };
});

test('축이 왼쪽 아래면 왼손, 오른쪽 아래면 오른손', () => {
  assert.equal(guessHand(arc(20, 300, 240, 80, 25)), 'left');
  assert.equal(guessHand(arc(20, 300, 240, 25, 80)), 'left', '긋는 방향과 상관없다');
  assert.equal(guessHand(arc(370, 300, 240, 100, 155)), 'right');
  assert.equal(guessHand(arc(20, 300, 240, 80, 25, 2)), 'left', '조금 떨려도 된다');
});

test('짧거나 곧거나 애매하면 모른다고 한다', () => {
  assert.equal(guessHand([]), null);
  assert.equal(guessHand(arc(20, 300, 30, 80, 25)), null);
  assert.equal(guessHand(Array.from({ length: 20 }, (_, i) => ({ x: i * 12, y: 100 + i * 0.01 }))), null);
  assert.equal(guessHand(arc(200, 300, 240, 120, 60)), null);
  assert.equal(guessHand(arc(200, -100, 240, 280, 330)), null);
});

test('손날은 왼손이면 쓴 글자 쪽, 오른손이면 빈 쪽에 온다', () => {
  const p = { x: 200, y: 100 };
  const l = palmBox(p, 'left'); const r = palmBox(p, 'right');
  assert.ok(l.x + l.w < p.x); assert.ok(r.x > p.x);
});

test('오른손으로 쓰면 손날이 쓴 글자 위로 오지 않고, 왼손이면 온다', () => {
  const run = (hand) => {
    const ctx = new Proxy({ canvas: { width: 360, height: 240 } }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } });
    const s = createSmear(ctx, { width: () => 360, height: () => 240, hand: () => hand });
    const over = [];
    s.start({ x: 40, y: 100 });
    for (let x = 44; x <= 240; x += 4) { s.move({ x, y: 100 }); const b = palmBox(s.palm, hand); over.push(b.x < x && b.x + b.w > 40); }
    return over.filter(Boolean).length;
  };
  assert.equal(run('right'), 0);
  assert.ok(run('left') > 20);
});

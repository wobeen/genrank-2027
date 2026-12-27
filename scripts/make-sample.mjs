// 예시 데이터 만들기. 응답 모양은 GenRank.com API v2 문서의 필드를 따르고, 값은 모두 지어냈다.
import { mkdir, writeFile } from 'node:fs/promises';
import { THINGS } from '../src/things.mjs';

const OUT = new URL('../data/sample/', import.meta.url);
const WEEKS = ['2026-12-06', '2026-12-13', '2026-12-20'];
const MODELS = Array.from({ length: 6 }, (_, i) => ({
  model_id: `sample/ai-${i + 1}`, name: `예시 AI ${i + 1}`, provider: 'sample', weight: [0.25, 0.23, 0.19, 0.16, 0.09, 0.08][i], web_search: true, collection: 'api',
}));
// 물건마다 1위부터의 손 정보. null은 확인 전.
const HANDS = {
  mouse: ['right', 'right', null, 'version', 'right', 'both', null, 'right'],
  knife: ['both', 'right', 'both', null, 'right', 'both', 'version'],
  guitar: ['right', 'version', null, 'right', null, 'version', 'right'],
  driver: ['version', 'version', 'right', null, 'version', 'right'],
  reel: ['switch', 'switch', null, 'right', 'switch', null],
  pen: ['right', null, 'both', 'right', 'both', 'right', null],
};
const NOTES = {
  version: '왼손용 모델이 따로 나온다고 가정한 예시예요.', both: '어느 손으로 써도 같다고 가정한 예시예요.',
  switch: '손잡이를 반대쪽에 옮겨 달 수 있다고 가정한 예시예요.', right: '오른손에 맞춰 만들었다고 가정한 예시예요.',
};
const LEFT_LINES = {
  mouse: { week: 2, model: 3, text: '왼손잡이라면 오른손용 인체공학 모델은 피하고 좌우가 같은 모양을 고르는 편이 좋습니다.' },
  guitar: { week: 1, model: 0, text: '왼손잡이용은 따로 주문해야 하는 경우가 많습니다.' },
  driver: { week: 2, model: 1, text: '왼손용은 선택할 수 있는 로프트가 적을 수 있습니다.' },
};
const LETTER = 'ABCDEFGH';

await mkdir(OUT, { recursive: true });
const facts = [];
for (const [ti, thing] of THINGS.entries()) {
  const hands = HANDS[thing.slug];
  const entities = hands.map((_, i) => ({ id: `sample-${thing.slug}-${i + 1}`, slug: `sample-${thing.slug}-${LETTER[i].toLowerCase()}`, name: `예시 ${thing.name} ${LETTER[i]}` }));
  hands.forEach((hand, i) => { if (hand) facts.push({ thing: thing.slug, names: [entities[i].name], hand, note: NOTES[hand] }); });

  const results = WEEKS.map((week, wi) => {
    const responses = MODELS.map((m, mi) => {
      if ((ti + wi + mi) % 17 === 16) return { model_id: m.model_id, measured_at: `${week}T03:00:00Z`, week_start: week, route: 'batch', search_location: null, response_text: '', entities: [], citations: [], status: 'empty' };
      const picks = entities.filter((_, i) => i === mi % 3 || (i + mi + wi) % 3 === 0).slice(0, 4);
      const extra = LEFT_LINES[thing.slug];
      const text = [`${thing.questionText.replace(/\?$/, '')}에 대한 예시 답변입니다.`, ...picks.map((e, i) => `${i + 1}. ${e.name}: 가격과 성능이 고릅니다.`), extra?.week === wi && extra.model === mi ? extra.text : '예산과 쓰는 곳을 알려 주시면 더 좁혀 드리겠습니다.'].join('\n');
      return {
        model_id: m.model_id, measured_at: `${week}T03:00:00Z`, week_start: week, route: 'batch', search_location: null, response_text: text,
        entities: picks.map((e, i) => ({ ...e, rank: i + 1, role: 'answer' })), citations: [], status: 'ok',
      };
    });
    const cells = entities.flatMap((e) => MODELS.map((m) => {
      const hits = responses.filter((r) => r.model_id === m.model_id).flatMap((r) => r.entities).filter((x) => x.id === e.id);
      return { model_id: m.model_id, trials: 1, mentions: hits.length, mean_rank: hits[0]?.rank ?? null, cited: null, entity_id: e.id };
    }));
    return {
      question: { id: `sample-q-${thing.slug}`, slug: thing.question, text: thing.questionText, status: 'active', replaced_by: null, region_id: null, intent: 'best', topic: null, categories: [] },
      week_start: week, methodology_version: 'sample', models: MODELS, responses, cells_4w: { from_week: WEEKS[0], to_week: week, cells }, entities, meta: { sample: true },
    };
  });
  const history = {
    meta: { sample: true }, question: { slug: thing.question, status: 'active' }, entities,
    points: entities.map((e, i) => ({ week_start: WEEKS.at(-1), entity_id: e.id, model_id: null, mentioned: true, rank: i + 1 })),
  };
  await writeFile(new URL(`${thing.slug}.json`, OUT), `${JSON.stringify({ results, history }, null, 1)}\n`);
}
await writeFile(new URL('hand-facts.json', OUT), `${JSON.stringify(facts, null, 1)}\n`);
console.log(`예시 데이터 ${THINGS.length}개를 만들었습니다.`);

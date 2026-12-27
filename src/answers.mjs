// API 응답을 화면에 쓸 값으로 바꾼다. 나온 횟수는 받은 그대로 두고 손 정보만 옆에 붙인다.
const LEFT = /왼손\s?잡이|왼손\s?용|왼손\s?전용|왼손\s?모델|왼손\s?버전|왼손으로도|좌타|좌수\s?용|레프티|left[-\s]?hand(?:ed)?|\bleft(?:y|ies)\b/i;

const norm = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s\-_·.,()'"]/g, '');

export function mentionsLeft(text) {
  return LEFT.test(text ?? '');
}

// 왼손을 말한 문장 하나만 짧게 꺼낸다.
export function leftQuote(text, max = 110) {
  const sentence = String(text ?? '').split(/(?<=[.!?。])\s+|\n+/).find((s) => LEFT.test(s));
  if (!sentence) return null;
  const clean = sentence.replace(/[*#>`]/g, '').replace(/^\s*[-•]\s*/, '').trim();
  if (clean.length <= max) return clean;
  const at = clean.search(LEFT);
  const start = Math.max(0, Math.min(at - 30, clean.length - max));
  return `${start ? '…' : ''}${clean.slice(start, start + max)}${start + max < clean.length ? '…' : ''}`;
}

export function countLeft(results) {
  const answers = results.flatMap((r) => (r.responses ?? []).filter((x) => x.status === 'ok'));
  return { total: answers.length, left: answers.filter((a) => mentionsLeft(a.response_text)).length };
}

export function findFact(facts, thingSlug, entity) {
  return facts.find((f) => f.thing === thingSlug
    && (f.slugs?.includes(entity.slug) || f.names.some((n) => norm(n) === norm(entity.name)))) ?? null;
}

// API에는 AI 전체를 합친 질문별 순위 항목이 없다. 최근 4주 답 가운데 몇 편에 나왔는지를 세고, 같으면 답 안에서 앞에 나온 것을 먼저 둔다.
export function countMentions(result) {
  const names = new Map((result?.entities ?? []).map((e) => [e.id, e]));
  const seen = new Map();
  const trials = new Map();
  for (const c of result?.cells_4w?.cells ?? []) {
    trials.set(c.model_id, c.trials ?? 0);
    if (!c.mentions || !names.has(c.entity_id)) continue;
    const got = seen.get(c.entity_id) ?? { mentions: 0, ranks: 0 };
    seen.set(c.entity_id, { mentions: got.mentions + c.mentions, ranks: got.ranks + (c.mean_rank ?? 99) * c.mentions });
  }
  return {
    answers: [...trials.values()].reduce((a, b) => a + b, 0),
    items: [...seen].map(([id, v]) => ({ ...names.get(id), mentions: v.mentions, meanRank: v.ranks / v.mentions }))
      .toSorted((a, b) => b.mentions - a.mentions || a.meanRank - b.meanRank),
  };
}

// partial은 몸통은 맞지만 버튼 같은 일부가 오른손용인 것, other는 질문에 섞여 나온 다른 종류의 물건이다.
const USABLE = new Set(['version', 'both', 'switch', 'partial']);

export function buildThing({ thing, results, facts, limit = 10 }) {
  const latest = results.at(-1) ?? null;
  const { answers, items } = countMentions(latest);
  const list = [];
  const skipped = [];
  for (const e of items) {
    if (list.length === limit) break;
    const fact = findFact(facts, thing.slug, e);
    if (fact?.hand === 'other') skipped.push(e.name);
    else list.push({ ...e, place: list.length + 1, hand: fact?.hand ?? 'unknown', fact });
  }
  const first = list.find((e) => USABLE.has(e.hand)) ?? null;
  const full = list.some((e) => USABLE.has(e.hand) && e.hand !== 'partial');
  const outside = full ? null : facts.find((f) => f.thing === thing.slug && f.hand === 'version')?.names[0] ?? null;
  const quotes = results.toReversed().flatMap((week) => (week.responses ?? []).flatMap((r) => {
    const text = r.status === 'ok' ? leftQuote(r.response_text) : null;
    if (!text) return [];
    return [{ text, week: week.week_start, model: week.models?.find((m) => m.model_id === r.model_id)?.name ?? r.model_id }];
  }));
  return {
    thing, list, skipped, answers, first, outside, quotes,
    week: latest?.week_start ?? null,
    weeks: results.length,
    allWeeks: countLeft(results),
  };
}

const NTH = ['', '가장', '두 번째로', '세 번째로', '네 번째로', '다섯 번째로', '여섯 번째로', '일곱 번째로', '여덟 번째로', '아홉 번째로', '열 번째로'];
const nth = (e) => `${NTH[e.place] ?? `${e.place}번째로`} 많이 추천한 것`;

export function verdict({ thing, list, first, outside }) {
  if (!list.length) return { head: '아직 받아 온 추천이 없어요', body: '다음 측정이 끝나면 다시 가져와요.' };
  const tip = outside ? ` 이 목록 밖에서는 ${outside} 왼손용을 찾았어요.` : '';
  if (!first) {
    const unknown = list.filter((e) => e.hand === 'unknown').length;
    return unknown
      ? { head: '왼손으로 되는 것을 아직 못 찾았어요', body: `${list.length}개 가운데 ${unknown}개는 확인하지 못했어요. 아래 문장으로 가게에 물어보세요.${tip}` }
      : { head: `${list.length}개 모두 왼손에 맞지 않아요`, body: `아래 문장으로 다른 모델이 있는지 물어보세요.${tip}` };
  }
  const how = thing.labels[first.hand];
  if (first.hand === 'partial') {
    const full = list.find((e) => USABLE.has(e.hand) && e.hand !== 'partial');
    return {
      head: `${nth(first)}은 옆 버튼이 불편해요`,
      body: `${first.name}: ${how}. 옆 버튼은 엄지가 닿지 않는 쪽에 있어요.${full ? ` 버튼까지 맞는 것은 ${full.name}부터 있어요.` : ` 버튼까지 맞는 것은 이 목록에 없어요.${tip}`}`,
    };
  }
  const before = list.slice(0, first.place - 1);
  const unsure = before.some((e) => e.hand === 'unknown');
  const rest = before.length ? ` 그보다 많이 추천한 ${before.length}개는 ${unsure ? '왼손에 맞지 않거나 확인하지 못했어요' : '왼손으로 쓰기 어려워요'}.` : '';
  return {
    head: first.hand === 'version' ? `${nth(first)}은 왼손용도 있어요` : `${nth(first)}은 왼손으로 써도 돼요`,
    body: `${first.name}: ${how}.${rest}`,
  };
}

export function askLine(thing, e) {
  if (!e) return `왼손으로 쓸 수 있는 ${thing.name} 있나요?`;
  if (e.hand === 'version') return `${e.name} 왼손용 있나요? 재고와 가격을 알려 주세요.`;
  if (e.hand === 'partial') return `${e.name}, 왼손으로 쥐어 볼 수 있나요? 옆 버튼을 왼손으로 누르기 괜찮은지 궁금해요.`;
  if (e.hand === 'switch') return `${e.name}, 손잡이를 반대쪽에 옮겨 달 수 있나요?`;
  if (thing.slug === 'pen') return `${e.name}, 왼손으로 써도 잘 안 번지나요?`;
  return `${e.name}, 왼손으로 써도 괜찮은가요? 왼손용이 따로 있으면 재고도 알려 주세요.`;
}

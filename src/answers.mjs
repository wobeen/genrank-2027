// API 응답을 화면에 쓸 값으로 바꾼다. 순위는 받은 그대로 두고 손 정보만 옆에 붙인다.
const LEFT = /왼손\s?잡이|왼손\s?용|왼손\s?전용|왼손\s?모델|왼손\s?버전|왼손으로도|좌타|좌수\s?용|레프티|left[-\s]?hand(?:ed)?|\bleft(?:y|ies)\b/i;

const norm = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[\s\-_·.,()'"]/g, '');

export function mentionsLeft(text) {
  return LEFT.test(text ?? '');
}

// 왼손을 말한 문장 하나만 짧게 꺼낸다.
export function leftQuote(text, max = 110) {
  const sentence = String(text ?? '').split(/(?<=[.!?。])\s+|\n+/).find((s) => LEFT.test(s));
  if (!sentence) return null;
  const clean = sentence.replace(/[*#>`]/g, '').trim();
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

// 최신 주의 질문 순위. 순위가 없으면 언급이 많은 순서로 두고 그 사실을 표시한다.
export function rankEntities(result, history) {
  const names = new Map([...(result?.entities ?? []), ...(history?.entities ?? [])].map((e) => [e.id, e]));
  const week = result?.week_start;
  const points = (history?.points ?? []).filter((p) => p.model_id === null && p.week_start === week && p.rank);
  if (points.length) {
    return {
      basis: 'rank',
      items: points.toSorted((a, b) => a.rank - b.rank)
        .filter((p) => names.has(p.entity_id))
        .map((p) => ({ ...names.get(p.entity_id), rank: p.rank })),
    };
  }
  const mentions = new Map();
  for (const c of result?.cells_4w?.cells ?? []) {
    mentions.set(c.entity_id, (mentions.get(c.entity_id) ?? 0) + c.mentions);
  }
  return {
    basis: 'mentions',
    items: [...mentions].filter(([id, n]) => n > 0 && names.has(id))
      .toSorted((a, b) => b[1] - a[1])
      .map(([id, n]) => ({ ...names.get(id), rank: null, mentions: n })),
  };
}

// partial은 몸통은 맞지만 버튼 같은 일부가 오른손용인 것, other는 질문에 섞여 나온 다른 종류의 물건이다.
const USABLE = new Set(['version', 'both', 'switch', 'partial']);

export function buildThing({ thing, results, history, facts, limit = 10 }) {
  const latest = results.at(-1) ?? null;
  const { basis, items } = rankEntities(latest, history);
  const list = items.slice(0, limit).map((e, i) => {
    const fact = findFact(facts, thing.slug, e);
    return { ...e, place: e.rank ?? i + 1, hand: fact?.hand ?? 'unknown', fact };
  });
  const first = list.find((e) => USABLE.has(e.hand)) ?? null;
  const full = list.some((e) => USABLE.has(e.hand) && e.hand !== 'partial');
  const outside = full ? null : facts.find((f) => f.thing === thing.slug && f.hand === 'version')?.names[0] ?? null;
  const quotes = (latest?.responses ?? []).flatMap((r) => {
    const text = r.status === 'ok' ? leftQuote(r.response_text) : null;
    if (!text) return [];
    return [{ text, model: latest.models?.find((m) => m.model_id === r.model_id)?.name ?? r.model_id }];
  });
  return {
    thing, basis, list, first, outside, quotes,
    week: latest?.week_start ?? null,
    weeks: results.length,
    thisWeek: countLeft(latest ? [latest] : []),
    allWeeks: countLeft(results),
  };
}

export function verdict({ thing, list: all, first, basis, outside }) {
  const list = all.filter((e) => e.hand !== 'other');
  if (!list.length) return { head: '아직 받아 온 추천이 없어요', body: '다음 측정이 끝나면 다시 가져와요.' };
  const tip = outside ? ` 이 목록 밖에서는 ${outside} 왼손용을 찾았어요.` : '';
  const at = (e) => `${e.place}번째`;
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
      head: `${basis === 'rank' ? `${first.place}위` : at(first)}는 옆 버튼만 불편해요`,
      body: `${first.name}: ${how}. 옆 버튼은 엄지가 닿지 않는 쪽에 있어요.${full ? ` 버튼까지 맞는 첫 번째는 ${full.name}, ${basis === 'rank' ? `${full.place}위` : at(full)}예요.` : ` 버튼까지 맞는 것은 이 목록에 없어요.${tip}`}`,
    };
  }
  const place = basis === 'rank' ? `${first.place}위` : at(first);
  const before = list.slice(0, list.indexOf(first));
  const unsure = before.some((e) => e.hand === 'unknown');
  const own = first.hand === 'version';
  let head = own ? `${place}는 왼손용도 있어요` : `${place}를 왼손으로 써도 돼요`;
  if (before.length && unsure) head = `왼손에 맞는다고 확인한 첫 번째는 ${place}예요`;
  else if (before.length) head = own ? `왼손용이 있는 첫 번째는 ${place}예요` : `왼손으로 쓸 첫 번째는 ${place}예요`;
  const rest = before.length ? ` 그 앞의 ${before.length}개는 ${unsure ? '왼손에 맞지 않거나 확인하지 못했어요' : '왼손으로 쓰기 어려워요'}.` : '';
  return { head, body: `${first.name}: ${how}.${rest}` };
}

export function askLine(thing, e) {
  if (!e) return `왼손으로 쓸 수 있는 ${thing.name} 있나요?`;
  if (e.hand === 'version') return `${e.name} 왼손용 있나요? 재고와 가격을 알려 주세요.`;
  if (e.hand === 'partial') return `${e.name}, 왼손으로 쥐어 볼 수 있나요? 옆 버튼을 왼손으로 누르기 괜찮은지 궁금해요.`;
  if (e.hand === 'switch') return `${e.name}, 손잡이를 반대쪽에 옮겨 달 수 있나요?`;
  if (thing.slug === 'pen') return `${e.name}, 왼손으로 써도 잘 안 번지나요?`;
  return `${e.name}, 왼손으로 써도 괜찮은가요? 왼손용이 따로 있으면 재고도 알려 주세요.`;
}

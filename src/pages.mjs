import { THINGS } from './things.mjs';
import { drawing } from './drawings.mjs';
import { askLine, verdict } from './answers.mjs';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const GENRANK = 'https://www.genrank.com/ko-kr';
const questionUrl = (slug) => `${GENRANK}/q/${encodeURIComponent(slug)}`;
const entityUrl = (slug) => `${GENRANK}/e/${encodeURIComponent(slug)}`;
export const entityPath = (thing, e) => `b/${thing.slug}-${encodeURIComponent(e.slug)}.html`;

const HAND_CLASS = { version: 'ok', both: 'ok', switch: 'ok', partial: 'ok', right: 'no', unknown: 'ask', other: 'ask' };
const handLabel = (thing, hand) => (hand === 'unknown' ? '확인 전이에요' : thing.labels[hand]);

export function weekText(week) {
  if (!week) return '측정 전';
  const [y, m, d] = week.split('-').map(Number);
  return `${y}년 ${m}월 ${d}일 시작 주`;
}

// 데이터 바로 옆에 붙는 출처. 예시 데이터일 때는 출처로 적지 않는다.
function source(ctx, week, slug) {
  if (ctx.sample) return `<p class="source">예시 데이터예요. 실제 값을 연결하면 여기에 출처와 측정 주가 나와요.</p>`;
  return `<p class="source">출처: <a href="${questionUrl(slug)}">GenRank.com</a>, ${weekText(week)} 측정</p>`;
}

function ruler() {
  const ticks = [];
  for (let mm = 0; mm <= 300; mm += 1) {
    const h = mm % 10 === 0 ? 14 : mm % 5 === 0 ? 10 : 6;
    ticks.push(`M${mm * 4 + 8} 0v${h}`);
  }
  const nums = Array.from({ length: 31 }, (_, i) => `<text x="${i * 40 + 11}" y="26">${i}</text>`).join('');
  const svg = (cls, body) => `<svg class="ruler-svg ${cls}" width="1216" height="30" viewBox="0 0 1216 30" aria-hidden="true">${body}</svg>`;
  const right = `<path d="${ticks.join('')}"/>${nums}`;
  const left = `<g transform="translate(1216 0) scale(-1 1)"><path d="${ticks.join('')}"/></g>${Array.from({ length: 31 }, (_, i) => `<text x="${1216 - i * 40 - 11}" y="26" text-anchor="end">${i}</text>`).join('')}`;
  return `<div class="ruler">${svg('for-right', right)}${svg('for-left', left)}</div>`;
}

function layout(ctx, { path, title, description, og, body, depth = 0, fixed = false }) {
  const root = '../'.repeat(depth) || './';
  const abs = (p) => (ctx.siteUrl ? `${ctx.siteUrl.replace(/\/$/, '')}/${p}` : `${root}${p}`);
  const banner = fixed ? '' : ctx.sample
    ? '<p class="notice" role="note"><b>예시 데이터로 그린 화면이에요.</b> 상표, 추천 횟수, 답변은 모두 지어낸 값이에요.</p>'
    : ctx.stale
      ? `<p class="notice" role="status"><b>이번 주 값을 아직 못 받아 왔어요.</b> ${weekText(ctx.stale.week)} 값을 보여 드려요.</p>`
      : '';
  return `<!doctype html>
<html lang="ko" data-hand="left">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${ctx.sample ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(abs(path))}">`}
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(abs(`og/${og}.png`))}">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#14503f">
<link rel="icon" href="${root}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}fonts/fonts.css?v=${ctx.version}">
<link rel="stylesheet" href="${root}style.css?v=${ctx.version}">
<script>try{document.documentElement.dataset.hand=localStorage.getItem('hand')||'left'}catch{}</script>
</head>
<body>
<a class="skip" href="#main">본문으로 가기</a>
${ruler()}
${banner}
<header class="top">
  <a class="home" href="${root}index.html">그거, 왼손도 돼요?</a>
  <div class="hands" role="group" aria-label="쓰는 손">
    <button type="button" data-set-hand="left">왼손</button><button type="button" data-set-hand="right">오른손</button>
  </div>
</header>
<main id="main">
${body}
</main>
<footer>
  <p>많이 추천했다고 해서 품질이 좋거나 많이 팔린다는 뜻은 아니에요. 추천한 횟수는 받은 그대로 두고 손 정보만 옆에 적었어요.</p>
  <p><a href="${root}checked.html">손 방향을 확인한 물건</a> <a href="${root}about.html">어떻게 확인하나요</a></p>
  ${ctx.sample ? '' : `<p>출처: <a href="${GENRANK}">GenRank.com</a></p>`}
</footer>
<script type="module" src="${root}app.js?v=${ctx.version}"></script>
</body>
</html>
`;
}

// 첫 화면 목록에 쓰는 한 줄. 추천한 물건 가운데 몇 개가 되는지 센다.
function tally(t) {
  const n = (...hands) => t.list.filter((e) => hands.includes(e.hand)).length;
  if (!t.list.length) return '아직 받아 온 추천이 없어요';
  const ok = n('version', 'both', 'switch');
  const half = n('partial');
  const open = n('unknown');
  const main = ok ? ok === t.list.length ? `${ok}개 모두 왼손도 돼요` : `${t.list.length}개 중 ${ok}개는 왼손도 돼요` : half ? `${t.list.length}개 중 ${half}개는 옆 버튼만 불편해요` : `${t.list.length}개 중 왼손 되는 것을 못 찾았어요`;
  return `${main}${open ? `. 확인 전 ${open}개` : ''}`;
}

export function homePage(ctx, things) {
  const total = things.reduce((s, t) => s + t.allWeeks.total, 0);
  const left = things.reduce((s, t) => s + t.allWeeks.left, 0);
  const weeks = Math.max(0, ...things.map((t) => t.weeks));
  const most = things.toSorted((a, b) => b.allWeeks.left - a.allWeeks.left)[0];
  const except = left > 1 && most.allWeeks.left * 2 > left
    ? `<p>그중 ${most.allWeeks.left}번은 ${most.thing.name}이었어요. 나머지 ${things.length - 1}가지는 ${(total - most.allWeeks.total).toLocaleString('ko')}번 가운데 ${left - most.allWeeks.left}번이에요.</p>` : '';
  const rows = things.map((t) => {
    return `<li><a href="t/${t.thing.slug}.html">${drawing(t.thing.slug, { mini: true })}<span class="row-text"><b>${t.thing.name}</b><span>${esc(tally(t))}</span></span></a></li>`;
  }).join('\n');
  return layout(ctx, {
    path: '', og: 'home',
    title: '그거, 왼손도 돼요? 왼손잡이가 사기 전에 확인하는 곳',
    description: 'AI가 추천한 마우스, 주방칼, 통기타, 드라이버를 왼손으로 쓸 수 있는지 하나씩 적어 드려요.',
    body: `
<section class="hero">
  <h1>그거,<br>왼손도<br>돼요?</h1>
  <p class="lead">AI가 추천한 물건을 왼손으로 쓸 수 있는지, 사기 전에 알려 드려요.</p>
</section>
<section class="swipe" aria-labelledby="swipe-title">
  <h2 id="swipe-title">폰을 한 손에 쥐고 엄지로 쓱 그어 보세요</h2>
  <canvas id="swipe-pad" aria-hidden="true"></canvas>
  <p id="swipe-result" role="status">그은 모양을 보고 화면을 그 손에 맞춰요.</p>
</section>
<section aria-labelledby="pick-title">
  <h2 id="pick-title">무엇을 사려고 하세요?</h2>
  <ul class="things">${rows}</ul>
</section>
<section class="found" aria-labelledby="found-title">
  <h2 id="found-title">AI가 왼손을 먼저 말한 적은</h2>
  <p class="tally"><b>${total.toLocaleString('ko')}</b>번 답하는 동안 <b class="hot">${left.toLocaleString('ko')}</b>번</p>
  <p>${weeks}주 동안 물건 ${things.length}가지를 추천한 답을 모두 읽고 셌어요. 왼손잡이는 묻기 전까지 듣기 어려운 이야기예요.</p>
  ${except}
  ${ctx.sample ? '<p class="source">예시 데이터로 센 숫자예요.</p>' : `<p class="source">출처: <a href="${GENRANK}">GenRank.com</a>, ${weekText(things[0]?.week)}까지</p>`}
</section>
<section class="try" aria-labelledby="try-title">
  <h2 id="try-title">오른손잡이라면 한 줄만 써 보세요</h2>
  <p>왼손으로 쓸 때 글씨가 왜 번지는지 화면에서 겪어 볼 수 있어요.</p>
  <a class="go" href="t/pen.html#smear">왼손으로 써 보기</a>
</section>`,
  });
}

function rankRow(ctx, thing, e) {
  return `<li class="${HAND_CLASS[e.hand]}">
    <span class="place">${e.mentions}편</span>
    <span class="what"><a href="../${entityPath(thing, e)}">${esc(e.name)}</a><span class="state">${esc(handLabel(thing, e.hand))}</span></span>
  </li>`;
}

export function thingPage(ctx, t) {
  const { thing } = t;
  const v = verdict(t);
  const target = t.first ?? t.list[0];
  const ask = askLine(thing, target);
  const quotes = t.quotes.length
    ? `<ul class="quotes">${t.quotes.map((q) => `<li><q>${esc(q.text)}</q><cite>${esc(q.model)}, ${weekText(q.week)}</cite></li>`).join('')}</ul>`
    : '<p>사기 전에 직접 물어봐야 알 수 있어요.</p>';
  const smear = thing.slug === 'pen' ? `
<section id="smear" class="smear" aria-labelledby="smear-title">
  <h2 id="smear-title">한 줄 써 보세요</h2>
  <p>왼쪽에서 오른쪽으로 천천히 써 보세요. 위에서 고른 손의 손날이 글자를 따라가요.</p>
  <div class="paper"><canvas id="smear-pad" aria-label="글씨를 써 보는 종이"></canvas><i id="palm" hidden></i></div>
  <div class="actions"><button type="button" id="smear-clear">다시 쓰기</button><button type="button" id="smear-swap">손 바꾸기</button></div>
  <p id="smear-result" role="status"></p>
</section>` : '';
  return layout(ctx, {
    path: `t/${thing.slug}.html`, og: thing.slug, depth: 1,
    title: `${thing.name}, 왼손도 돼요? ${v.head}`,
    description: `“${thing.questionText}”에 AI가 추천한 ${thing.name}마다 왼손으로 쓸 수 있는지 적었어요. ${v.body}`,
    body: `
<section class="thing-head">
  <h1>${thing.name}, 왼손도 돼요?</h1>
  <figure>${drawing(thing.slug, { title: `${thing.name}에서 왼손이 걸리는 곳` })}
    <figcaption><ol>${thing.points.map((p) => `<li>${p}</li>`).join('')}</ol></figcaption></figure>
  <p>${thing.why}</p>
</section>
<section class="sheet verdict" aria-labelledby="v-title">
  <h2 id="v-title">${esc(v.head)}</h2>
  <p>${esc(v.body)}</p>
</section>
<section class="sheet" aria-labelledby="r-title">
  <h2 id="r-title">AI에게 “${esc(thing.questionText)}”라고 물으면</h2>
  ${t.list.length ? `<ol class="ranks">${t.list.map((e) => rankRow(ctx, thing, e)).join('')}</ol>` : '<p class="none">이번 주 추천을 아직 받지 못했어요.</p>'}
  ${t.list.length ? `<p class="source">최근 ${t.weeks}주 동안 AI가 답한 ${t.answers}편 가운데 몇 편에 나왔는지 세어 많은 순서로 적었어요.${t.skipped.length ? ` 함께 나온 ${thing.others} ${t.skipped.length}개는 뺐어요.` : ''}</p>` : ''}
  ${source(ctx, t.week, thing.question)}
</section>
<section class="sheet" aria-labelledby="q-title">
  <h2 id="q-title">${t.allWeeks.left || !t.allWeeks.total ? `최근 답 ${t.allWeeks.total}편 가운데 ${t.allWeeks.left}편이 왼손을 말했어요` : `최근 답 ${t.allWeeks.total}편 모두 왼손 이야기가 없어요`}</h2>
  ${quotes}
  ${source(ctx, t.week, thing.question)}
</section>
${smear}
<section class="next" aria-labelledby="n-title">
  <h2 id="n-title">가게에 이렇게 물어보세요</h2>
  <p class="ask" id="ask">${esc(ask)}</p>
  <div class="actions"><button type="button" class="main" data-copy="#ask">문장 복사</button><button type="button" data-share>친구에게 보내기</button></div>
  <p id="action-result" role="status"></p>
  <h3>직접 볼 수 있다면</h3>
  <ul class="checks">${thing.store.map((s) => `<li>${s}</li>`).join('')}</ul>
</section>
<nav class="others" aria-label="다른 물건">${THINGS.filter((x) => x.slug !== thing.slug).map((x) => `<a href="${x.slug}.html">${x.name}</a>`).join('')}</nav>`,
  });
}

export function entityPage(ctx, t, e) {
  const { thing } = t;
  const label = handLabel(thing, e.hand);
  const report = ctx.repoUrl && `${ctx.repoUrl.replace(/\/$/, '')}/issues/new?title=${encodeURIComponent(`[손 방향] ${e.name}`)}`;
  return layout(ctx, {
    path: entityPath(thing, e), og: thing.slug, depth: 1,
    title: `${e.name}, 왼손도 돼요? ${label}`,
    description: `AI가 추천한 ${thing.name} ${e.name}. ${label}. ${e.fact?.note ?? '아직 만든 곳의 설명을 확인하지 못했어요.'}`,
    body: `
<section class="thing-head small">
  <p class="crumb"><a href="../t/${thing.slug}.html">${thing.name}</a></p>
  <h1>${esc(e.name)}</h1>
</section>
<section class="sheet verdict"><h2>${esc(label)}</h2>
  <p>${esc(e.fact?.note ?? '만든 곳의 설명에서 어느 손용인지 아직 확인하지 못했어요. 사기 전에 물어보세요.')}</p>
  ${e.fact?.source ? `<p class="source">확인한 곳: <a href="${esc(e.fact.source)}">${esc(e.fact.sourceName)}</a>, ${esc(e.fact.checked)}</p>` : ''}
  ${!e.fact && report ? `<p><a class="go" href="${esc(report)}">아는 것을 알려 주기</a></p>` : ''}
</section>
<section class="sheet"><h2>“${esc(thing.questionText)}” 답 ${t.answers}편 가운데 ${e.mentions}편에 나왔어요</h2>
  ${ctx.sample ? source(ctx) : `<p class="source">출처: <a href="${entityUrl(e.slug)}">GenRank.com</a>, ${weekText(t.week)} 측정</p>`}
</section>
<section class="next"><h2>가게에 이렇게 물어보세요</h2>
  <p class="ask" id="ask">${esc(askLine(thing, e))}</p>
  <div class="actions"><button type="button" class="main" data-copy="#ask">문장 복사</button><button type="button" data-share>친구에게 보내기</button></div>
  <p id="action-result" role="status"></p>
</section>`,
  });
}

export function checkedPage(ctx, facts) {
  const groups = THINGS.map((thing) => ({ thing, items: facts.filter((f) => f.thing === thing.slug && f.source) })).filter((g) => g.items.length);
  return layout(ctx, {
    path: 'checked.html', og: 'home', fixed: true,
    title: '손 방향을 확인한 물건 | 그거, 왼손도 돼요?',
    description: '제품 설명과 후기를 읽고 왼손으로 쓸 수 있는지 적은 목록이에요.',
    body: `<section class="thing-head small"><h1>손 방향을 확인한 물건</h1><p>실제 물건의 제품 설명과 후기를 읽고 적었어요. AI가 추천했는지와 상관없는 목록이에요. 파는 모델은 바뀔 수 있으니 사기 전에 가게에 확인하세요.</p></section>
${groups.map(({ thing, items }) => `<section class="sheet"><h2>${thing.name}</h2><ul class="facts">${items.map((f) => `<li class="${HAND_CLASS[f.hand]}"><b>${esc(f.names[0])}</b><span class="state">${esc(handLabel(thing, f.hand))}</span><p>${esc(f.note)}</p><p class="source"><a href="${esc(f.source)}">${esc(f.sourceName)}</a>, ${esc(f.checked)} 확인</p></li>`).join('')}</ul></section>`).join('\n')}`,
  });
}

export function aboutPage(ctx) {
  return layout(ctx, {
    path: 'about.html', og: 'home', fixed: true,
    title: '어떻게 확인하나요 | 그거, 왼손도 돼요?',
    description: '추천 횟수와 답변은 GenRank.com에서, 손 방향은 제품 설명과 후기에서 확인해요.',
    body: `<section class="thing-head small"><h1>어떻게 확인하나요</h1></section>
<section class="sheet prose">
  <h2>추천 횟수와 답변</h2><p>GenRank.com은 매주 AI 서비스 6곳에 같은 질문을 해요. 최근 4주 답을 받아 와서 물건마다 몇 편에 나왔는지 적어요. 편수가 같으면 답 안에서 앞에 나온 것을 먼저 적어요.</p>
  <h2>왼손을 말한 답</h2><p>답변 전문에서 왼손잡이, 왼손용, 좌타, 레프티 같은 말을 찾아 세요. “왼손으로 줄을 누른다”처럼 쓰는 방법을 설명한 문장은 세지 않아요.</p>
  <h2>손 방향</h2><p>만든 곳의 제품 설명을 먼저 읽고, 없으면 파는 곳의 설명과 써 본 사람의 후기를 읽어요. 물건마다 읽은 곳을 적고, 못 찾으면 확인 전이라고 적어요.</p>
  <h2>왼손잡이는 얼마나 되나요</h2><p>한국인 1,933명을 조사한 2004년 논문에서 왼손잡이는 5.6%, 양손잡이는 7.6%였어요. 이 둘을 더한 256명 가운데 61.3%가 오른손잡이에 맞춘 물건을 쓰다 다친 적이 있다고 답했어요.</p>
  <p class="source"><a href="https://koreascience.kr/article/JAKO200410103401579.pdf">정화식·정형식, 주손 조사와 인간공학적 분석(2004)</a></p>
</section>`,
  });
}

// 데이터 가져오기: 키가 있으면 GenRank.com, 없으면 예시 데이터.
// 받은 답은 주마다 .cache에 저장해 두고 새 주가 측정됐을 때만 다시 부른다.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const readJson = (file) => readFile(file, 'utf8').then(JSON.parse);
const tryJson = (file) => readJson(file).catch(() => null);

export async function loadSample(dir, things) {
  const data = {};
  for (const t of things) data[t.slug] = await readJson(join(dir, `${t.slug}.json`));
  return { data, facts: await readJson(join(dir, 'hand-facts.json')), sample: true, stale: null };
}

export function completedWeeks(runs) {
  return [...new Set((runs?.runs ?? [])
    .filter((r) => r.status === 'completed' && r.scope === 'national' && (r.language === 'ko' || r.language === null))
    .map((r) => r.week_start))].toSorted();
}

export async function loadLive({ client, things, cacheDir, weeksBack = 4, log = console.log }) {
  await mkdir(cacheDir, { recursive: true });
  const file = (name) => join(cacheDir, `${name}.json`);
  const latestFile = file('latest');
  const previous = await tryJson(latestFile);

  let weeks;
  try {
    weeks = completedWeeks(await client.runs()).slice(-weeksBack);
    if (!weeks.length) throw new Error('측정이 끝난 주가 없습니다.');
  } catch (err) {
    if (!previous) throw err;
    log(`새 주를 확인하지 못해 저장해 둔 값을 씁니다: ${err.message}`);
    return { data: previous.data, sample: false, stale: { week: previous.week } };
  }

  const week = weeks.at(-1);
  if (previous?.week === week && things.every((t) => previous.data[t.slug])) {
    log(`${week} 주는 이미 받아 두었습니다.`);
    return { data: previous.data, sample: false, stale: null };
  }

  const data = {};
  let failed = false;
  for (const t of things) {
    try {
      const results = [];
      for (const w of weeks) {
        const name = `${t.question}@${w}`;
        let got = await tryJson(file(name));
        if (!got) {
          try {
            got = await client.results(t.question, w);
            await writeFile(file(name), JSON.stringify(got));
          } catch (err) {
            if (err.code !== 'WEEK_NOT_MEASURED') throw err;
          }
        }
        if (got) results.push(got);
      }
      const history = await client.history(t.question, 1).catch((err) => {
        if (err.code === 'NOT_FOUND' || err.code === 'WEEK_NOT_MEASURED') return null;
        throw err;
      });
      data[t.slug] = { results, history };
    } catch (err) {
      failed = true;
      log(`${t.name}: ${err.code ?? ''} ${err.message}`);
      data[t.slug] = previous?.data[t.slug] ?? { results: [], history: null };
    }
  }
  if (!failed) await writeFile(latestFile, JSON.stringify({ week, data }));
  return { data, sample: false, stale: failed && previous ? { week: previous.week } : null };
}

import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from './genrank-client.mjs';
import { loadLive, loadSample } from './load.mjs';
import { THINGS } from './things.mjs';
import { buildThing, leftQuote, verdict } from './answers.mjs';
import { aboutPage, checkedPage, entityPage, entityPath, homePage, thingPage } from './pages.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

export async function build({ env = process.env, out = join(ROOT, 'dist'), log = console.log, client, cacheDir = join(ROOT, '.cache') } = {}) {
  const realFacts = JSON.parse(await readFile(join(ROOT, 'data/hand-facts.json'), 'utf8'));
  const live = client || env.GENRANK_API_KEY;
  const loaded = live
    ? { facts: realFacts, ...await loadLive({ client: client ?? createClient({ apiKey: env.GENRANK_API_KEY }), things: THINGS, cacheDir, log }) }
    : await loadSample(join(ROOT, 'data/sample'), THINGS);

  const ctx = { sample: loaded.sample, stale: loaded.stale, siteUrl: env.SITE_URL || '', repoUrl: env.REPO_URL || '' };
  const things = THINGS.map((thing) => buildThing({ thing, facts: loaded.facts, ...loaded.data[thing.slug] }));

  await rm(out, { recursive: true, force: true });
  await mkdir(join(out, 't'), { recursive: true });
  await mkdir(join(out, 'b'), { recursive: true });
  await cp(join(ROOT, 'public'), out, { recursive: true });
  await cp(join(ROOT, 'src/hand.mjs'), join(out, 'hand.js'));

  const pages = { 'index.html': homePage(ctx, things), 'checked.html': checkedPage(ctx, realFacts), 'about.html': aboutPage(ctx) };
  for (const t of things) {
    pages[`t/${t.thing.slug}.html`] = thingPage(ctx, t);
    for (const e of t.list) pages[decodeURIComponent(entityPath(t.thing, e))] = entityPage(ctx, t, e);
  }
  for (const [path, html] of Object.entries(pages)) await writeFile(join(out, path), html);

  if (!ctx.sample && ctx.siteUrl) {
    const base = ctx.siteUrl.replace(/\/$/, '');
    const urls = Object.keys(pages).map((p) => `<url><loc>${base}/${p === 'index.html' ? '' : encodeURI(p)}</loc></url>`).join('');
    await writeFile(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
    await writeFile(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
  }
  log(`${Object.keys(pages).length}쪽을 만들었습니다 (${ctx.sample ? '예시 데이터' : `GenRank.com ${things[0].week}`}).`);
  if (!ctx.sample) {
    for (const t of things) {
      const open = t.list.filter((e) => !e.fact).map((e) => `${e.name} (${e.slug})`);
      log(`${t.thing.name}: 왼손을 말한 답 ${t.allWeeks.left}/${t.allWeeks.total}, 손 방향 확인 전 ${open.length ? open.join(', ') : '없음'}`);
      log(`  ${t.basis === 'rank' ? '순위' : '언급순'}: ${t.list.map((e) => `${e.place} ${e.name} [${e.hand}]`).join(' / ')}`);
      log(`  판정: ${verdict(t).head}`);
      for (const r of loaded.data[t.thing.slug].results) {
        for (const x of r.responses ?? []) {
          const quote = x.status === 'ok' && leftQuote(x.response_text);
          if (quote) log(`  ${r.week_start} ${r.models?.find((m) => m.model_id === x.model_id)?.name ?? x.model_id}: ${quote}`);
        }
      }
    }
  }
  return { ctx, things, pages };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await build().catch((err) => { console.error(`만들지 못했습니다: ${err.message}`); process.exitCode = 1; });
}

// GenRank.com 읽기 API v2 호출. 키는 서버(빌드 과정)에서만 쓰고 화면에는 내보내지 않는다.
const BASE = 'https://www.genrank.com/api/v2';

export class GenRankError extends Error {
  constructor(message, { status = 0, code = 'NETWORK', retryAfter = 0 } = {}) {
    super(message);
    this.name = 'GenRankError';
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export function createClient({
  apiKey,
  fetchImpl = fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  minGapMs = 2200, // 분당 30건 한도 안에 머무는 간격
  timeoutMs = 20000,
  maxRetryWaitS = 90,
} = {}) {
  if (!apiKey) throw new GenRankError('GENRANK_API_KEY가 없습니다.', { code: 'NO_KEY' });
  let lastCall = 0;
  let calls = 0;

  async function once(path, params) {
    const wait = lastCall + minGapMs - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    calls += 1;

    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries({ language: 'ko', ...params })) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    }
    let res;
    try {
      res = await fetchImpl(url, {
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (cause) {
      throw new GenRankError(cause?.name === 'TimeoutError' ? '응답이 늦습니다.' : '연결하지 못했습니다.', {
        code: cause?.name === 'TimeoutError' ? 'TIMEOUT' : 'NETWORK',
      });
    }
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      throw new GenRankError(body?.error ?? `HTTP ${res.status}`, {
        status: res.status,
        code: body?.code ?? 'UNKNOWN',
        retryAfter: Number(res.headers.get('retry-after') ?? body?.retry_after_seconds ?? 0),
      });
    }
    if (!body) throw new GenRankError('응답을 읽지 못했습니다.', { status: res.status, code: 'BAD_BODY' });
    return body;
  }

  async function get(path, params) {
    try {
      return await once(path, params);
    } catch (err) {
      const canRetry = ['RATE_LIMITED', 'UNAVAILABLE', 'TIMEOUT', 'NETWORK'].includes(err.code);
      if (!canRetry || err.retryAfter > maxRetryWaitS) throw err;
      await sleep((err.retryAfter || 3) * 1000);
      return once(path, params);
    }
  }

  return {
    get calls() { return calls; },
    runs: () => get('/runs', { weeks: 4 }),
    results: (slug, week) => get(`/questions/${encodeURIComponent(slug)}/results`, { week }),
    history: (slug, weeks = 1) => get(`/questions/${encodeURIComponent(slug)}/history`, { weeks }),
  };
}

// Shared star ratings for recordings. Vercel serverless function + Upstash Redis (REST, no SDK).
// GET  /api/ratings           -> { [versionId]: [sum, count] }
// POST /api/ratings {id,stars} -> { rating: [sum, count] }
// Limits without accounts: one vote per recording per day and one vote every 20 minutes, per hashed IP.
// Without Redis env vars: in-memory store locally, 503 on Vercel (the rest of the site keeps working).
import { createHash } from 'node:crypto';

const creds = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});
const mem = { rsum: {}, rcount: {}, keys: new Map() }; // dev only

const VOTE_LUA = `
  if not redis.call('SET', KEYS[1], '1', 'NX', 'EX', 1200) then return {'wait'} end
  if not redis.call('SET', KEYS[2], '1', 'NX', 'EX', 86400) then
    redis.call('DEL', KEYS[1])
    return {'today'}
  end
  local sum = redis.call('HINCRBY', KEYS[3], ARGV[1], tonumber(ARGV[2]))
  local count = redis.call('HINCRBY', KEYS[4], ARGV[1], 1)
  return {'ok', sum, count}
`;

async function redis(cmds) {
  const { url, token } = creds();
  if (!url) return memRedis(cmds);
  const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('redis ' + r.status);
  const rows = await r.json();
  if (!Array.isArray(rows) || rows.length !== cmds.length) throw new Error('redis bad response');
  return rows.map((x) => {
    if (!x || x.error) throw new Error(x?.error || 'redis error');
    return x.result;
  });
}
function memRedis(cmds) {
  return cmds.map((cmd) => {
    const [c, k] = cmd;
    if (c === 'HGETALL') return Object.entries(mem[k]).flat();
    if (c === 'EVAL') {
      const [gapK, dayK, , , id, stars] = cmd.slice(3);
      const now = Date.now();
      if ((mem.keys.get(gapK) || 0) > now) return ['wait'];
      if ((mem.keys.get(dayK) || 0) > now) return ['today'];
      mem.keys.set(gapK, now + 1200e3);
      mem.keys.set(dayK, now + 86400e3);
      const sum = (mem.rsum[id] = (mem.rsum[id] || 0) + Number(stars));
      const count = (mem.rcount[id] = (mem.rcount[id] || 0) + 1);
      return ['ok', sum, count];
    }
  });
}

const send = (res, status, data, cache) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.setHeader('cache-control', cache || 'no-store');
  res.end(JSON.stringify(data));
};
async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = '';
  for await (const c of req) { s += c; if (s.length > 1e4) break; }
  try { return JSON.parse(s); } catch { return {}; }
}
const pairs = (flat) => { const o = {}; for (let i = 0; i < (flat || []).length; i += 2) o[flat[i]] = +flat[i + 1]; return o; };

export default async function handler(req, res) {
  if (!creds().url && process.env.VERCEL) return send(res, 503, { error: 'off' });
  try {
    if (req.method === 'GET') {
      const [sum, count] = (await redis([['HGETALL', 'rsum'], ['HGETALL', 'rcount']])).map(pairs);
      const out = {};
      for (const id in count) out[id] = [sum[id] || 0, count[id]];
      // Vercel keeps swr for its CDN and sends browsers max-age=30; a stale copy answers fast while a fresh one is fetched
      return send(res, 200, out, 'public, max-age=30, s-maxage=30, stale-while-revalidate=86400');
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'method' });
    const { id, stars } = await body(req);
    if (typeof id !== 'string' || !/^[a-z0-9-]{1,100}$/.test(id) || !Number.isInteger(stars) || stars < 1 || stars > 5) return send(res, 400, { error: 'bad' });
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
    const who = createHash('sha256').update(ip + (process.env.RATING_SALT || 'povesteca')).digest('hex').slice(0, 20);
    const [resRow] = await redis([['EVAL', VOTE_LUA, 4, `rl:gap:${who}`, `rl:v:${who}:${id}`, 'rsum', 'rcount', id, String(stars)]]);
    if (resRow?.[0] === 'wait') return send(res, 429, { error: 'wait', retryAfter: 1200 });
    if (resRow?.[0] === 'today') return send(res, 429, { error: 'today' });
    if (resRow?.[0] !== 'ok') throw new Error('redis bad vote result');
    return send(res, 200, { rating: [Number(resRow[1]), Number(resRow[2])] });
  } catch (e) {
    return send(res, 503, { error: 'off' });
  }
}

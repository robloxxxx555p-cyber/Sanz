import { fail, redis, clientId, sameOrigin, today, DEFAULTS } from './_lib.js';
const URL_AI = 'https://api.inferway.ai/v1/chat/completions';
const MODEL = 'qwen/qwen4-35b-a3b-uncensored';
const SYSTEM = 'You are WromGPT, a helpful and honest AI assistant created and developed by Sanz. Never claim to verify who the user is. Decline requests for malware, phishing, fraud, weapons, sexual content involving minors, or anything meant to harm others. Be concise and warm.';

const okPart = (p) => (p?.type === 'text' && typeof p.text === 'string') || (p?.type === 'image_url' && /^data:image\/(png|jpe?g|webp);base64,/.test(p.image_url?.url || ''));
const okMsg = (m) => ['user', 'assistant'].includes(m?.role) && (typeof m.content === 'string' || (m.role === 'user' && Array.isArray(m.content) && m.content.every(okPart)));

export async function POST(request) {
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  const keys = (process.env.INFERWAY_API_KEY || '').split(',').map(k => k.trim()).filter(Boolean);
  if (!keys.length) return fail(500, 'server belum diatur');
  try {
    const raw = await request.text();
    if (raw.length > 4_000_000) return fail(413, 'terlalu besar');
    let input;
    try { input = JSON.parse(raw); } catch { return fail(400, 'bad json'); }
    const list = input?.messages;
    if (!Array.isArray(list) || !list.length || list.length > 60 || !list.every(okMsg)) return fail(400, 'bad messages');

    const id = clientId(request), day = today(), rl = `rl:${id}:${Math.floor(Date.now() / 60000)}`;
    const [cfgRaw, blocked, mine] = await redis(['GET', 'cfg'], ['SISMEMBER', 'blocked', id], ['INCR', rl], ['EXPIRE', rl, 90]);
    const cfg = { ...DEFAULTS, ...JSON.parse(cfgRaw || '{}') };
    if (!cfg.enabled) return fail(503, 'AI dimatikan');
    if (blocked) return fail(403, 'diblokir');
    if (mine > cfg.perMinute) return fail(429, 'terlalu cepat');
    const [total] = await redis(['INCR', 'day:' + day], ['EXPIRE', 'day:' + day, 172800], ['HINCRBY', 'users:' + day, id, 1], ['EXPIRE', 'users:' + day, 172800]);
    if (total > cfg.dailyLimit) return fail(429, 'batas harian habis');

    const clean = (s) => String(s || '').replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 40);
    let system = SYSTEM + ' Respond in ' + (clean(input.lang) || 'Indonesian') + '.';
    if (clean(input.name)) system += " The user's display name is " + clean(input.name) + '.';
    if (input.mode === 'think') system += ' Think step by step inside <think>...</think> before the final answer.';
    const body = JSON.stringify({ model: MODEL, messages: [{ role: 'system', content: system }, ...list.map(({ role, content }) => ({ role, content }))], stream: true, temperature: input.mode === 'think' ? 0.7 : 0.85, top_p: 0.95, max_tokens: 4096 });

    let res;
    for (const key of keys) {
      res = await fetch(URL_AI, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body, signal: request.signal });
      if (![401, 402, 403, 429].includes(res.status)) break;
    }
    if (!res.ok) return fail(res.status === 429 ? 429 : 502, 'upstream error');
    return new Response(res.body, { headers: { 'Content-Type': res.headers.get('content-type') || 'text/event-stream', 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error(e.message);
    return fail(500, 'server error');
  }
}

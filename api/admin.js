import { json, fail, redis, clientId, safeEqual, sameOrigin, today, DEFAULTS } from './_lib.js';

export async function POST(request) {
  const pass = process.env.ADMIN_PASSWORD || '';
  if (pass.length < 12) return fail(500, 'ADMIN_PASSWORD minimal 12 karakter');
  if (!sameOrigin(request)) return fail(403, 'forbidden');
  try {
    const tries = 'adm:' + clientId(request);
    const [n] = await redis(['INCR', tries], ['EXPIRE', tries, 900, 'NX']);
    if (n > 5) return fail(429, 'terlalu banyak percobaan, tunggu 15 menit');
    if (!safeEqual(request.headers.get('authorization') || '', 'Bearer ' + encodeURIComponent(pass))) return fail(401, 'password salah');
    await redis(['DEL', tries]);

    const b = await request.json().catch(() => ({}));
    const [cfgRaw] = await redis(['GET', 'cfg']);
    const cfg = { ...DEFAULTS, ...JSON.parse(cfgRaw || '{}') };
    if (b.action === 'save') {
      const num = (v, d) => Number.isInteger(v) && v >= 1 && v <= 100000 ? v : d;
      Object.assign(cfg, { enabled: !!b.enabled, perMinute: num(b.perMinute, cfg.perMinute), dailyLimit: num(b.dailyLimit, cfg.dailyLimit) });
      await redis(['SET', 'cfg', JSON.stringify(cfg)]);
    }
    if ((b.action === 'block' || b.action === 'unblock') && /^[a-f0-9]{16}$/.test(b.id)) await redis([b.action === 'block' ? 'SADD' : 'SREM', 'blocked', b.id]);
    const [total, users, blocked] = await redis(['GET', 'day:' + today()], ['HGETALL', 'users:' + today()], ['SMEMBERS', 'blocked']);
    const list = [];
    for (let i = 0; i < users.length; i += 2) list.push({ id: users[i], count: Number(users[i + 1]) });
    return json(200, { cfg, total: Number(total || 0), users: list.sort((a, b) => b.count - a.count).slice(0, 50), blocked });
  } catch (e) {
    console.error(e.message);
    return fail(500, 'server error (cek Upstash)');
  }
}

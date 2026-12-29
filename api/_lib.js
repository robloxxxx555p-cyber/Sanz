import { createHash, timingSafeEqual } from 'node:crypto';
export const json = (status, data) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
export const fail = (status, message) => json(status, { error: { message } });
export async function redis(...cmds) {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = process.env;
  if (!url || !token) throw new Error('redis belum diatur');
  const res = await fetch(url + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(cmds) });
  const out = await res.json();
  if (!res.ok || out.some(x => x.error)) throw new Error('redis error');
  return out.map(x => x.result);
}
export const sha = (s) => createHash('sha256').update(s).digest();
export const clientId = (req) => sha((req.headers.get('x-real-ip') || 'x') + (process.env.ADMIN_PASSWORD || '')).toString('hex').slice(0, 16);
export const safeEqual = (a, b) => timingSafeEqual(sha(a), sha(b));
export const sameOrigin = (req) => { try { return new URL(req.headers.get('origin')).host === req.headers.get('host'); } catch { return false; } };
export const today = () => new Date().toISOString().slice(0, 10);
export const DEFAULTS = { enabled: true, perMinute: 10, dailyLimit: 500 };

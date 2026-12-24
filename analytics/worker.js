import { DurableObject } from 'cloudflare:workers';
import { classify, report } from './traffic.js';

const origin = 'https://kingsleyszeto.me';
const utcDay = () => Math.floor(Date.now() / 86400000);

export class Traffic extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS counts (
      day INTEGER, metric TEXT, label TEXT, count INTEGER,
      PRIMARY KEY (day, metric, label)
    ) WITHOUT ROWID`);
  }

  record(metrics) {
    const day = utcDay();
    this.sql.exec('DELETE FROM counts WHERE day < ?', day - 29);
    for (const [metric, label] of Object.entries(metrics)) {
      this.sql.exec(`INSERT INTO counts VALUES (?, ?, ?, 1)
        ON CONFLICT(day, metric, label) DO UPDATE SET count = count + 1`, day, metric, label);
    }
  }

  read(days) {
    const today = utcDay();
    return report(this.sql.exec('SELECT * FROM counts WHERE day >= ?', today - days + 1), today, days);
  }
}

function authorized(request, key) {
  if (!key || key.length < 32) return false;
  const encoder = new TextEncoder();
  const expected = encoder.encode('Bearer ' + key);
  const provided = encoder.encode(request.headers.get('Authorization') || '');
  return expected.length === provided.length && crypto.subtle.timingSafeEqual(expected, provided);
}

export default {
  async fetch(request, env) {
    const { pathname, searchParams } = new URL(request.url);
    const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
    if (pathname === '/view' && request.method === 'POST' && request.headers.get('Origin') === origin) {
      const metrics = classify(request.headers.get('User-Agent'), searchParams.get('source'),
        request.cf?.country, searchParams.get('gap'));
      await env.TRAFFIC.getByName('portfolio').record(metrics);
      headers['Access-Control-Allow-Origin'] = origin;
      return new Response(null, { status: 204, headers });
    }
    if (pathname === '/stats' && request.method === 'GET' && authorized(request, env.DASHBOARD_KEY)) {
      const days = Number(searchParams.get('days'));
      if (![1, 7, 30].includes(days)) return new Response(null, { status: 400, headers });
      const data = await env.TRAFFIC.getByName('portfolio').read(days);
      return Response.json(data, { headers });
    }
    return new Response(null, { status: 404, headers });
  },
};

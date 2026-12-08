export interface Env {
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
  PORTFOLIO_ANALYTICS: {
    get: (key: string) => Promise<string | null>;
    put: (key: string, value: string, options?: { expirationTtl?: number }) => Promise<void>;
  };
  EMAILJS_PRIVATE_KEY?: string;
}

interface VisitorLogEntry {
  id: string;
  name: string;
  device: string;
  location: string;
  country: string;
  firstSeenAt: string;
  lastSeenAt: string;
  views: number;
}

const EMAILJS_SERVICE_ID = 'service_u830gki';
const EMAILJS_TEMPLATE_ID = 'template_mc4invn';
const EMAILJS_PUBLIC_KEY = 'YL2lgxieH9RZa6qay';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function detectDeviceName(ua: string, clientModel?: string, clientPlatform?: string, chModel?: string): string {
  const model = (clientModel || chModel || '').replace(/"/g, '').trim();
  const platform = (clientPlatform || '').replace(/"/g, '').trim();

  if (model) {
    return platform ? `${model} (${platform})` : model;
  }

  if (/iPhone/i.test(ua)) return 'Apple iPhone (iOS)';
  if (/iPad/i.test(ua)) return 'Apple iPad (iPadOS)';
  if (/Android/i.test(ua)) {
    const smMatch = ua.match(/\b(SM-[A-Z0-9]+|Pixel\s?[A-Za-z0-9\s]+|CPH\d+|RMX\d+|V\d{4}|M\d{4}[A-Z0-9]+)\b/i);
    if (smMatch?.[1]) return `${smMatch[1].trim()} (Android)`;
    if (/Samsung/i.test(ua)) return 'Samsung Mobile (Android)';
    if (/OnePlus/i.test(ua)) return 'OnePlus Mobile (Android)';
    if (/Redmi|Xiaomi|POCO/i.test(ua)) return 'Xiaomi / Redmi Mobile (Android)';
    if (/vivo/i.test(ua)) return 'Vivo Mobile (Android)';
    if (/OPPO/i.test(ua)) return 'OPPO Mobile (Android)';
    if (/realme/i.test(ua)) return 'Realme Mobile (Android)';
    return 'Android Mobile Device';
  }
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Apple Mac (macOS)';
  if (/Windows NT/i.test(ua)) return 'Windows PC';
  if (/CrOS/i.test(ua)) return 'Chromebook';
  if (/Linux/i.test(ua)) return 'Linux Desktop';
  return 'Unknown Device';
}

function formatLocation(request: Request): { location: string; country: string } {
  const cf = (request as Request & { cf?: { city?: string; region?: string; country?: string } }).cf;
  const country = (cf?.country || 'UNK').toUpperCase();
  const parts = [cf?.city, cf?.region, country !== 'UNK' ? country : undefined].filter(Boolean);
  return {
    location: parts.length > 0 ? parts.join(', ') : 'Unknown Location',
    country,
  };
}

async function getStats(kv: Env['PORTFOLIO_ANALYTICS']) {
  const [totalRaw, periodRaw, uniqueRaw, countriesRaw, logsRaw, lastReportAt] = await Promise.all([
    kv.get('total_visits'),
    kv.get('period_visits'),
    kv.get('unique_period_visits'),
    kv.get('period_countries'),
    kv.get('period_visitor_logs'),
    kv.get('last_report_at'),
  ]);

  let countries: Record<string, number> = {};
  if (countriesRaw) {
    try {
      countries = JSON.parse(countriesRaw);
    } catch {
      countries = {};
    }
  }

  let logs: VisitorLogEntry[] = [];
  if (logsRaw) {
    try {
      const parsed = JSON.parse(logsRaw);
      if (Array.isArray(parsed)) logs = parsed;
    } catch {
      logs = [];
    }
  }

  return {
    totalVisits: Number.parseInt(totalRaw || '0', 10) || 0,
    periodVisits: Number.parseInt(periodRaw || '0', 10) || 0,
    uniquePeriodVisitors: Number.parseInt(uniqueRaw || '0', 10) || 0,
    countries,
    logs,
    lastReportAt: lastReportAt || null,
  };
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

async function sendThreeDayReport(env: Env): Promise<{ ok: boolean; status: number; detail?: string }> {
  const stats = await getStats(env.PORTFOLIO_ANALYTICS);
  const nowIso = new Date().toISOString();

  const topCountries = Object.entries(stats.countries)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([code, count]) => `${code}: ${count}`)
    .join(', ');

  const visitorLines =
    stats.logs.length > 0
      ? stats.logs
          .slice(-40)
          .reverse()
          .map(
            (v, idx) =>
              `${idx + 1}. ${v.name} | ${v.device} | ${v.location} | Views: ${v.views} | ${v.lastSeenAt}`
          )
          .join('\n')
      : 'No visitor details recorded during this period.';

  const reportBody = [
    `3-Day Portfolio Traffic Report (HarisOS / Port-Legacy)`,
    `------------------------------------------------------`,
    `Report Period End (UTC): ${nowIso}`,
    `Previous Report (UTC):   ${stats.lastReportAt || 'First scheduled report'}`,
    ``,
    `Unique Visitors (Last 3 Days): ${stats.uniquePeriodVisitors}`,
    `Total Views (Last 3 Days):     ${stats.periodVisits}`,
    `Lifetime Portfolio Views:      ${stats.totalVisits}`,
    `Top Visitor Countries:         ${topCountries || 'None'}`,
    ``,
    `Visitor Details (Name | Mobile/Device | Location | Views | Time):`,
    visitorLines,
    ``,
    `Live URL: https://port---legacy.hariskumaar-9.workers.dev`,
  ].join('\n');

  const templateParams = {
    name: 'HarisOS Analytics Bot',
    from_name: 'HarisOS Analytics Bot',
    user_name: 'HarisOS Analytics Bot',
    email: 'hariskum_ar@zohomail.in',
    from_email: 'hariskum_ar@zohomail.in',
    reply_to: 'hariskum_ar@zohomail.in',
    user_email: 'hariskum_ar@zohomail.in',
    subject: `Portfolio 3-Day Report: ${stats.uniquePeriodVisitors} visitors / ${stats.periodVisits} views`,
    project_type: '3-Day Portfolio Analytics',
    timeline: 'Every 3 Days (Automated)',
    message: reportBody,
    content: reportBody,
  };

  const payload: Record<string, unknown> = {
    service_id: EMAILJS_SERVICE_ID,
    template_id: EMAILJS_TEMPLATE_ID,
    user_id: EMAILJS_PUBLIC_KEY,
    template_params: templateParams,
  };

  if (env.EMAILJS_PRIVATE_KEY) {
    payload.accessToken = env.EMAILJS_PRIVATE_KEY;
  }

  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('EmailJS 3-day report failed:', res.status, errText);
    return { ok: false, status: res.status, detail: errText };
  }

  // Only reset the 3-day period counters after EmailJS confirms delivery
  await Promise.all([
    env.PORTFOLIO_ANALYTICS.put('period_visits', '0'),
    env.PORTFOLIO_ANALYTICS.put('unique_period_visits', '0'),
    env.PORTFOLIO_ANALYTICS.put('period_countries', JSON.stringify({})),
    env.PORTFOLIO_ANALYTICS.put('period_visitor_logs', JSON.stringify([])),
    env.PORTFOLIO_ANALYTICS.put('last_report_at', nowIso),
  ]);

  return { ok: true, status: res.status };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/visit' && request.method === 'POST') {
      let body: {
        visitorName?: string;
        deviceModel?: string;
        platform?: string;
        identifyOnly?: boolean;
      } = {};
      try {
        body = await request.json();
      } catch {
        body = {};
      }

      const stats = await getStats(env.PORTFOLIO_ANALYTICS);
      const nowIso = new Date().toISOString();

      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const ua = request.headers.get('user-agent') || 'unknown';
      const chModel = request.headers.get('sec-ch-ua-model') || undefined;
      const chPlatform = request.headers.get('sec-ch-ua-platform') || undefined;

      const device = detectDeviceName(ua, body.deviceModel, body.platform || chPlatform, chModel);
      const { location, country } = formatLocation(request);

      const visitorHash = (await sha256Hex(`${ip}::${ua}`)).slice(0, 24);
      const visitorKey = `visitor_3d:${visitorHash}`;
      const alreadySeen = await env.PORTFOLIO_ANALYTICS.get(visitorKey);

      const incrementView = !body.identifyOnly;
      const nextTotal = incrementView ? stats.totalVisits + 1 : stats.totalVisits;
      const nextPeriod = incrementView ? stats.periodVisits + 1 : stats.periodVisits;

      let nextUnique = stats.uniquePeriodVisitors;
      if (!alreadySeen) {
        nextUnique += 1;
        await env.PORTFOLIO_ANALYTICS.put(visitorKey, '1', {
          expirationTtl: 60 * 60 * 24 * 3,
        });
      }

      const nextCountries = { ...stats.countries };
      if (incrementView) {
        nextCountries[country] = (nextCountries[country] || 0) + 1;
      }

      const cleanedName = typeof body.visitorName === 'string' ? body.visitorName.trim().slice(0, 80) : '';
      const logs = [...stats.logs];
      const existingIdx = logs.findIndex((entry) => entry.id === visitorHash);

      if (existingIdx >= 0) {
        const existing = logs[existingIdx];
        logs[existingIdx] = {
          ...existing,
          name: cleanedName || existing.name,
          device: device !== 'Unknown Device' ? device : existing.device,
          location: location !== 'Unknown Location' ? location : existing.location,
          country,
          lastSeenAt: nowIso,
          views: incrementView ? existing.views + 1 : existing.views,
        };
      } else {
        logs.push({
          id: visitorHash,
          name: cleanedName || `Anonymous Visitor #${nextUnique}`,
          device,
          location,
          country,
          firstSeenAt: nowIso,
          lastSeenAt: nowIso,
          views: 1,
        });
      }

      const trimmedLogs = logs.slice(-100);

      await Promise.all([
        env.PORTFOLIO_ANALYTICS.put('total_visits', String(nextTotal)),
        env.PORTFOLIO_ANALYTICS.put('period_visits', String(nextPeriod)),
        env.PORTFOLIO_ANALYTICS.put('unique_period_visits', String(nextUnique)),
        env.PORTFOLIO_ANALYTICS.put('period_countries', JSON.stringify(nextCountries)),
        env.PORTFOLIO_ANALYTICS.put('period_visitor_logs', JSON.stringify(trimmedLogs)),
      ]);

      return jsonResponse({
        totalVisits: nextTotal,
        periodVisits: nextPeriod,
        uniquePeriodVisitors: nextUnique,
      });
    }

    if (url.pathname === '/api/visits' && request.method === 'GET') {
      const stats = await getStats(env.PORTFOLIO_ANALYTICS);
      return jsonResponse({
        totalVisits: stats.totalVisits,
        periodVisits: stats.periodVisits,
        uniquePeriodVisitors: stats.uniquePeriodVisitors,
        lastReportAt: stats.lastReportAt,
        recentVisitors: stats.logs.slice(-15).reverse().map((v) => ({
          name: v.name,
          device: v.device,
          location: v.location,
          views: v.views,
          lastSeenAt: v.lastSeenAt,
        })),
      });
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }): Promise<void> {
    ctx.waitUntil(sendThreeDayReport(env));
  },
};

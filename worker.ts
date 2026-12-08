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

async function getStats(kv: Env['PORTFOLIO_ANALYTICS']) {
  const [totalRaw, periodRaw, uniqueRaw, countriesRaw, lastReportAt] = await Promise.all([
    kv.get('total_visits'),
    kv.get('period_visits'),
    kv.get('unique_period_visits'),
    kv.get('period_countries'),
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

  return {
    totalVisits: Number.parseInt(totalRaw || '0', 10) || 0,
    periodVisits: Number.parseInt(periodRaw || '0', 10) || 0,
    uniquePeriodVisitors: Number.parseInt(uniqueRaw || '0', 10) || 0,
    countries,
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

  const reportBody = [
    `3-Day Portfolio Traffic Report (HarisOS / Port-Legacy)`,
    `------------------------------------------------------`,
    `Report Period End (UTC): ${nowIso}`,
    `Previous Report (UTC):   ${stats.lastReportAt || 'First scheduled report'}`,
    ``,
    `Unique Visitors (Last 3 Days): ${stats.uniquePeriodVisitors}`,
    `Total Views (Last 3 Days):     ${stats.periodVisits}`,
    `Lifetime Portfolio Views:      ${stats.totalVisits}`,
    `Top Visitor Countries:         ${topCountries || 'No visitor country data recorded'}`,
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
    subject: `Portfolio 3-Day Visitor Report: ${stats.uniquePeriodVisitors} unique / ${stats.periodVisits} views`,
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
    env.PORTFOLIO_ANALYTICS.put('last_report_at', nowIso),
  ]);

  return { ok: true, status: res.status };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/visit' && request.method === 'POST') {
      const stats = await getStats(env.PORTFOLIO_ANALYTICS);
      const nextTotal = stats.totalVisits + 1;
      const nextPeriod = stats.periodVisits + 1;

      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const ua = request.headers.get('user-agent') || 'unknown';
      const country = ((request as Request & { cf?: { country?: string } }).cf?.country || 'UNK').toUpperCase();

      const visitorHash = (await sha256Hex(`${ip}::${ua}`)).slice(0, 24);
      const visitorKey = `visitor_3d:${visitorHash}`;
      const alreadySeen = await env.PORTFOLIO_ANALYTICS.get(visitorKey);

      let nextUnique = stats.uniquePeriodVisitors;
      if (!alreadySeen) {
        nextUnique += 1;
        await env.PORTFOLIO_ANALYTICS.put(visitorKey, '1', {
          expirationTtl: 60 * 60 * 24 * 3,
        });
      }

      const nextCountries = { ...stats.countries };
      nextCountries[country] = (nextCountries[country] || 0) + 1;

      await Promise.all([
        env.PORTFOLIO_ANALYTICS.put('total_visits', String(nextTotal)),
        env.PORTFOLIO_ANALYTICS.put('period_visits', String(nextPeriod)),
        env.PORTFOLIO_ANALYTICS.put('unique_period_visits', String(nextUnique)),
        env.PORTFOLIO_ANALYTICS.put('period_countries', JSON.stringify(nextCountries)),
      ]);

      return jsonResponse({
        totalVisits: nextTotal,
        periodVisits: nextPeriod,
        uniquePeriodVisitors: nextUnique,
      });
    }

    if (url.pathname === '/api/visits' && request.method === 'GET') {
      const stats = await getStats(env.PORTFOLIO_ANALYTICS);
      return jsonResponse(stats);
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }): Promise<void> {
    ctx.waitUntil(sendThreeDayReport(env));
  },
};

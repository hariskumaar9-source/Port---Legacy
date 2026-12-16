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
  activities?: string[];
}

interface DailyArchiveSnapshot {
  reportDate: string;
  generatedAt: string;
  uniqueVisitors: number;
  totalViews: number;
  lifetimeViews: number;
  logs: VisitorLogEntry[];
}

const EMAILJS_SERVICE_ID = 'service_u830gki';
const EMAILJS_TEMPLATE_ID = 'template_mc4invn';
const EMAILJS_PUBLIC_KEY = 'YL2lgxieH9RZa6qay';
const LIVE_PORTFOLIO_URL = 'https://port---legacy.hariskumaar-9.workers.dev';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getReportAccessKey(env: Env): Promise<string> {
  const seed = env.EMAILJS_PRIVATE_KEY || 'haris-os-daily-report';
  return (await sha256Hex(`${seed}:excel-export`)).slice(0, 24);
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
    if (/Redmi|Xiaomi|POCO/i.test(ua)) return 'Xiaomi / Redmi / POCO Mobile (Android)';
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

function summarizeVisitorIntent(activities: string[] = []): string {
  if (activities.length === 0) return 'Landed on 3D Studio';

  const caseStudies = activities
    .filter((a) => a.includes('Case Study:'))
    .map((a) => a.split('Case Study:')[1]?.trim())
    .filter(Boolean);
  const uniqueCases = Array.from(new Set(caseStudies));
  const usedAiAgent = activities.some((a) => a.includes('AI Agent'));
  const openedContact = activities.some((a) => a.includes('Contact') || a.includes('05_Mail_Haris'));
  const enteredOs = activities.some((a) => a.includes('Macintosh OS'));

  const signals: string[] = [];
  if (uniqueCases.length > 0) signals.push(`Case Studies: ${uniqueCases.join(', ')}`);
  if (usedAiAgent) signals.push('Opened AI Agent');
  if (openedContact) signals.push('Viewed Contact');
  if (enteredOs && signals.length === 0) signals.push('Explored Macintosh OS');

  const intentLevel =
    openedContact || usedAiAgent || uniqueCases.length >= 2
      ? 'High Intent'
      : uniqueCases.length === 1 || enteredOs
        ? 'Engaged'
        : 'Browsing';

  return signals.length > 0
    ? `${intentLevel} (${activities.length} actions) — ${signals.join(' | ')}`
    : `${intentLevel} (${activities.length} actions)`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildExcelWorkbook(snapshot: DailyArchiveSnapshot): string {
  const visitorRows = snapshot.logs
    .map((v) => {
      const activities = v.activities || [];
      const intent = summarizeVisitorIntent(activities);
      const timeline = activities.join(' -> ') || 'Initial landing';
      const cells = [
        v.name,
        v.device,
        v.location,
        v.country,
        String(v.views),
        v.firstSeenAt,
        v.lastSeenAt,
        intent,
        timeline,
      ];
      return `<Row>${cells
        .map((val, idx) =>
          idx === 4
            ? `<Cell><Data ss:Type="Number">${escapeXml(val)}</Data></Cell>`
            : `<Cell><Data ss:Type="String">${escapeXml(val)}</Data></Cell>`
        )
        .join('')}</Row>`;
    })
    .join('\n');

  const activityRows = snapshot.logs
    .flatMap((v) =>
      (v.activities && v.activities.length > 0 ? v.activities : ['Initial landing']).map((act) => ({
        name: v.name,
        device: v.device,
        location: v.location,
        act,
      }))
    )
    .map(
      (row) =>
        `<Row>` +
        `<Cell><Data ss:Type="String">${escapeXml(row.name)}</Data></Cell>` +
        `<Cell><Data ss:Type="String">${escapeXml(row.device)}</Data></Cell>` +
        `<Cell><Data ss:Type="String">${escapeXml(row.location)}</Data></Cell>` +
        `<Cell><Data ss:Type="String">${escapeXml(row.act)}</Data></Cell>` +
        `</Row>`
    )
    .join('\n');

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header">
   <Font ss:Bold="1" ss:Color="#FFFFFF"/>
   <Interior ss:Color="#111827" ss:Pattern="Solid"/>
  </Style>
 </Styles>
 <Worksheet ss:Name="Daily Visitors">
  <Table>
   <Column ss:Width="150"/>
   <Column ss:Width="170"/>
   <Column ss:Width="160"/>
   <Column ss:Width="65"/>
   <Column ss:Width="55"/>
   <Column ss:Width="155"/>
   <Column ss:Width="155"/>
   <Column ss:Width="280"/>
   <Column ss:Width="360"/>
   <Row ss:StyleID="Header">
    <Cell><Data ss:Type="String">Visitor Name</Data></Cell>
    <Cell><Data ss:Type="String">Device Name / Model</Data></Cell>
    <Cell><Data ss:Type="String">Location</Data></Cell>
    <Cell><Data ss:Type="String">Country</Data></Cell>
    <Cell><Data ss:Type="String">Views</Data></Cell>
    <Cell><Data ss:Type="String">First Seen (UTC)</Data></Cell>
    <Cell><Data ss:Type="String">Last Seen (UTC)</Data></Cell>
    <Cell><Data ss:Type="String">AI Activity Summary</Data></Cell>
    <Cell><Data ss:Type="String">Looked At Timeline</Data></Cell>
   </Row>
   ${visitorRows}
  </Table>
 </Worksheet>
 <Worksheet ss:Name="Activity Log">
  <Table>
   <Column ss:Width="150"/>
   <Column ss:Width="170"/>
   <Column ss:Width="160"/>
   <Column ss:Width="380"/>
   <Row ss:StyleID="Header">
    <Cell><Data ss:Type="String">Visitor Name</Data></Cell>
    <Cell><Data ss:Type="String">Device Name / Model</Data></Cell>
    <Cell><Data ss:Type="String">Location</Data></Cell>
    <Cell><Data ss:Type="String">Portfolio Action / Looked At</Data></Cell>
   </Row>
   ${activityRows}
  </Table>
 </Worksheet>
</Workbook>`;
}

function csvCell(val: string | number): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

function buildCsvReport(snapshot: DailyArchiveSnapshot): string {
  const header = [
    'Visitor Name',
    'Device Name / Model',
    'Location',
    'Country',
    'Views',
    'First Seen (UTC)',
    'Last Seen (UTC)',
    'AI Activity Summary',
    'Looked At Timeline',
  ]
    .map(csvCell)
    .join(',');

  const rows = snapshot.logs.map((v) => {
    const activities = v.activities || [];
    return [
      v.name,
      v.device,
      v.location,
      v.country,
      v.views,
      v.firstSeenAt,
      v.lastSeenAt,
      summarizeVisitorIntent(activities),
      activities.join(' -> ') || 'Initial landing',
    ]
      .map(csvCell)
      .join(',');
  });

  return '\uFEFF' + [header, ...rows].join('\r\n');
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

async function sendDailyReport(env: Env): Promise<{ ok: boolean; status: number; detail?: string }> {
  const stats = await getStats(env.PORTFOLIO_ANALYTICS);
  const nowIso = new Date().toISOString();
  const reportDate = nowIso.slice(0, 10);
  const accessKey = await getReportAccessKey(env);

  const snapshot: DailyArchiveSnapshot = {
    reportDate,
    generatedAt: nowIso,
    uniqueVisitors: stats.uniquePeriodVisitors,
    totalViews: stats.periodVisits,
    lifetimeViews: stats.totalVisits,
    logs: stats.logs,
  };

  // Persist snapshot before emailing so the Excel download link always has today's data
  await env.PORTFOLIO_ANALYTICS.put('last_daily_archive', JSON.stringify(snapshot), {
    expirationTtl: 60 * 60 * 24 * 14,
  });

  const excelDownloadUrl = `${LIVE_PORTFOLIO_URL}/api/report/excel?key=${accessKey}`;
  const csvDownloadUrl = `${LIVE_PORTFOLIO_URL}/api/report/excel?format=csv&key=${accessKey}`;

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
              `${idx + 1}. ${v.name} | ${v.device} | ${v.location} | Views: ${v.views} | ${summarizeVisitorIntent(v.activities)} | ${v.lastSeenAt}`
          )
          .join('\n')
      : 'No visitor details recorded during the last 24 hours.';

  const reportBody = [
    `Daily Portfolio Traffic & Activity Report (HarisOS / Port-Legacy)`,
    `----------------------------------------------------------------`,
    `Report Date (UTC):             ${reportDate}`,
    `Report Period End (UTC):       ${nowIso}`,
    `Previous Report (UTC):         ${stats.lastReportAt || 'First daily report'}`,
    ``,
    `Download Excel Workbook (.xls): ${excelDownloadUrl}`,
    `Download CSV Spreadsheet (.csv): ${csvDownloadUrl}`,
    ``,
    `Unique Visitors (Last 24h):    ${stats.uniquePeriodVisitors}`,
    `Total Views (Last 24h):        ${stats.periodVisits}`,
    `Lifetime Portfolio Views:      ${stats.totalVisits}`,
    `Top Visitor Countries:         ${topCountries || 'None'}`,
    ``,
    `Note: Web browsers cannot read hardware IMEI numbers for privacy/OS security.`,
    `Device Name/Model, Location, and Portfolio Activity are tracked below:`,
    ``,
    `Visitor Details (Name | Device | Location | Views | AI Intent Summary | Time):`,
    visitorLines,
    ``,
    `Live Portfolio: ${LIVE_PORTFOLIO_URL}`,
  ].join('\n');

  const templateParams = {
    name: 'HarisOS Daily Analytics Agent',
    from_name: 'HarisOS Daily Analytics Agent',
    user_name: 'HarisOS Daily Analytics Agent',
    email: 'hariskum_ar@zohomail.in',
    from_email: 'hariskum_ar@zohomail.in',
    reply_to: 'hariskum_ar@zohomail.in',
    user_email: 'hariskum_ar@zohomail.in',
    subject: `Daily Portfolio Excel Report (${reportDate}): ${stats.uniquePeriodVisitors} visitors / ${stats.periodVisits} views`,
    project_type: 'Daily Portfolio Analytics (Excel)',
    timeline: 'Daily at 09:00 AM IST (Automated)',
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
    console.error('EmailJS daily report failed:', res.status, errText);
    return { ok: false, status: res.status, detail: errText };
  }

  // Only reset the daily period counters after EmailJS confirms delivery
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
      const visitorKey = `visitor_daily:${visitorHash}`;
      const alreadySeen = await env.PORTFOLIO_ANALYTICS.get(visitorKey);

      const incrementView = !body.identifyOnly;
      const nextTotal = incrementView ? stats.totalVisits + 1 : stats.totalVisits;
      const nextPeriod = incrementView ? stats.periodVisits + 1 : stats.periodVisits;

      let nextUnique = stats.uniquePeriodVisitors;
      if (!alreadySeen) {
        nextUnique += 1;
        await env.PORTFOLIO_ANALYTICS.put(visitorKey, '1', {
          expirationTtl: 60 * 60 * 24,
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
          activities: [`${nowIso.slice(11, 16)} · Landed on 3D Studio`],
        });
      }

      const trimmedLogs = logs.slice(-150);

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

    if (url.pathname === '/api/activity' && request.method === 'POST') {
      let body: {
        visitorName?: string;
        action?: string;
        target?: string;
      } = {};
      try {
        body = await request.json();
      } catch {
        body = {};
      }

      const action = typeof body.action === 'string' ? body.action.trim().slice(0, 40) : '';
      const target = typeof body.target === 'string' ? body.target.trim().slice(0, 120) : '';
      if (!action && !target) {
        return jsonResponse({ ok: false }, 400);
      }

      const stats = await getStats(env.PORTFOLIO_ANALYTICS);
      const nowIso = new Date().toISOString();
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const ua = request.headers.get('user-agent') || 'unknown';
      const chModel = request.headers.get('sec-ch-ua-model') || undefined;
      const chPlatform = request.headers.get('sec-ch-ua-platform') || undefined;

      const visitorHash = (await sha256Hex(`${ip}::${ua}`)).slice(0, 24);
      const cleanedName = typeof body.visitorName === 'string' ? body.visitorName.trim().slice(0, 80) : '';
      const activityText = `${nowIso.slice(11, 16)} · ${action}${target ? `: ${target}` : ''}`;

      const logs = [...stats.logs];
      const existingIdx = logs.findIndex((entry) => entry.id === visitorHash);

      if (existingIdx >= 0) {
        const existing = logs[existingIdx];
        const prevActivities = existing.activities || [];
        const lastEntry = prevActivities[prevActivities.length - 1] || '';
        const sameTarget = lastEntry.endsWith(`${action}${target ? `: ${target}` : ''}`);
        const nextActivities = sameTarget ? prevActivities : [...prevActivities, activityText].slice(-30);

        logs[existingIdx] = {
          ...existing,
          name: cleanedName || existing.name,
          lastSeenAt: nowIso,
          activities: nextActivities,
        };
      } else {
        const device = detectDeviceName(ua, undefined, chPlatform, chModel);
        const { location, country } = formatLocation(request);
        logs.push({
          id: visitorHash,
          name: cleanedName || `Anonymous Visitor`,
          device,
          location,
          country,
          firstSeenAt: nowIso,
          lastSeenAt: nowIso,
          views: 1,
          activities: [activityText],
        });
      }

      await env.PORTFOLIO_ANALYTICS.put('period_visitor_logs', JSON.stringify(logs.slice(-150)));
      return jsonResponse({ ok: true });
    }

    if (url.pathname === '/api/report/excel' && request.method === 'GET') {
      const providedKey = url.searchParams.get('key') || '';
      const expectedKey = await getReportAccessKey(env);
      if (!providedKey || providedKey !== expectedKey) {
        return jsonResponse({ error: 'Unauthorized report export key' }, 401);
      }

      const useLive = url.searchParams.get('live') === '1';
      const format = (url.searchParams.get('format') || 'xls').toLowerCase();

      let snapshot: DailyArchiveSnapshot | null = null;
      if (!useLive) {
        const archiveRaw = await env.PORTFOLIO_ANALYTICS.get('last_daily_archive');
        if (archiveRaw) {
          try {
            snapshot = JSON.parse(archiveRaw);
          } catch {
            snapshot = null;
          }
        }
      }

      if (!snapshot || (snapshot.logs.length === 0 && useLive)) {
        const stats = await getStats(env.PORTFOLIO_ANALYTICS);
        const nowIso = new Date().toISOString();
        snapshot = {
          reportDate: nowIso.slice(0, 10),
          generatedAt: nowIso,
          uniqueVisitors: stats.uniquePeriodVisitors,
          totalViews: stats.periodVisits,
          lifetimeViews: stats.totalVisits,
          logs: stats.logs,
        };
      }

      const filenameBase = `haris-portfolio-daily-report-${snapshot.reportDate}`;
      if (format === 'csv') {
        const csv = buildCsvReport(snapshot);
        return new Response(csv, {
          status: 200,
          headers: {
            'content-type': 'text/csv; charset=utf-8',
            'content-disposition': `attachment; filename="${filenameBase}.csv"`,
            'cache-control': 'no-store',
          },
        });
      }

      const xls = buildExcelWorkbook(snapshot);
      return new Response(xls, {
        status: 200,
        headers: {
          'content-type': 'application/vnd.ms-excel; charset=utf-8',
          'content-disposition': `attachment; filename="${filenameBase}.xls"`,
          'cache-control': 'no-store',
        },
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
          summary: summarizeVisitorIntent(v.activities),
          lastSeenAt: v.lastSeenAt,
        })),
      });
    }

    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }): Promise<void> {
    ctx.waitUntil(sendDailyReport(env));
  },
};

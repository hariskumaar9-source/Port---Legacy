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

const EMAILJS_SERVICE_ID = 'service_c2c20mq';
const EMAILJS_TEMPLATE_ID = 'template_641zzl2';
const EMAILJS_PUBLIC_KEY = 'gl9mcutgAu3O3asZA';
const LIVE_PORTFOLIO_URL = 'https://port---legacy.hariskumaar-9.workers.dev';

const MAX_API_BODY_BYTES = 8192;
const API_RATE_LIMIT_PER_MIN = 60;
const EXCEL_FAIL_LIMIT_15M = 5;

const BLOCKED_PROBE_PATTERNS = [
  /^\/(\.env|\.git|\.svn|\.hg|\.htaccess|\.htpasswd|wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|adminer|cgi-bin|actuator|server-status|vendor\/phpunit)/i,
  /\.(php|asp|aspx|jsp|cgi|exe|dll|bat|cmd|ps1|sh|msi|vbs|scr)$/i,
];

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://i.ytimg.com",
  "connect-src 'self' https://api.emailjs.com blob: data:",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');

function withSecurityHeaders(response: Response): Response {
  const headers = new Headers(response.headers);
  const isPdf = headers.get('content-type')?.toLowerCase().includes('application/pdf');
  headers.set('Content-Security-Policy', isPdf ? CSP_HEADER.replace("object-src 'none'", "object-src 'self'") : CSP_HEADER);
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-XSS-Protection', '0');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), hid=()'
  );
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set(
    'X-Content-Classification',
    'Non-Commercial Dark Comedy, Parody & Fair-Use (17 U.S.C. 107 / Indian Copyright Act 52)'
  );
  headers.set('Link', '</.well-known/parody-notice.json>; rel="copyright"');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeSpreadsheetCell(value: string): string {
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  // Prevent CSV/Excel formula injection (=, +, -, @, tab, CR)
  return /^[=+\-@\t\r]/.test(cleaned) ? `'${cleaned}` : cleaned;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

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

async function checkRateLimit(
  kv: Env['PORTFOLIO_ANALYTICS'],
  key: string,
  limit: number,
  ttlSeconds: number
): Promise<boolean> {
  const raw = await kv.get(key);
  const count = Number.parseInt(raw || '0', 10) || 0;
  if (count >= limit) return false;
  await kv.put(key, String(count + 1), { expirationTtl: ttlSeconds });
  return true;
}

function detectDeviceName(ua: string, clientModel?: string, clientPlatform?: string, chModel?: string): string {
  const model = sanitizeText((clientModel || chModel || '').replace(/"/g, ''), 64);
  const platform = sanitizeText((clientPlatform || '').replace(/"/g, ''), 32);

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
        sanitizeSpreadsheetCell(v.name),
        sanitizeSpreadsheetCell(v.device),
        sanitizeSpreadsheetCell(v.location),
        sanitizeSpreadsheetCell(v.country),
        String(v.views),
        v.firstSeenAt,
        v.lastSeenAt,
        sanitizeSpreadsheetCell(intent),
        sanitizeSpreadsheetCell(timeline),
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
        name: sanitizeSpreadsheetCell(v.name),
        device: sanitizeSpreadsheetCell(v.device),
        location: sanitizeSpreadsheetCell(v.location),
        act: sanitizeSpreadsheetCell(act),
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
  const s = sanitizeSpreadsheetCell(String(val ?? ''));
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

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return withSecurityHeaders(
    new Response(JSON.stringify(data), {
      status,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        ...extraHeaders,
      },
    })
  );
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
    email: 'hariskuma_ar@zohomail.in',
    from_email: 'hariskuma_ar@zohomail.in',
    reply_to: 'hariskuma_ar@zohomail.in',
    user_email: 'hariskuma_ar@zohomail.in',
    title: `Daily Portfolio Report (${reportDate}): ${stats.uniquePeriodVisitors} visitors / ${stats.periodVisits} views`,
    time: nowIso,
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
    await Promise.all([
      env.PORTFOLIO_ANALYTICS.put('last_report_attempt_at', nowIso),
      env.PORTFOLIO_ANALYTICS.put('last_report_error', `${res.status}: ${errText.slice(0, 300)}`),
    ]);
    return { ok: false, status: res.status, detail: errText };
  }

  await Promise.all([
    env.PORTFOLIO_ANALYTICS.put('period_visits', '0'),
    env.PORTFOLIO_ANALYTICS.put('unique_period_visits', '0'),
    env.PORTFOLIO_ANALYTICS.put('period_countries', JSON.stringify({})),
    env.PORTFOLIO_ANALYTICS.put('period_visitor_logs', JSON.stringify([])),
    env.PORTFOLIO_ANALYTICS.put('last_report_at', nowIso),
    env.PORTFOLIO_ANALYTICS.put('last_report_attempt_at', nowIso),
    env.PORTFOLIO_ANALYTICS.put('last_report_error', ''),
  ]);

  return { ok: true, status: res.status };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Block common malware, ransomware, and CMS exploit probe paths immediately
    if (BLOCKED_PROBE_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
      return jsonResponse({ error: 'Forbidden' }, 403);
    }

    // Restrict HTTP methods strictly
    if (!['GET', 'HEAD', 'POST'].includes(request.method)) {
      return jsonResponse({ error: 'Method Not Allowed' }, 405);
    }

    // Machine-readable Backend & Site-Level Dark Comedy / Parody / Fair-Use Notice
    if (
      (url.pathname === '/.well-known/parody-notice.json' || url.pathname === '/api/disclaimer') &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      return jsonResponse({
        classification: 'Non-Commercial Dark Comedy, Transformative Parody & Fair-Use Portfolio',
        legalBasis: ['17 U.S.C. § 107 (Fair Use / Parody)', 'Indian Copyright Act § 52 (Fair Dealing)'],
        commercialUse: false,
        piracyOrRehosting: false,
        coveredElements: {
          hardwareAndOs: 'Retro 3D workstation & desktop OS parody',
          scaleModelsAndPets: 'Non-commercial 3D fan-art parody sculptures (1:18 Ferrari F40 scale model, retro electronics props, Virtual Felix)',
          booksAndPosters: 'Miniature 3D studio mood-board tributes & transformative visual parodies',
          musicAndVideo: 'Synthesized 8-bit WebAudio parody tribute & official YouTube Embed Player streams only',
        },
        notice:
          'This website is a personal portfolio created for non-commercial purposes. Some content is presented as parody, satire, and dark comedy, and all trademarks, logos, and brand names belong to their respective owners. No copyright infringement is intended.',
      });
    }

    // Per-IPv4/IPv6 rate limiting on all /api/* routes
    if (url.pathname.startsWith('/api/')) {
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const ipHash = (await sha256Hex(`rl:${ip}`)).slice(0, 20);
      const allowed = await checkRateLimit(
        env.PORTFOLIO_ANALYTICS,
        `rl_min:${ipHash}`,
        API_RATE_LIMIT_PER_MIN,
        60
      );
      if (!allowed) {
        return jsonResponse({ error: 'Too Many Requests' }, 429, { 'Retry-After': '60' });
      }
    }

    if (url.pathname === '/api/visit' && request.method === 'POST') {
      const contentLength = Number.parseInt(request.headers.get('content-length') || '0', 10);
      if (contentLength > MAX_API_BODY_BYTES) {
        return jsonResponse({ error: 'Payload Too Large' }, 413);
      }

      let body: {
        visitorName?: string;
        deviceModel?: string;
        platform?: string;
        identifyOnly?: boolean;
      } = {};
      try {
        const rawText = await request.text();
        if (rawText.length > MAX_API_BODY_BYTES) {
          return jsonResponse({ error: 'Payload Too Large' }, 413);
        }
        body = rawText ? JSON.parse(rawText) : {};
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

      const cleanedName = sanitizeText(body.visitorName, 80);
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
      const contentLength = Number.parseInt(request.headers.get('content-length') || '0', 10);
      if (contentLength > MAX_API_BODY_BYTES) {
        return jsonResponse({ error: 'Payload Too Large' }, 413);
      }

      let body: {
        visitorName?: string;
        action?: string;
        target?: string;
      } = {};
      try {
        const rawText = await request.text();
        if (rawText.length > MAX_API_BODY_BYTES) {
          return jsonResponse({ error: 'Payload Too Large' }, 413);
        }
        body = rawText ? JSON.parse(rawText) : {};
      } catch {
        body = {};
      }

      const action = sanitizeText(body.action, 40);
      const target = sanitizeText(body.target, 120);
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
      const cleanedName = sanitizeText(body.visitorName, 80);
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
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const ipHash = (await sha256Hex(`rl_excel:${ip}`)).slice(0, 20);
      const failKey = `rl_excel_fail:${ipHash}`;
      const existingFails = Number.parseInt((await env.PORTFOLIO_ANALYTICS.get(failKey)) || '0', 10) || 0;
      if (existingFails >= EXCEL_FAIL_LIMIT_15M) {
        return jsonResponse({ error: 'Too many invalid attempts' }, 429, { 'Retry-After': '900' });
      }

      const providedKey = url.searchParams.get('key') || '';
      const expectedKey = await getReportAccessKey(env);
      if (!providedKey || !timingSafeEqual(providedKey, expectedKey)) {
        await env.PORTFOLIO_ANALYTICS.put(failKey, String(existingFails + 1), { expirationTtl: 900 });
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

      if (useLive || !snapshot) {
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
        return withSecurityHeaders(
          new Response(csv, {
            status: 200,
            headers: {
              'content-type': 'text/csv; charset=utf-8',
              'content-disposition': `attachment; filename="${filenameBase}.csv"`,
              'cache-control': 'no-store',
            },
          })
        );
      }

      const xls = buildExcelWorkbook(snapshot);
      return withSecurityHeaders(
        new Response(xls, {
          status: 200,
          headers: {
            'content-type': 'application/vnd.ms-excel; charset=utf-8',
            'content-disposition': `attachment; filename="${filenameBase}.xls"`,
            'cache-control': 'no-store',
          },
        })
      );
    }

    if (url.pathname === '/api/report/send-now' && request.method === 'GET') {
      const providedKey = url.searchParams.get('key') || '';
      const expectedKey = await getReportAccessKey(env);
      if (!providedKey || !timingSafeEqual(providedKey, expectedKey)) {
        return jsonResponse({ error: 'Unauthorized report trigger key' }, 401);
      }
      const result = await sendDailyReport(env);
      return jsonResponse({
        ...result,
        excelUrl: `${LIVE_PORTFOLIO_URL}/api/report/excel?key=${expectedKey}`,
      });
    }

    if (url.pathname === '/api/visits' && request.method === 'GET') {
      const [stats, lastAttemptAt, lastError] = await Promise.all([
        getStats(env.PORTFOLIO_ANALYTICS),
        env.PORTFOLIO_ANALYTICS.get('last_report_attempt_at'),
        env.PORTFOLIO_ANALYTICS.get('last_report_error'),
      ]);
      return jsonResponse({
        totalVisits: stats.totalVisits,
        periodVisits: stats.periodVisits,
        uniquePeriodVisitors: stats.uniquePeriodVisitors,
        lastReportAt: stats.lastReportAt,
        lastReportAttemptAt: lastAttemptAt || null,
        lastReportError: lastError || null,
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

    const assetRes = await env.ASSETS.fetch(request);
    return withSecurityHeaders(assetRes);
  },

  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }): Promise<void> {
    ctx.waitUntil(sendDailyReport(env));
  },
};

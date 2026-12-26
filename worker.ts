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
const API_RATE_LIMIT_PER_MIN = 30;
const PAGE_RATE_LIMIT_PER_MIN = 90;
const EXCEL_FAIL_LIMIT_15M = 5;
const GUEST_SESSION_TTL_SEC = 5 * 60; // 5 minutes
const OWNER_SESSION_TTL_SEC = 60 * 60 * 24 * 30; // 30 days
const SESSION_COOKIE_NAME = 'haris_session';

const BLOCKED_SCANNER_UA_PATTERN =
  /\b(sqlmap|nikto|nmap|masscan|zgrab|dirbuster|gobuster|wpscan|acunetix|nessus|hydra|nuclei|metasploit|scrapy|wfuzz|ffuf|feroxbuster|commix|havij|arachni|openvas)\b/i;

const BLOCKED_PROBE_PATTERNS = [
  /^\/(\.env|\.git|\.svn|\.hg|\.htaccess|\.htpasswd|wp-admin|wp-login|wp-content|wp-includes|xmlrpc\.php|phpmyadmin|pma|adminer|cgi-bin|actuator|server-status|vendor\/phpunit)/i,
  /\.(php|asp|aspx|jsp|cgi|exe|dll|bat|cmd|ps1|sh|msi|vbs|scr)$/i,
];

// High-confidence commercial VPN, Tor, and anonymous proxy ASNs & org keywords
// (Cloudflare country code "T1" specifically flags Tor exit nodes)
const VPN_PROXY_ORG_PATTERN =
  /\b(nordvpn|expressvpn|surfshark|proton\s?(ag|vpn)|mullvad|private\s?internet\s?access|cyberghost|windscribe|hide\.me|ipvanish|purevpn|torguard|hotspot\s?shield|tunnelbear|vyprvpn|zenmate|ivpn|airvpn|hide\s?my\s?ass|hidemyass|psiphon|tor\s?exit|m247|datacamp|choopa|vultr|digitalocean|hetzner|ovh\s?(sas|cloud|hosting)?|linode|contabo|frantech|buyvm|leaseweb|psychz|tzulo|hostinger|hostwinds|ionos|kamatera|scaleway|upcloud|colocrossing|quadranet|cogent\s?communications|zenlayer|packethub|worldstream|netcup|dedipath|stark\s?industries|privax|kape\s?technologies|oxio\s?vpn|cloudflare\s?warp)\b/i;

const VPN_PROXY_ASNS = new Set<number>([
  9009, // M247 Ltd (major VPN exit host)
  20473, // Choopa / Vultr
  14061, // DigitalOcean
  24940, // Hetzner
  16276, // OVH
  63949, // Linode / Akamai Connected Cloud
  51167, // Contabo
  53667, // FranTech / BuyVM
  60068, // Datacamp / CDN77 (Proton/Mullvad/VPN exits)
  212238, // Datacamp Limited
  62240, // Clouvider
  396356, // Latitude.sh
  46562, // Performive
  36352, // ColoCrossing
  8100, // QuadraNet
  209854, // Cyberzone / Surfshark
  136787, // Packethub / NordVPN
  206092, // SECURED / Surfshark
]);

function detectVpnOrProxy(request: Request): { blocked: boolean; reason: string } {
  const cf = (request as Request & {
    cf?: { country?: string; asn?: number; asOrganization?: string };
  }).cf;
  if (!cf) return { blocked: false, reason: '' };

  if ((cf.country || '').toUpperCase() === 'T1') {
    return { blocked: true, reason: 'Tor Exit Network (T1)' };
  }

  const asn = typeof cf.asn === 'number' ? cf.asn : 0;
  const org = (cf.asOrganization || '').trim();

  if (asn && VPN_PROXY_ASNS.has(asn)) {
    return { blocked: true, reason: org ? `${org} (AS${asn})` : `Proxy/VPN ASN AS${asn}` };
  }

  if (org && VPN_PROXY_ORG_PATTERN.test(org)) {
    return { blocked: true, reason: org };
  }

  return { blocked: false, reason: '' };
}

function buildVpnBlockedHtml(reason: string): string {
  const safeReason = escapeXml(reason || 'VPN / Anonymous Proxy');
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Access Blocked — VPN Detected</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100dvh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: #000000;
      color: #f4f4f5;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .card {
      max-width: 520px;
      width: 100%;
      border: 2px solid #27272a;
      background: #09090b;
      box-shadow: 6px 6px 0 #18181b;
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 12px;
      border-bottom: 2px solid #27272a;
      background: #111115;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #d8ee57;
    }
    .body {
      padding: 24px;
      line-height: 1.6;
      font-size: 13px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 18px;
      color: #ff5f56;
      text-transform: uppercase;
    }
    p { margin: 0 0 12px; color: #d4d4d8; }
    .tag {
      display: inline-block;
      padding: 4px 8px;
      border: 1px solid #3f3f46;
      background: #000000;
      color: #a1a1aa;
      font-size: 11px;
      margin-bottom: 16px;
    }
    a.btn {
      display: inline-block;
      padding: 8px 14px;
      background: #d8ee57;
      color: #000000;
      font-weight: 700;
      font-size: 12px;
      text-decoration: none;
      border: 2px solid #d8ee57;
    }
    a.btn:hover { background: #ffffff; border-color: #ffffff; }
  </style>
</head>
<body>
  <div class="card">
    <div class="bar">
      <span>HarisOS 7.5 — Security Gate</span>
      <span>HTTP 403</span>
    </div>
    <div class="body">
      <h1>VPN / Proxy Detected</h1>
      <p>This portfolio cannot be viewed over a VPN, Tor exit node, or anonymous datacenter proxy connection.</p>
      <div class="tag">Detected Network: ${safeReason}</div>
      <p>Please disable your VPN or proxy and reload this page to enter the studio.</p>
      <a class="btn" href="/">Reload Page</a>
    </div>
  </div>
</body>
</html>`;
}

function formatIstTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  return `${ist.toISOString().slice(0, 16).replace('T', ' ')} IST`;
}

const CSP_HEADER = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com https://fonts.cdnfonts.com",
  "font-src 'self' https://fonts.gstatic.com https://cdn.fontshare.com https://fonts.cdnfonts.com data:",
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
  headers.set('X-Permitted-Cross-Domain-Policies', 'none');
  headers.set('Origin-Agent-Cluster', '?1');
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

interface SessionPayload {
  role: 'guest' | 'owner';
  iat: number;
  exp: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function signSessionToken(payload: SessionPayload, env: Env): Promise<string> {
  const secretSeed = `${env.EMAILJS_PRIVATE_KEY || 'haris-os-level10-fallback'}:session-hmac-v1`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secretSeed),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const bodyB64 = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(bodyB64));
  return `${bodyB64}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySessionToken(token: string | null, env: Env): Promise<{ valid: boolean; expired: boolean; payload: SessionPayload | null }> {
  if (!token) return { valid: false, expired: false, payload: null };
  const parts = token.split('.');
  if (parts.length !== 2) return { valid: false, expired: false, payload: null };
  const [bodyB64, sigB64] = parts;
  const secretSeed = `${env.EMAILJS_PRIVATE_KEY || 'haris-os-level10-fallback'}:session-hmac-v1`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secretSeed),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const expectedSigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(bodyB64));
  const expectedSigB64 = toBase64Url(new Uint8Array(expectedSigBuf));
  if (!timingSafeEqual(sigB64, expectedSigB64)) {
    return { valid: false, expired: false, payload: null };
  }
  const decoded = fromBase64Url(bodyB64);
  if (!decoded) return { valid: false, expired: false, payload: null };
  try {
    const payload = JSON.parse(new TextDecoder().decode(decoded)) as SessionPayload;
    if (payload.role !== 'guest' && payload.role !== 'owner') {
      return { valid: false, expired: false, payload: null };
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || nowSec >= payload.exp) {
      return { valid: false, expired: true, payload };
    }
    return { valid: true, expired: false, payload };
  } catch {
    return { valid: false, expired: false, payload: null };
  }
}

function readCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function buildSessionCookie(token: string, maxAgeSec: number): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=Strict`;
}

function clearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;
}

async function createSessionCookieHeader(role: 'guest' | 'owner', env: Env): Promise<{ cookie: string; payload: SessionPayload }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = role === 'owner' ? OWNER_SESSION_TTL_SEC : GUEST_SESSION_TTL_SEC;
  const payload: SessionPayload = { role, iat: nowSec, exp: nowSec + ttl };
  const token = await signSessionToken(payload, env);
  return { cookie: buildSessionCookie(token, ttl), payload };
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

  const allLogsSorted = stats.logs.slice().reverse();
  const visitorDetailsBlock =
    allLogsSorted.length > 0
      ? allLogsSorted
          .map((v, idx) => {
            const activities = v.activities || [];
            const intent = summarizeVisitorIntent(activities);
            const timeline = activities.join(' -> ') || 'Initial landing';
            return [
              `Row #${idx + 1}`,
              `  Visitor Name : ${v.name}`,
              `  Device Model : ${v.device}`,
              `  Location     : ${v.location} (${v.country})`,
              `  Total Views  : ${v.views}`,
              `  First Seen   : ${formatIstTimestamp(v.firstSeenAt)}`,
              `  Last Seen    : ${formatIstTimestamp(v.lastSeenAt)}`,
              `  AI Summary   : ${intent}`,
              `  Timeline     : ${timeline}`,
            ].join('\n');
          })
          .join('\n----------------------------------------------------------------\n')
      : 'No visitor details recorded during the last 24 hours.';

  // Built-in Excel-ready CSV sheet directly inside the email body (copy/paste into Excel or Google Sheets)
  const inbuiltCsvRows = buildCsvReport(snapshot).replace(/^\uFEFF/, '');

  const reportBodyRaw = [
    `================================================================`,
    `HARISOS DAILY PORTFOLIO REPORT — INBUILT EXCEL SUMMARY`,
    `================================================================`,
    `Report Date (IST):         ${formatIstTimestamp(nowIso)}`,
    `Previous Report (UTC):     ${stats.lastReportAt || 'First daily report'}`,
    `Unique Visitors (24h):     ${stats.uniquePeriodVisitors}`,
    `Total Views (24h):         ${stats.periodVisits}`,
    `Lifetime Portfolio Views:  ${stats.totalVisits}`,
    `Top Visitor Countries:     ${topCountries || 'None'}`,
    `VPN / Proxy Blocking:      ENABLED (known VPN, Tor & datacenter ASNs)`,
    ``,
    `================================================================`,
    `SHEET 1 — VISITOR DETAILS (ALL ${allLogsSorted.length} RECORDED)`,
    `================================================================`,
    visitorDetailsBlock,
    ``,
    `================================================================`,
    `SHEET 2 — INBUILT EXCEL / CSV DATA (SELECT & PASTE INTO EXCEL)`,
    `================================================================`,
    inbuiltCsvRows,
    ``,
    `================================================================`,
    `OPTIONAL BACKUP DOWNLOAD LINKS`,
    `================================================================`,
    `Excel (.xls): ${excelDownloadUrl}`,
    `CSV (.csv):   ${csvDownloadUrl}`,
    `Live Site:    ${LIVE_PORTFOLIO_URL}`,
    ``,
    `Note: Browsers cannot read mobile IMEI numbers or device-owner names for OS privacy/security.`,
  ].join('\n');

  // Guard against EmailJS's ~50 KB payload cap on very high-traffic days
  const reportBody =
    reportBodyRaw.length > 42000
      ? `${reportBodyRaw.slice(0, 41200)}\n\n...[Truncated inside email to stay within EmailJS 50KB limit]\nFull Excel (.xls): ${excelDownloadUrl}\nFull CSV (.csv):   ${csvDownloadUrl}`
      : reportBodyRaw;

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

    // Block known malware, ransomware, and CMS exploit probe paths immediately
    if (BLOCKED_PROBE_PATTERNS.some((pattern) => pattern.test(url.pathname))) {
      return jsonResponse({ error: 'Forbidden' }, 403);
    }

    // Block automated vulnerability scanners / exploit tools by User-Agent
    const reqUa = request.headers.get('user-agent') || '';
    if (reqUa && BLOCKED_SCANNER_UA_PATTERN.test(reqUa)) {
      return jsonResponse({ error: 'Forbidden' }, 403);
    }

    // Restrict HTTP methods strictly
    if (!['GET', 'HEAD', 'POST'].includes(request.method)) {
      return jsonResponse({ error: 'Method Not Allowed' }, 405);
    }

    // Strict CSRF origin validation on all POST /api/* endpoints
    if (request.method === 'POST' && url.pathname.startsWith('/api/')) {
      const origin = request.headers.get('origin');
      if (origin && origin !== url.origin) {
        return jsonResponse({ error: 'Cross-origin request blocked' }, 403);
      }
    }

    // Block known VPN, Tor exit node, and datacenter proxy connections from viewing the site
    // (Allow owner report endpoints and well-known legal/metadata routes so automation keeps working)
    const isExemptFromVpnBlock =
      url.pathname.startsWith('/api/report/') ||
      url.pathname === '/api/visits' ||
      url.pathname === '/api/disclaimer' ||
      url.pathname.startsWith('/.well-known/') ||
      url.pathname === '/favicon.svg' ||
      url.pathname === '/robots.txt';
    if (!isExemptFromVpnBlock) {
      const vpnCheck = detectVpnOrProxy(request);
      if (vpnCheck.blocked) {
        if (url.pathname.startsWith('/api/')) {
          return jsonResponse(
            { error: 'Access blocked: please disable VPN or proxy to view this portfolio.' },
            403
          );
        }
        return withSecurityHeaders(
          new Response(buildVpnBlockedHtml(vpnCheck.reason), {
            status: 403,
            headers: {
              'content-type': 'text/html; charset=utf-8',
              'cache-control': 'no-store',
            },
          })
        );
      }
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

    // Per-IPv4/IPv6 rate limiting on all /api/* routes (Level 10: 30/min) and HTML pages (90/min)
    const clientIp = request.headers.get('cf-connecting-ip') || 'unknown';
    const clientIpHash = (await sha256Hex(`rl:${clientIp}`)).slice(0, 20);
    if (url.pathname.startsWith('/api/')) {
      const allowed = await checkRateLimit(
        env.PORTFOLIO_ANALYTICS,
        `rl_min:${clientIpHash}`,
        API_RATE_LIMIT_PER_MIN,
        60
      );
      if (!allowed) {
        return jsonResponse({ error: 'Too Many Requests' }, 429, { 'Retry-After': '60' });
      }
    } else if (url.pathname === '/' || (request.headers.get('accept') || '').includes('text/html')) {
      const allowed = await checkRateLimit(
        env.PORTFOLIO_ANALYTICS,
        `rl_pg:${clientIpHash}`,
        PAGE_RATE_LIMIT_PER_MIN,
        60
      );
      if (!allowed) {
        return jsonResponse({ error: 'Too Many Requests' }, 429, { 'Retry-After': '60' });
      }
    }

    // Owner bypass cookie (sets 30-day HttpOnly signed cookie so Haris is never timed out)
    if (url.pathname === '/api/owner/unlock' && request.method === 'GET') {
      const providedKey = url.searchParams.get('key') || '';
      const expectedKey = await getReportAccessKey(env);
      if (!providedKey || !timingSafeEqual(providedKey, expectedKey)) {
        return jsonResponse({ error: 'Unauthorized owner key' }, 401);
      }
      const { cookie } = await createSessionCookieHeader('owner', env);
      return withSecurityHeaders(
        new Response(null, {
          status: 302,
          headers: {
            Location: '/',
            'Set-Cookie': cookie,
            'cache-control': 'no-store',
          },
        })
      );
    }

    if (url.pathname === '/api/owner/lock' && request.method === 'GET') {
      return withSecurityHeaders(
        new Response(null, {
          status: 302,
          headers: {
            Location: '/',
            'Set-Cookie': clearSessionCookie(),
            'cache-control': 'no-store',
          },
        })
      );
    }

    // Signed session status endpoint (checks owner vs 5-minute guest timeout)
    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({ ok: true, status: 'healthy', ts: Date.now() }, 200);
    }

    if (url.pathname === '/api/session' && request.method === 'GET') {
      const existingToken = readCookie(request, SESSION_COOKIE_NAME);
      const checked = await verifySessionToken(existingToken, env);
      if (checked.valid && checked.payload) {
        const nowSec = Math.floor(Date.now() / 1000);
        return jsonResponse({
          role: checked.payload.role,
          owner: checked.payload.role === 'owner',
          expired: false,
          expiresAt: checked.payload.role === 'owner' ? null : checked.payload.exp * 1000,
          remainingSec: checked.payload.role === 'owner' ? null : Math.max(0, checked.payload.exp - nowSec),
          securityLevel: 10,
        });
      }
      // Fresh guest session (5 minutes) — also clears any old invalid token
      const { cookie, payload } = await createSessionCookieHeader('guest', env);
      return jsonResponse(
        {
          role: 'guest',
          owner: false,
          expired: false,
          expiresAt: payload.exp * 1000,
          remainingSec: GUEST_SESSION_TTL_SEC,
          securityLevel: 10,
        },
        200,
        { 'Set-Cookie': cookie }
      );
    }

    // Smooth non-reload session refresh (issues a fresh 5-minute guest cookie or keeps owner session)
    if (url.pathname === '/api/session/refresh' && request.method === 'POST') {
      const existingToken = readCookie(request, SESSION_COOKIE_NAME);
      const checked = await verifySessionToken(existingToken, env);
      const nextRole = checked.valid && checked.payload?.role === 'owner' ? 'owner' : 'guest';
      const { cookie, payload } = await createSessionCookieHeader(nextRole, env);
      return jsonResponse(
        {
          role: nextRole,
          owner: nextRole === 'owner',
          expired: false,
          expiresAt: nextRole === 'owner' ? null : payload.exp * 1000,
          remainingSec: nextRole === 'owner' ? null : GUEST_SESSION_TTL_SEC,
          securityLevel: 10,
        },
        200,
        { 'Set-Cookie': cookie }
      );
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
      const sessionCheck = await verifySessionToken(readCookie(request, SESSION_COOKIE_NAME), env);
      if (sessionCheck.expired) {
        return jsonResponse({ error: 'Session expired' }, 401);
      }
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
    const securedRes = withSecurityHeaders(assetRes);
    if (
      securedRes.ok &&
      (url.pathname.startsWith('/models/') ||
        url.pathname.startsWith('/textures/') ||
        url.pathname.startsWith('/posters/') ||
        url.pathname.startsWith('/presentations/'))
    ) {
      const cachedHeaders = new Headers(securedRes.headers);
      cachedHeaders.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
      return new Response(securedRes.body, {
        status: securedRes.status,
        statusText: securedRes.statusText,
        headers: cachedHeaders,
      });
    }
    return securedRes;
  },

  async scheduled(_controller: unknown, env: Env, ctx: { waitUntil: (p: Promise<unknown>) => void }): Promise<void> {
    ctx.waitUntil(sendDailyReport(env));
  },
};

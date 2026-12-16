export interface SessionActivity {
  action: string;
  target: string;
  time: string;
}

const SESSION_KEY = 'haris_session_activities';

export function getSessionActivities(): SessionActivity[] {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function trackPortfolioActivity(action: string, target: string): Promise<void> {
  const now = new Date();
  const time = now.toISOString().slice(11, 19); // HH:MM:SS UTC

  try {
    const existing = getSessionActivities();
    const last = existing[existing.length - 1];
    if (!last || last.action !== action || last.target !== target) {
      const next = [...existing.slice(-24), { action, target, time }];
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    }
  } catch {
    // Ignore storage errors
  }

  try {
    const visitorName = window.localStorage.getItem('haris_visitor_name') || undefined;
    await fetch('/api/activity', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        visitorName,
        action,
        target,
      }),
      keepalive: true,
    });
  } catch {
    // Ignore network errors in local dev without Wrangler worker
  }
}

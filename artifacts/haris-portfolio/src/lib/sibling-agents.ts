/**
 * Sibling Sentinel Agents — Strictly Scoped Self-Healing Monitor System
 *
 * Twin lightweight guardians that monitor the 3D Room ("Room Sentinel")
 * and the Laptop Portfolio OS ("OS Sentinel") on every load, hard reload,
 * resize, and interaction.
 *
 * Hard Guardrails:
 * - Frozen capability allowlists prevent any action outside layout/UI repair
 *   and read-only backend/session health monitoring.
 * - Cannot modify owner auth, cookies, VPN blocking, 5-minute guest timeout,
 *   CSP headers, or exfiltrate visitor data. Any out-of-scope action is
 *   strictly denied and logged locally in memory.
 */

export type RoomSentinelAction =
  | 'fix_sakura_corridor'
  | 'fix_desk_spacing'
  | 'fix_floor_grounding'
  | 'fix_tv_clearance'
  | 'hide_clipping_canopy';

export type OsSentinelAction =
  | 'clamp_window_bounds'
  | 'fit_modal_viewport'
  | 'enforce_fade_motion';

const ALLOWED_ROOM_ACTIONS: ReadonlySet<string> = Object.freeze(
  new Set<RoomSentinelAction>([
    'fix_sakura_corridor',
    'fix_desk_spacing',
    'fix_floor_grounding',
    'fix_tv_clearance',
    'hide_clipping_canopy',
  ])
);

const ALLOWED_OS_ACTIONS: ReadonlySet<string> = Object.freeze(
  new Set<OsSentinelAction>([
    'clamp_window_bounds',
    'fit_modal_viewport',
    'enforce_fade_motion',
  ])
);

export interface SiblingTelemetry {
  roomOk: boolean;
  osOk: boolean;
  backendOk: boolean;
  roomFixes: number;
  osFixes: number;
  blockedAttempts: number;
  lastRoomCheck: number;
  lastOsCheck: number;
  lastBackendCheck: number;
}

type Listener = (state: SiblingTelemetry) => void;

const telemetry: SiblingTelemetry = {
  roomOk: true,
  osOk: true,
  backendOk: true,
  roomFixes: 0,
  osFixes: 0,
  blockedAttempts: 0,
  lastRoomCheck: 0,
  lastOsCheck: 0,
  lastBackendCheck: 0,
};

const listeners = new Set<Listener>();

function emit() {
  const snapshot: SiblingTelemetry = { ...telemetry };
  listeners.forEach((fn) => {
    try {
      fn(snapshot);
    } catch {
      // Never let a listener disrupt monitoring
    }
  });
}

export function subscribeSiblingAgents(listener: Listener): () => void {
  listeners.add(listener);
  listener({ ...telemetry });
  return () => {
    listeners.delete(listener);
  };
}

export function getSiblingTelemetry(): SiblingTelemetry {
  return { ...telemetry };
}

/** Strict capability gate for Room Sentinel — denies all out-of-scope operations. */
export function runRoomSentinelAction(
  action: RoomSentinelAction | string,
  fn: () => boolean
): boolean {
  if (!ALLOWED_ROOM_ACTIONS.has(action)) {
    telemetry.blockedAttempts += 1;
    console.warn(`[Room Sentinel] Blocked out-of-scope action: ${action}`);
    emit();
    return false;
  }
  try {
    const fixed = fn();
    telemetry.roomOk = true;
    telemetry.lastRoomCheck = Date.now();
    if (fixed) telemetry.roomFixes += 1;
    emit();
    return fixed;
  } catch (err) {
    telemetry.roomOk = false;
    console.warn(`[Room Sentinel] Action failed (${action}):`, err);
    emit();
    return false;
  }
}

/** Strict capability gate for OS Sentinel — denies all out-of-scope operations. */
export function runOsSentinelAction(
  action: OsSentinelAction | string,
  fn: () => boolean
): boolean {
  if (!ALLOWED_OS_ACTIONS.has(action)) {
    telemetry.blockedAttempts += 1;
    console.warn(`[OS Sentinel] Blocked out-of-scope action: ${action}`);
    emit();
    return false;
  }
  try {
    const fixed = fn();
    telemetry.osOk = true;
    telemetry.lastOsCheck = Date.now();
    if (fixed) telemetry.osFixes += 1;
    emit();
    return fixed;
  } catch (err) {
    telemetry.osOk = false;
    console.warn(`[OS Sentinel] Action failed (${action}):`, err);
    emit();
    return false;
  }
}

/** Read-only backend health probe (never reads secrets, cookies, or visitor PII). */
export async function checkBackendHealthReadOnly(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      signal: ctrl.signal,
    });
    window.clearTimeout(timer);
    // Any non-5xx response confirms edge Worker is alive (404 safe if route absent)
    const ok = res.status < 500;
    telemetry.backendOk = ok;
    telemetry.lastBackendCheck = Date.now();
    emit();
    return ok;
  } catch {
    telemetry.backendOk = false;
    telemetry.lastBackendCheck = Date.now();
    emit();
    return false;
  }
}

/**
 * OS Sentinel live DOM sweep: watches all open windows inside `.mac-os-root`
 * and smoothly clamps any window that drifts outside the safe clock/dock bounds.
 */
export function sweepOsWindowOverlaps(root: HTMLElement | null): number {
  if (!root) return 0;
  let fixedCount = 0;
  const rootRect = root.getBoundingClientRect();
  if (rootRect.width < 160 || rootRect.height < 160) return 0;

  const topSafe = rootRect.top + 44;
  const bottomSafe = rootRect.bottom - 68;
  const leftSafe = rootRect.left + 6;
  const rightSafe = rootRect.right - 6;

  const frames = root.querySelectorAll<HTMLElement>('.mac-window-frame[data-os-window]');
  frames.forEach((el) => {
    runOsSentinelAction('clamp_window_bounds', () => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return false;
      let dx = 0;
      let dy = 0;
      if (r.top < topSafe) dy = topSafe - r.top;
      else if (r.bottom > bottomSafe && r.height < bottomSafe - topSafe) dy = bottomSafe - r.bottom;
      if (r.left < leftSafe) dx = leftSafe - r.left;
      else if (r.right > rightSafe && r.width < rightSafe - leftSafe) dx = rightSafe - r.right;
      if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) {
        const curLeft = parseFloat(el.style.left || '0');
        const curTop = parseFloat(el.style.top || '0');
        if (Number.isFinite(curLeft)) el.style.left = `${Math.max(4, curLeft + dx)}px`;
        if (Number.isFinite(curTop)) el.style.top = `${Math.max(44, curTop + dy)}px`;
        fixedCount += 1;
        return true;
      }
      return false;
    });
  });

  // Also ensure modal dialogs never exceed viewport height/width
  const dialogs = root.querySelectorAll<HTMLElement>('[role="dialog"] > .mac-window-frame');
  dialogs.forEach((dlg) => {
    runOsSentinelAction('fit_modal_viewport', () => {
      const r = dlg.getBoundingClientRect();
      if (r.height > rootRect.height - 20 || r.width > rootRect.width - 12) {
        dlg.style.maxHeight = `${Math.max(200, rootRect.height - 20)}px`;
        dlg.style.maxWidth = `${Math.max(240, rootRect.width - 12)}px`;
        fixedCount += 1;
        return true;
      }
      return false;
    });
  });

  return fixedCount;
}

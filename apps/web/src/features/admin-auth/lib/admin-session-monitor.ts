import type { SessionResponse } from "@repo/contracts";

export const adminSessionActivityIntervalMs = 4 * 60 * 1000;
const refreshAfterIdleMs = 10 * 60 * 1000;

type SessionMonitorOptions = {
  getSession: () => Promise<SessionResponse>;
  refresh: (activity: boolean) => Promise<SessionResponse>;
  isUnauthorized: (error: unknown) => boolean;
  onSession: (session: SessionResponse) => void;
  onExpired: () => void;
  onError: () => void;
  now?: () => number;
};

export function createAdminSessionMonitor(options: SessionMonitorOptions) {
  const now = options.now ?? Date.now;
  let active = true;
  let refreshing = false;
  let checking = false;
  let activity = false;
  let lastValidatedAt = now();

  function acceptSession(session: SessionResponse) {
    if (!active) return;
    lastValidatedAt = now();
    options.onSession(session);
  }

  async function refresh(includeActivity: boolean) {
    if (!active || refreshing) return;
    refreshing = true;
    if (includeActivity) activity = false;
    try {
      acceptSession(await options.refresh(includeActivity));
    } catch (error) {
      if (includeActivity) activity = true;
      if (active) {
        if (options.isUnauthorized(error)) {
          active = false;
          options.onExpired();
        } else options.onError();
      }
    } finally {
      refreshing = false;
    }
  }

  async function load() {
    if (!active || checking || refreshing) return;
    checking = true;
    try {
      acceptSession(await options.getSession());
    } catch (error) {
      if (active) {
        if (options.isUnauthorized(error)) await refresh(false);
        else options.onError();
      }
    } finally {
      checking = false;
    }
  }

  function recordActivity() {
    if (!active) return;
    activity = true;
    if (now() - lastValidatedAt >= refreshAfterIdleMs) void refresh(true);
  }

  function tick(visible: boolean) {
    if (visible && activity) void refresh(true);
  }

  return {
    load,
    recordActivity,
    tick,
    dispose: () => {
      active = false;
    },
  };
}

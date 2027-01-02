export type AuthSyncScope = "user" | "admin";

export interface AuthSignOutEvent {
  type: "sign-out";
  scope: AuthSyncScope;
  timestamp: number;
}

const channelName = (scope: AuthSyncScope) => `property-portal:auth-sync:${scope}`;
const storageKey = (scope: AuthSyncScope) => `property-portal:auth-sync:${scope}`;

function parseSignOutEvent(value: unknown, scope: AuthSyncScope): AuthSignOutEvent | null {
  if (typeof value !== "object" || value === null) return null;
  const candidate = value as Record<string, unknown>;
  if (candidate.type !== "sign-out" || candidate.scope !== scope) return null;
  if (typeof candidate.timestamp !== "number" || !Number.isFinite(candidate.timestamp)) return null;
  return { type: "sign-out", scope, timestamp: candidate.timestamp };
}

function supportsBroadcastChannel(): boolean {
  return typeof window !== "undefined" && typeof window.BroadcastChannel === "function";
}

export function broadcastSignOut(scope: AuthSyncScope): void {
  if (typeof window === "undefined") return;
  const event: AuthSignOutEvent = { type: "sign-out", scope, timestamp: Date.now() };

  if (supportsBroadcastChannel()) {
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel(channelName(scope));
      channel.postMessage(event);
      return;
    } catch {
      // Fall back to the storage event when BroadcastChannel cannot be used.
    } finally {
      channel?.close();
    }
  }

  try {
    window.localStorage.setItem(storageKey(scope), JSON.stringify(event));
  } catch {
    // Storage can be unavailable or blocked; sign-out still completes locally.
  }
}

export function subscribeToSignOut(scope: AuthSyncScope, listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  if (supportsBroadcastChannel()) {
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel(channelName(scope));
      channel.onmessage = (message) => {
        if (parseSignOutEvent(message.data, scope)) listener();
      };
      return () => {
        channel?.close();
      };
    } catch {
      channel?.close();
    }
  }

  const key = storageKey(scope);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key || event.newValue === null) return;
    try {
      if (parseSignOutEvent(JSON.parse(event.newValue), scope)) listener();
    } catch {
      // Ignore malformed or unrelated storage values.
    }
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

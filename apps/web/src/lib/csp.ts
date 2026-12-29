export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function getHttpsOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol !== "https:" ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    ) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

const bucketNamePattern = /^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/;

function getAllowedImageOrigins(): string[] {
  const origins = new Set<string>();

  const publicMediaOrigin = getHttpsOrigin(process.env.PUBLIC_MEDIA_BASE_URL);
  if (publicMediaOrigin) {
    origins.add(publicMediaOrigin);
  }

  const r2Origin = getHttpsOrigin(process.env.R2_ENDPOINT);
  if (r2Origin) {
    origins.add(r2Origin);
    // Presigned R2 URLs use virtual-hosted style (<bucket>.<account>.r2.cloudflarestorage.com).
    const parsed = new URL(r2Origin);
    for (const bucketVar of [process.env.PRIVATE_LISTING_UPLOADS_BUCKET, process.env.PRIVATE_EVIDENCE_BUCKET]) {
      const bucket = bucketVar?.trim();
      if (bucket && bucketNamePattern.test(bucket)) {
        origins.add(`https://${bucket}.${parsed.host}`);
      }
    }
  }

  return [...origins];
}

function getWebSocketOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }
    return `${parsed.protocol === "https:" ? "wss:" : "ws:"}//${parsed.host}`;
  } catch {
    return null;
  }
}

export interface CspOptions {
  isDevelopment?: boolean;
  requestOrigin?: string;
}

export function buildContentSecurityPolicy(nonce: string, options: CspOptions = {}): string {
  const isDevelopment = options.isDevelopment ?? process.env.NODE_ENV === "development";

  const scriptSrc = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
  if (isDevelopment) {
    // Next.js development mode and React Refresh require eval.
    scriptSrc.push("'unsafe-eval'");
  }

  const connectSrc = ["'self'"];
  if (isDevelopment) {
    // Next.js HMR connects to a WebSocket on the request origin; do not allow
    // arbitrary ws:/wss: hosts.
    const webSocketOrigin = getWebSocketOrigin(options.requestOrigin);
    if (webSocketOrigin) {
      connectSrc.push(webSocketOrigin);
    }
  }

  const imgSrc = ["'self'", "blob:", "data:", ...getAllowedImageOrigins()];

  // Element styles require the request nonce in production. The empty-style
  // hash permits CSSOM-bootstrapped <style></style> tags without allowing
  // arbitrary inline CSS text. Next.js dev overlay injects un-nonced <style>
  // tags at runtime, so development mode allows 'unsafe-inline'.
  const styleSrc = isDevelopment ? ["'self'", "'unsafe-inline'"] : ["'self'", `'nonce-${nonce}'`];

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    "script-src-attr 'none'",
    `style-src ${styleSrc.join(" ")}`,
    "style-src-attr 'unsafe-inline'",
    `img-src ${imgSrc.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc.join(" ")}`,
    "media-src 'self'",
    "frame-src 'none'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (!isDevelopment) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

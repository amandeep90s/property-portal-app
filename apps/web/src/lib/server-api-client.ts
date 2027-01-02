import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";

import { cookies, headers as requestHeaders } from "next/headers";

import { createApiClient } from "@repo/api-client";

const defaultApiOrigin = "http://127.0.0.1:3001";
const apiV1Prefix = "/api/v1";

function getApiBaseUrl() {
  const value = process.env.API_BASE_URL ?? defaultApiOrigin;
  const url = new URL(value);
  const configuredPath = url.pathname.replace(/\/+$/, "") || "/";
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (configuredPath !== "/" && configuredPath !== apiV1Prefix) ||
    url.search ||
    url.hash
  ) {
    throw new Error("API_BASE_URL must be an HTTP(S) origin, optionally ending in /api/v1");
  }
  if (
    process.env.NODE_ENV === "production" &&
    url.protocol !== "https:" &&
    !["localhost", "127.0.0.1"].includes(url.hostname)
  ) {
    throw new Error("Production API connections must use HTTPS");
  }
  return `${url.origin}${apiV1Prefix}`;
}

const sessionCookieNames = new Set(["property_access", "property_refresh"]);

async function forwardCookies() {
  const store = await cookies();
  const values = new Map(
    store
      .getAll()
      .filter(({ name }) => sessionCookieNames.has(name))
      .map(({ name, value }) => [name, value]),
  );
  return [...values].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function createTrustedClientHeaders(headers: Headers) {
  const secret = process.env.AUTH_PROXY_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("AUTH_PROXY_SECRET must contain at least 32 bytes");
  }

  const incomingHeaders = await requestHeaders();
  const forwardedIp = incomingHeaders.get("x-forwarded-for");
  const ip = forwardedIp || (process.env.NODE_ENV === "production" ? "" : "127.0.0.1");
  if (!isIP(ip)) {
    throw new Error("The trusted proxy must supply exactly one client IP");
  }

  const timestamp = Date.now().toString();
  const signature = createHmac("sha256", secret).update(`${timestamp}:${ip}`).digest("hex");
  headers.set("x-auth-client-ip", ip);
  headers.set("x-auth-client-time", timestamp);
  headers.set("x-auth-client-signature", signature);
}

async function applyApiCookies(response: Response) {
  const setCookies = response.headers.getSetCookie();
  if (setCookies.length === 0) return;

  const store = await cookies();
  for (const setCookie of setCookies) {
    const [pair, ...attributes] = setCookie.split(";");
    const separator = pair?.indexOf("=") ?? -1;
    if (separator < 1) continue;

    const name = pair.slice(0, separator).trim();
    if (!sessionCookieNames.has(name)) continue;
    const value = pair.slice(separator + 1).trim();
    const attribute = (key: string) =>
      attributes
        .find((item) => item.trim().toLowerCase().startsWith(`${key.toLowerCase()}=`))
        ?.split("=")
        .slice(1)
        .join("=")
        .trim();
    const originalPath = attribute("Path") ?? "/";
    const maxAge = attribute("Max-Age");
    const expires = attribute("Expires");
    const isCleared =
      maxAge !== undefined ? Number(maxAge) <= 0 : expires !== undefined && Date.parse(expires) <= Date.now();
    const options = {
      httpOnly: attributes.some((item) => item.trim().toLowerCase() === "httponly"),
      secure: attributes.some((item) => item.trim().toLowerCase() === "secure"),
      sameSite: "strict" as const,
      path: originalPath,
      ...(maxAge && Number.isFinite(Number(maxAge)) ? { maxAge: Number(maxAge) } : {}),
      ...(isCleared ? { expires: new Date(0), maxAge: 0 } : {}),
    };

    store.set(name, isCleared ? "" : value, options);
    // Server actions run on application routes, so API-scoped cookies would not
    // be sent back to them by the browser. Keep a root-scoped HttpOnly copy for
    // the BFF and preserve the API path to correctly clear pre-proxy sessions.
    store.set(name, isCleared ? "" : value, { ...options, path: "/" });
  }
}

type NextFetchInit = RequestInit & {
  next?: { revalidate?: number | false; tags?: string[] };
};

function hasExplicitCacheConfig(init: NextFetchInit | undefined): boolean {
  if (!init) return false;
  if (init.cache !== undefined) return true;
  return init.next?.revalidate !== undefined || init.next?.tags !== undefined;
}

function isSharedCacheRequest(init: NextFetchInit | undefined): boolean {
  if (!init) return false;
  if (init.cache === "force-cache" || init.cache === "only-if-cached") return true;
  if (init.next?.tags !== undefined) return true;
  const revalidate = init.next?.revalidate;
  return revalidate === false || (typeof revalidate === "number" && revalidate > 0);
}

const apiClient = createApiClient({
  baseUrl: getApiBaseUrl(),
  fetcher: async (input, init) => {
    const requestInit = init as NextFetchInit | undefined;
    const sharedCache = isSharedCacheRequest(requestInit);
    const headers = new Headers(requestInit?.headers);

    if (sharedCache) {
      // Cached responses are shared across users and cannot vary by caller.
      if (requestInit?.credentials !== "omit") {
        throw new Error("Shared API cache requests must omit credentials");
      }
      headers.delete("Cookie");
      headers.delete("Authorization");
    } else {
      await createTrustedClientHeaders(headers);
      if (requestInit?.credentials !== "omit") {
        const cookieHeader = await forwardCookies();
        if (cookieHeader) headers.set("Cookie", cookieHeader);
      }
    }

    const timeoutSignal = AbortSignal.timeout(15_000);
    const signal = requestInit?.signal ? AbortSignal.any([requestInit.signal, timeoutSignal]) : timeoutSignal;

    const response = await fetch(input, {
      ...requestInit,
      headers,
      ...(hasExplicitCacheConfig(requestInit) ? {} : { cache: "no-store" as const }),
      redirect: "error",
      signal,
    });
    if (!sharedCache) await applyApiCookies(response);
    return response;
  },
});

export { apiClient };

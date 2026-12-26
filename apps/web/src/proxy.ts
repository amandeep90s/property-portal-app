import { type NextRequest, NextResponse } from "next/server";

import { buildContentSecurityPolicy, generateCspNonce } from "@/lib/csp";

const protectedPrefixes = [
  "/dashboard",
  "/account",
  "/saved-listings",
  "/saved-searches",
  "/viewing-requests",
  "/seller",
  "/provider",
];

function isProtectedPath(pathname: string): boolean {
  if (protectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return true;
  }
  if (pathname === "/admin") return true;
  if (pathname.startsWith("/admin/")) {
    return pathname !== "/admin/login" && !pathname.startsWith("/admin/login/");
  }
  return false;
}

function getRequestOrigin(request: NextRequest): string {
  const host = request.headers.get("host")?.trim();
  if (host) {
    try {
      return new URL(`${request.nextUrl.protocol}//${host}`).origin;
    } catch {
      // Fall back to the origin parsed by Next.js for malformed Host headers.
    }
  }
  return request.nextUrl.origin;
}

export function proxy(request: NextRequest) {
  const nonce = generateCspNonce();
  const cspHeader = buildContentSecurityPolicy(nonce, { requestOrigin: getRequestOrigin(request) });

  const hasSessionCookie =
    Boolean(request.cookies.get("property_access")?.value) || Boolean(request.cookies.get("property_refresh")?.value);

  // Presence is only an optimistic route gate; the API validates the session
  // and permissions. Allow refresh-only sessions to resume after access expiry.
  if (isProtectedPath(request.nextUrl.pathname) && !hasSessionCookie) {
    const signInPath =
      request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/")
        ? "/admin/login"
        : "/login";
    const redirectResponse = NextResponse.redirect(new URL(signInPath, request.url));
    redirectResponse.headers.set("Content-Security-Policy", cspHeader);
    redirectResponse.headers.set("Content-Type", "text/html; charset=utf-8");
    redirectResponse.headers.set("Cache-Control", "no-store");
    return redirectResponse;
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", cspHeader);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
  response.headers.set("Content-Security-Policy", cspHeader);
  return response;
}

export const config = {
  matcher: [
    // Apply CSP to HTML/page routes while skipping static assets and image optimization.
    // Keep bare /_next/static paths eligible so their 404 document also receives CSP.
    "/((?!_next/static/.|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2|css|js|map)$).*)",
  ],
};

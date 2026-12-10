import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  // Presence is only an optimistic route gate; the API validates the session
  // and permissions. Allow refresh-only sessions to resume after access expiry.
  if (request.cookies.get("property_access")?.value || request.cookies.get("property_refresh")?.value) {
    return NextResponse.next();
  }

  const signInPath =
    request.nextUrl.pathname === "/admin" || request.nextUrl.pathname.startsWith("/admin/") ? "/admin/login" : "/login";
  return NextResponse.redirect(new URL(signInPath, request.url));
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/account/:path*",
    "/saved-listings/:path*",
    "/saved-searches/:path*",
    "/viewing-requests/:path*",
    "/seller/:path*",
    "/provider/:path*",
    "/admin",
    "/admin/((?!login(?:/|$)).*)",
  ],
};

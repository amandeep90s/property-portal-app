const userProtectedPrefixes = [
  "/dashboard",
  "/account",
  "/saved-listings",
  "/saved-searches",
  "/viewing-requests",
  "/seller",
  "/provider",
] as const;

export function isUserProtectedPath(pathname: string): boolean {
  return userProtectedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isAdminProtectedPath(pathname: string): boolean {
  if (pathname === "/admin") return true;
  if (pathname.startsWith("/admin/")) {
    return pathname !== "/admin/login" && !pathname.startsWith("/admin/login/");
  }
  return false;
}

export function isProtectedPath(pathname: string): boolean {
  return isUserProtectedPath(pathname) || isAdminProtectedPath(pathname);
}

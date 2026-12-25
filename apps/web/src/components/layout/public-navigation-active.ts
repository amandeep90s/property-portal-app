export function isPublicNavigationActive(
  pathname: string,
  href: "/" | "/listings" | "/goods" | "/services" | "/dealers",
) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isPublicNavigationActive(
  pathname: string,
  href: "/" | "/listings" | "/goods" | "/services" | "/agents-dealers",
) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isPublicNavigationActive(pathname: string, href: "/" | "/services") {
  if (href === "/") return pathname === "/" || pathname.startsWith("/listings/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isPublicNavigationActive(pathname: string, href: "/" | "/goods" | "/services") {
  if (href === "/") return pathname === "/" || pathname.startsWith("/listings/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

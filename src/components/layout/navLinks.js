export const NAV_LINKS = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/market", label: "Markets", icon: "markets" },
  { href: "/discover", label: "Discover", icon: "discover" },
  { href: "/compare", label: "Compare", icon: "compare" },
  { href: "/watchlist", label: "Watchlist", icon: "watchlist" },
];

export const MOBILE_NAV_LINKS = NAV_LINKS.filter((link) => link.href !== "/watchlist");

export function isActivePath(pathname, href) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
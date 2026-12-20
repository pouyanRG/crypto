export const NAV_LINKS = [
  { href: "/", label: "Dashboard", icon: "dashboard" },
  { href: "/market", label: "Markets", icon: "markets" },
  { href: "/exchanges", label: "Exchanges", icon: "bank" },
  { href: "/discover", label: "Discover", icon: "discover" },
  { href: "/compare", label: "Compare", icon: "compare" },
  { href: "/watchlist", label: "Watchlist", icon: "watchlist" },
];

export const MOBILE_NAV_LINKS = NAV_LINKS.filter((link) => link.href !== "/watchlist");

export function isActivePath(pathname, href) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

/* Mobile-only account entry shown left of the market summary title.
   Signed-out users are sent to /login; signed-in users get their profile
   screen later, so /profile is the placeholder destination for now. */
export const ACCOUNT_LINK = {
  signedIn: { href: "/profile", label: "Open your profile" },
  signedOut: { href: "/login", label: "Sign in" },
};

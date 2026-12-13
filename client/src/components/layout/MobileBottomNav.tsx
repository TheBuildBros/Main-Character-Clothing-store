import { useRef, useState } from "react";
import { House, LayoutGrid, Search, Sparkles, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { SearchDrawer } from "./SearchDrawer";

const HIDDEN_CHECKOUT_ROUTES = new Set(["/address", "/confirm", "/payments"]);

export function MobileBottomNav() {
  const [location] = useLocation();
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);

  const pathname = location.split("?")[0].replace(/\/$/, "") || "/";

  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    HIDDEN_CHECKOUT_ROUTES.has(pathname)
  ) {
    return null;
  }

  const isHomeActive = pathname === "/";
  const isCollectionsActive =
    pathname === "/collections" ||
    pathname.startsWith("/shop/") ||
    pathname.startsWith("/limited/");
  const isAboutActive = pathname === "/contacts";
  const isAccountActive =
    pathname === "/account" || pathname.startsWith("/account/");

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <div className="mobile-bottom-nav__bar">
          {/* Position 1: Home */}
          <Link
            href="/"
            aria-current={isHomeActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isHomeActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <House size={19} strokeWidth={isHomeActive ? 2.2 : 1.85} aria-hidden="true" />
            <span>Home</span>
          </Link>

          {/* Position 2: Collections */}
          <Link
            href="/collections"
            aria-current={isCollectionsActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isCollectionsActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <LayoutGrid size={19} strokeWidth={isCollectionsActive ? 2.2 : 1.85} aria-hidden="true" />
            <span>Collections</span>
          </Link>

          {/* Position 3: Central Circular Search Button (replaces reference Stories orb) */}
          <div className="mobile-bottom-nav__center-slot">
            <button
              ref={searchTriggerRef}
              type="button"
              onClick={() => setIsSearchDrawerOpen(true)}
              aria-expanded={isSearchDrawerOpen}
              aria-label="Search products"
              className={`mobile-bottom-nav__search-orb${
                isSearchDrawerOpen ? " is-open" : ""
              }`}
            >
              <Search size={21} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          {/* Position 4: About (links to existing brand & flagship store page /contacts) */}
          <Link
            href="/contacts"
            aria-current={isAboutActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isAboutActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <Sparkles size={19} strokeWidth={isAboutActive ? 2.2 : 1.85} aria-hidden="true" />
            <span>About</span>
          </Link>

          {/* Position 5: Account */}
          <Link
            href="/account"
            aria-current={isAccountActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isAccountActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <UserRound size={19} strokeWidth={isAccountActive ? 2.2 : 1.85} aria-hidden="true" />
            <span>Account</span>
          </Link>
        </div>
      </nav>

      <SearchDrawer
        isOpen={isSearchDrawerOpen}
        onClose={() => setIsSearchDrawerOpen(false)}
        triggerRef={searchTriggerRef}
      />
    </>
  );
}

export default MobileBottomNav;

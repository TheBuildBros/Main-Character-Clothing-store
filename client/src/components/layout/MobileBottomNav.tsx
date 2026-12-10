import { useRef, useState } from "react";
import { House, LayoutGrid, Search, User } from "lucide-react";
import { Link, useLocation } from "wouter";
import { SearchDrawer } from "./SearchDrawer";

export function MobileBottomNav() {
  const [location] = useLocation();
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);

  const pathname = location.split("?")[0].replace(/\/$/, "") || "/";

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return null;
  }

  const isHomeActive = pathname === "/";
  const isCollectionsActive =
    pathname === "/collections" ||
    pathname.startsWith("/shop/") ||
    pathname.startsWith("/limited/");
  const isAccountActive =
    pathname === "/account" || pathname.startsWith("/account/");

  return (
    <>
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <div className="mobile-bottom-nav__bar">
          <Link
            href="/"
            aria-current={isHomeActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isHomeActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <House size={20} aria-hidden="true" />
            <span>Home</span>
          </Link>

          <Link
            href="/collections"
            aria-current={isCollectionsActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isCollectionsActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <LayoutGrid size={20} aria-hidden="true" />
            <span>Collections</span>
          </Link>

          <button
            ref={searchTriggerRef}
            type="button"
            onClick={() => setIsSearchDrawerOpen(true)}
            aria-expanded={isSearchDrawerOpen}
            aria-label="Search"
            className="mobile-bottom-nav__item"
          >
            <Search size={20} aria-hidden="true" />
            <span>Search</span>
          </button>

          <Link
            href="/account"
            aria-current={isAccountActive ? "page" : undefined}
            className={`mobile-bottom-nav__item${
              isAccountActive ? " mobile-bottom-nav__item--active" : ""
            }`}
          >
            <User size={20} aria-hidden="true" />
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

import { useState, useRef } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  Menu,
  Search,
  Bookmark,
  ShoppingBag,
  UserRound,
  Sun,
  Moon,
} from "lucide-react";
import { MobileDrawer } from "./MobileDrawer";
import { SearchDrawer } from "./SearchDrawer";
import { useStore } from "@/store/Storefront";

interface NavbarProps {
  className?: string;
  brandWordmark?: string;
}

export function Navbar({ className = "", brandWordmark = "主人公 文化" }: NavbarProps) {
  const { count, favorites, theme, toggleTheme, openBagDrawer } = useStore();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSearchDrawerOpen, setIsSearchDrawerOpen] = useState(false);
  const searchTriggerRef = useRef<HTMLButtonElement>(null);
  const navContainerRef = useRef<HTMLElement>(null);

  return (
    <>
      <header
        ref={navContainerRef}
        className={`site-header normal-case sticky top-0 z-40 w-full h-14 sm:h-16 bg-white/95 dark:bg-[#07090f]/95 backdrop-blur-md border-b border-black/[0.08] dark:border-white/10 ${className}`}
      >
        <div className="navbar-inner max-w-7xl mx-auto w-full h-full px-3.5 sm:px-6 lg:px-10 flex items-center justify-between gap-2">
          {/* Left: Brand Wordmark */}
          <div className="navbar-brand-wrap flex items-center justify-start min-w-0">
            <Link
              href="/"
              className="brand-logo-link group inline-flex flex-col items-start gap-0.5 min-w-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded-md py-1"
              aria-label="主人公 文化 — main character cultr"
            >
              <span
                className="brand-wordmark brand-ja text-[15px] sm:text-[17px] md:text-[18px] tracking-wide transition-opacity group-hover:opacity-85"
                lang="ja"
              >
                {brandWordmark}
              </span>
              <span className="shop-name-en navbar-shop-name text-foreground/75">
                main character cultr
              </span>
            </Link>
          </div>

          {/* Right: Reference-aligned outline icons (Search, [Theme], Wishlist, [Account], Bag, Menu) */}
          <div className="navbar-actions flex items-center justify-end gap-0.5 sm:gap-1.5 md:gap-2 shrink-0">
            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.93 }}
              ref={searchTriggerRef}
              type="button"
              onClick={() => setIsSearchDrawerOpen(true)}
              className="navbar-icon-btn shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#111111] dark:text-[#e6ebf4] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label="Search products"
            >
              <Search size={20} strokeWidth={1.85} aria-hidden="true" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={toggleTheme}
              className="navbar-icon-btn navbar-desktop-only shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#111111] dark:text-[#e6ebf4] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? (
                <Moon size={19} strokeWidth={1.85} aria-hidden="true" />
              ) : (
                <Sun size={19} strokeWidth={1.85} aria-hidden="true" />
              )}
            </motion.button>

            <Link
              href="/wishlist"
              className="navbar-icon-btn relative shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#111111] dark:text-[#e6ebf4] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label={`Wishlist, ${favorites.length} saved items`}
            >
              <Bookmark size={20} strokeWidth={1.85} aria-hidden="true" />
              {favorites.length > 0 && (
                <span className="navbar-badge" aria-hidden="true">
                  {favorites.length > 99 ? "99+" : favorites.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              className="navbar-icon-btn navbar-desktop-only shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#111111] dark:text-[#e6ebf4] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label="Account"
            >
              <UserRound size={20} strokeWidth={1.85} aria-hidden="true" />
            </Link>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={openBagDrawer}
              className="navbar-icon-btn relative shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#111111] dark:text-[#e6ebf4] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label={`Open shopping bag, ${count} items`}
            >
              <ShoppingBag size={20} strokeWidth={1.85} aria-hidden="true" />
              {count > 0 && (
                <span className="navbar-badge" aria-hidden="true">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="navbar-menu-btn navbar-icon-btn shrink-0 w-10 h-10 rounded-full inline-flex items-center justify-center text-[#111111] dark:text-[#e6ebf4] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label="Open navigation menu"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-navigation-drawer"
            >
              <Menu size={21} strokeWidth={1.9} aria-hidden="true" />
            </motion.button>
          </div>
        </div>
      </header>

      <MobileDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        brandWordmark={brandWordmark}
      />

      <SearchDrawer
        isOpen={isSearchDrawerOpen}
        onClose={() => setIsSearchDrawerOpen(false)}
        triggerRef={searchTriggerRef}
      />
    </>
  );
}

export default Navbar;

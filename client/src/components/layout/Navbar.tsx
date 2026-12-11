import { useState, useRef } from "react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import {
  Menu,
  Search,
  Heart,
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
        className={`sticky top-0 z-40 w-full h-16 sm:h-[72px] bg-white/95 dark:bg-[#07090f]/95 backdrop-blur-md border-b border-black/10 dark:border-white/10 ${className}`}
      >
        <div className="navbar-inner max-w-7xl mx-auto w-full h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-2 md:grid md:grid-cols-3">
          {/* Left: Menu Trigger */}
          <div className="navbar-left flex items-center justify-start gap-3 shrink-0">
            <motion.button
              whileTap={{ scale: 0.94 }}
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="navbar-menu-btn w-10 h-10 -ml-1.5 rounded-full inline-flex items-center justify-center shrink-0 bg-transparent border border-black/10 dark:border-white/15 text-foreground hover:text-[var(--blue)] hover:border-[var(--blue)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label="Open navigation menu"
              aria-expanded={isDrawerOpen}
              aria-controls="mobile-navigation-drawer"
            >
              <Menu size={20} />
            </motion.button>
          </div>

          {/* Center: Brand Wordmark */}
          <div className="navbar-brand-wrap flex items-center justify-start sm:justify-center min-w-0">
            <Link
              href="/"
              className="brand-logo-link group flex flex-col items-center gap-0.5 min-w-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded-full px-2 py-1"
              aria-label="主人公 文化 — main character cultr"
            >
              <span
                className="brand-wordmark brand-ja text-base md:text-lg tracking-widest uppercase transition-transform group-hover:scale-[1.03]"
                lang="ja"
              >
                {brandWordmark}
              </span>
              <span className="shop-name-en navbar-shop-name text-foreground/80">
                main character cultr
              </span>
            </Link>
          </div>

          {/* Right: Actions */}
          <div className="navbar-actions flex items-center justify-end gap-1 sm:gap-2 min-w-0">
            <motion.button
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.93 }}
              ref={searchTriggerRef}
              type="button"
              onClick={() => setIsSearchDrawerOpen(true)}
              className="navbar-icon-btn navbar-mobile-hide shrink-0 w-9 h-9 rounded-full inline-flex items-center justify-center text-foreground/85 hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label="Search products"
            >
              <Search size={18} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={toggleTheme}
              className="navbar-icon-btn navbar-theme-btn shrink-0 w-9 h-9 rounded-full inline-flex items-center justify-center text-foreground/85 hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            >
              {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
            </motion.button>

            <Link
              href="/wishlist"
              className="navbar-icon-btn navbar-wishlist-btn relative shrink-0 w-9 h-9 rounded-full inline-flex items-center justify-center text-foreground/85 hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label={`Wishlist, ${favorites.length} saved items`}
            >
              <Heart size={18} />
              {favorites.length > 0 && (
                <span className="bag-count absolute top-0 right-0 sm:-top-0.5 sm:-right-0.5">
                  {favorites.length}
                </span>
              )}
            </Link>

            <Link
              href="/account"
              className="navbar-icon-btn navbar-mobile-hide shrink-0 w-9 h-9 rounded-full inline-flex items-center justify-center text-foreground/85 hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              aria-label="Account"
            >
              <UserRound size={18} />
            </Link>

            <button
              type="button"
              onClick={openBagDrawer}
              className="bag-link shrink-0 flex items-center gap-1.5 px-3 sm:px-3.5 h-9 rounded-full bg-transparent border border-black/15 dark:border-white/20 text-foreground hover:border-[var(--blue)] hover:text-[var(--blue)] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] group"
              aria-label={`Open shopping bag, ${count} items`}
            >
              <div className="bag-link-inner relative flex items-center gap-1.5">
                <ShoppingBag size={16} />
                <span className="bag-count">{count}</span>
              </div>
              <span className="hidden lg:inline text-[13px] font-semibold ml-0.5">
                Bag
              </span>
            </button>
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

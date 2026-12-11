import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import {
  ArrowLeft,
  BarChart3,
  Boxes,
  Disc,
  History,
  Images,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { trpc } from "@/lib/trpc";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Sales", href: "/admin", icon: BarChart3 },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Inventory", href: "/admin/inventory", icon: Boxes },
  { label: "Hero Carousel", href: "/admin/carousel", icon: Images },
  { label: "Coin carousel", href: "/admin/coin-carousel", icon: Disc },
  { label: "Activity", href: "/admin/activity", icon: History },
];

function getPageTitle(pathname: string): string {
  const clean = pathname.replace(/\/$/, "") || "/admin";
  if (clean.startsWith("/admin/orders/")) {
    return "Order details";
  }
  if (clean === "/admin/products/new") {
    return "New product";
  }
  if (clean.startsWith("/admin/products/")) {
    return "Edit product";
  }
  if (clean.startsWith("/admin/customers/")) {
    return "Customer details";
  }
  if (clean === "/admin/activity") {
    return "Activity log";
  }
  const match = ADMIN_NAV_ITEMS.find((item) => item.href === clean);
  return match ? match.label : "Admin";
}

function SidebarNav({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  const clean = pathname.replace(/\/$/, "") || "/admin";

  return (
    <nav aria-label="Admin navigation" className="flex flex-col gap-1 px-3 py-4">
      {ADMIN_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/admin"
            ? clean === "/admin"
            : clean === item.href || clean.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-display text-xs uppercase tracking-wider transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2 ${
              isActive
                ? "font-bold bg-gradient-to-r from-[#0047ff] to-[#0095ff] text-white shadow-[0_8px_20px_rgba(0,87,255,0.28)]"
                : "font-medium text-foreground/80 hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8"
            }`}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location, setLocation] = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const utils = trpc.useUtils();
  const adminMeQuery = trpc.adminAuth.me.useQuery(undefined, { retry: false });
  const logoutMutation = trpc.adminAuth.logout.useMutation();

  const adminUsername = adminMeQuery.data?.username ?? "admin";
  const pageTitle = getPageTitle(location);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileNavOpen]);

  const handleSignOut = async () => {
    setSignOutError("");
    try {
      await logoutMutation.mutateAsync();
      await utils.adminAuth.me.invalidate();
      setLocation("/admin/login");
    } catch {
      setSignOutError("Unable to sign out. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col w-64 shrink-0 border-r border-[#0057ff]/15 bg-white/85 dark:bg-[#051029]/90 backdrop-blur-xl">
        <div className="h-16 px-5 border-b border-[#0057ff]/15 flex items-center justify-between gap-2">
          <Link
            href="/admin"
            className="flex flex-col items-start gap-0.5 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded-md"
            aria-label="主人公 文化 main character cultr Admin home"
          >
            <span className="brand-wordmark brand-ja text-base" lang="ja">
              主人公 文化
            </span>
            <span className="shop-name-en block text-[7.5px] leading-none tracking-[0.02em] text-muted-foreground whitespace-nowrap">
              main character cultr
            </span>
          </Link>
          <span className="px-2 py-0.5 rounded-full text-[9px] font-display font-semibold uppercase tracking-widest bg-[#0057ff]/12 text-[#0057ff] dark:text-[#6cb8ff] border border-[#0057ff]/20">
            Admin
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          <SidebarNav pathname={location} />
        </div>

        <div className="p-4 border-t border-[#0057ff]/15">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-display font-medium uppercase tracking-wider text-muted-foreground hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to store</span>
          </Link>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-10 bg-white/90 dark:bg-[#051029]/90 backdrop-blur-xl border-b border-[#0057ff]/15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Hamburger Drawer */}
            <div className="md:hidden">
              <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open admin navigation menu"
                    className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-white/80 dark:bg-white/10 border border-[#0057ff]/20 text-foreground hover:text-[#0057ff] dark:hover:text-[#6cb8ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
                  >
                    <Menu size={19} aria-hidden="true" />
                  </button>
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="p-0 w-[82%] max-w-xs bg-white/95 dark:bg-[#051029]/95 backdrop-blur-2xl border-r border-[#0057ff]/20"
                >
                  <SheetHeader className="h-16 px-5 border-b border-[#0057ff]/15 flex-row items-center justify-between space-y-0">
                    <SheetTitle className="flex items-center gap-2 text-base">
                      <span className="flex flex-col items-start gap-0.5 min-w-0">
                        <span className="brand-wordmark brand-ja" lang="ja">
                          主人公 文化
                        </span>
                        <span className="shop-name-en block text-[7.5px] leading-none tracking-[0.02em] text-muted-foreground whitespace-nowrap">
                          main character cultr
                        </span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-display font-semibold uppercase tracking-widest bg-[#0057ff]/12 text-[#0057ff] dark:text-[#6cb8ff]">
                        Admin
                      </span>
                    </SheetTitle>
                  </SheetHeader>
                  <div className="flex-1 overflow-y-auto">
                    <SidebarNav
                      pathname={location}
                      onNavigate={() => setMobileNavOpen(false)}
                    />
                  </div>
                  <div className="p-4 border-t border-[#0057ff]/15">
                    <Link
                      href="/"
                      onClick={() => setMobileNavOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-display font-medium uppercase tracking-wider text-muted-foreground hover:text-[#0057ff] dark:hover:text-[#6cb8ff] hover:bg-[#0057ff]/8 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                    >
                      <ArrowLeft size={15} aria-hidden="true" />
                      <span>Back to store</span>
                    </Link>
                  </div>
                </SheetContent>
              </Sheet>
            </div>

            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight truncate m-0">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <span
              className="hidden sm:inline-block text-xs font-medium text-muted-foreground"
              aria-label="Signed in admin username"
            >
              {adminUsername}
            </span>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={logoutMutation.isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#0057ff]/20 bg-white/80 dark:bg-white/10 font-display text-[11px] font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>{logoutMutation.isPending ? "Signing out..." : "Sign out"}</span>
            </button>
          </div>
        </header>

        {signOutError && (
          <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-10 pt-4">
            <p className="form-alert error m-0" role="alert">
              {signOutError}
            </p>
          </div>
        )}

        {/* Content Area */}
        <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}

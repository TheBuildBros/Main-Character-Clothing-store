import { useEffect, useState } from "react";
import { Search, Users, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  formatIstDate,
  formatIstDateTime,
  formatPaise,
} from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";

type SortOption = "recent" | "spend" | "orders";

interface CustomerRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: "user" | "admin";
  emailVerified: boolean;
  createdAt: Date;
  lastSignedIn: Date;
  orderCount: number;
  totalSpentPaise: number;
}

export default function AdminCustomers() {
  useMeta({
    title: "Admin | main character cultr — Customers",
    robots: "noindex, nofollow",
  });

  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("recent");

  const [extraItems, setExtraItems] = useState<CustomerRow[]>([]);
  const [extraCursor, setExtraCursor] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setExtraItems([]);
    setExtraCursor(null);
    setLoadMoreError("");
  }, [debouncedSearch, sort]);

  const filterInput = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    sort,
    limit: 50,
  };

  const listQuery = trpc.adminCustomers.list.useQuery(filterInput);

  const baseItems = listQuery.data?.items ?? [];
  const items = extraItems.length > 0 ? [...baseItems, ...extraItems] : baseItems;
  const nextCursor =
    extraItems.length > 0 ? extraCursor : listQuery.data?.nextCursor ?? null;

  const handleLoadMore = async () => {
    if (nextCursor === null || loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError("");
    try {
      const page = await utils.adminCustomers.list.fetch({
        ...filterInput,
        cursor: nextCursor,
      });
      setExtraItems((prev) => {
        const seen = new Set([
          ...baseItems.map((i) => i.id),
          ...prev.map((i) => i.id),
        ]);
        const fresh = page.items.filter((i) => !seen.has(i.id));
        return [...prev, ...fresh];
      });
      setExtraCursor(page.nextCursor);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to load more customers.";
      setLoadMoreError(msg);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="eyebrow">CUSTOMER DIRECTORY</span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
          Customers
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground m-0">
          Read-only view of customer profiles, order volume, and lifetime spend (IST).
        </p>
      </div>

      {/* Filters */}
      <section aria-label="Customer filters" className="glass-card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div className="sm:col-span-2">
            <label
              htmlFor="admin-customers-search"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Search name, email, or phone
            </label>
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                id="admin-customers-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customers..."
                className="field-input !pl-9 !pr-9"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear customer search"
                  onClick={() => setSearchInput("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-muted-foreground hover:text-[#0057ff] cursor-pointer bg-transparent border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-customers-sort"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Sort by
            </label>
            <select
              id="admin-customers-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="field-input"
            >
              <option value="recent">Most recent</option>
              <option value="spend">Highest spend</option>
              <option value="orders">Most orders</option>
            </select>
          </div>
        </div>
      </section>

      {(listQuery.isError || loadMoreError) && (
        <div className="form-alert error" role="alert">
          {loadMoreError ||
            listQuery.error?.message ||
            "Unable to load customers."}
        </div>
      )}

      {/* Customer Table */}
      <section className="glass-card overflow-hidden">
        {listQuery.isLoading ? (
          <div className="p-6 space-y-3" aria-label="Loading customers">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-line !h-10 !w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#0057ff]/10 text-[#0057ff] flex items-center justify-center">
              <Users size={20} aria-hidden="true" />
            </div>
            <p className="font-display text-base font-bold text-foreground m-0">
              No customers found
            </p>
            <p className="text-xs text-muted-foreground m-0">
              {debouncedSearch
                ? "Try a different name, email, or phone query."
                : "Registered customer accounts will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 text-[11px] font-display font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3.5 px-4">Name</th>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Phone</th>
                    <th className="py-3.5 px-4 text-right">Orders</th>
                    <th className="py-3.5 px-4 text-right">Total spent</th>
                    <th className="py-3.5 px-4">Last sign-in (IST)</th>
                    <th className="py-3.5 px-4">Joined (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setLocation(`/admin/customers/${row.id}`)}
                      className="border-b border-[var(--line)]/60 hover:bg-[#0057ff]/5 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-normal whitespace-nowrap">
                        <Link
                          href={`/admin/customers/${row.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#0057ff] dark:text-[#6cb8ff] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded"
                        >
                          {row.name}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {row.email}
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {row.phone ? (
                          <span className="text-foreground">{row.phone}</span>
                        ) : (
                          <span className="text-muted-foreground">Not added</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-normal whitespace-nowrap">
                        {row.orderCount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-right font-normal whitespace-nowrap">
                        {formatPaise(row.totalSpentPaise)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatIstDateTime(row.lastSignedIn)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatIstDate(row.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {nextCursor !== null && (
              <div className="p-4 border-t border-[var(--line)] text-center">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="px-5 py-2 rounded-full border border-[#0057ff]/25 bg-white/80 dark:bg-white/10 font-display text-xs font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                >
                  {loadingMore ? "Loading..." : "Load more"}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

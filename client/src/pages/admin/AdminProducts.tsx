import { useEffect, useState } from "react";
import { Package, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Link } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatPaise } from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import {
  CATEGORY_LABELS,
  ORDERED_ACTIVE_CATEGORIES,
  type ActiveCategoryKey,
} from "@shared/product-config";

type CategoryValue = ActiveCategoryKey;

type StatusFilter = "all" | "published" | "draft";
type StockFilter = "all" | "low" | "out";

const ADMIN_CATEGORY_LABELS: Record<string, string> = CATEGORY_LABELS;

const TAG_LABELS: Record<string, string> = {
  "new-drop": "New drop",
  "flash-sale": "Flash sale",
  "limited-edition": "Limited edition",
  bestseller: "Bestseller",
};

interface ProductRow {
  id: number;
  slug: string;
  name: string;
  category: string;
  color: string;
  variantCount: number;
  pricePaise: number;
  totalStock: number;
  lowStock: boolean;
  isPublished: boolean;
  tags: string[];
  imageUrl: string | null;
}

export default function AdminProducts() {
  useMeta({
    title: "Admin | main character cultr — Products",
    robots: "noindex, nofollow",
  });

  const utils = trpc.useUtils();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<"" | CategoryValue>("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [stock, setStock] = useState<StockFilter>("all");

  const [extraItems, setExtraItems] = useState<ProductRow[]>([]);
  const [extraCursor, setExtraCursor] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const [actionError, setActionError] = useState("");
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [confirmSlug, setConfirmSlug] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setExtraItems([]);
    setExtraCursor(null);
  }, [debouncedSearch, category, status, stock]);

  const filterInput = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(category ? { category } : {}),
    status,
    stock,
  };

  const listQuery = trpc.adminProducts.list.useQuery(filterInput);
  const setPublishedMutation = trpc.adminProducts.setPublished.useMutation();
  const deleteMutation = trpc.adminProducts.delete.useMutation();

  const baseItems = listQuery.data?.items ?? [];
  const items = extraItems.length > 0 ? [...baseItems, ...extraItems] : baseItems;
  const nextCursor =
    extraItems.length > 0 ? extraCursor : listQuery.data?.nextCursor ?? null;

  const hasFilters = Boolean(
    searchInput.trim() || category || status !== "all" || stock !== "all"
  );

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("");
    setStatus("all");
    setStock("all");
    setExtraItems([]);
    setExtraCursor(null);
  };

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setActionError("");
    setLoadingMore(true);
    try {
      const page = await utils.adminProducts.list.fetch({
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
        err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to load more products.";
      setActionError(msg);
    } finally {
      setLoadingMore(false);
    }
  };

  const handleTogglePublished = async (row: ProductRow) => {
    setActionError("");
    setTogglingId(row.id);
    try {
      await setPublishedMutation.mutateAsync({
        id: row.id,
        isPublished: !row.isPublished,
      });
      setExtraItems((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, isPublished: !row.isPublished } : item
        )
      );
      await utils.adminProducts.list.invalidate();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to update product status.";
      setActionError(msg);
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || confirmSlug.trim() !== deleteTarget.slug) return;
    setActionError("");
    try {
      await deleteMutation.mutateAsync({
        id: deleteTarget.id,
        confirmSlug: confirmSlug.trim(),
      });
      setExtraItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      setConfirmSlug("");
      await utils.adminProducts.list.invalidate();
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err && typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to delete product.";
      setActionError(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="eyebrow">CATALOG MANAGEMENT</span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
            Products
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground m-0">
            Manage catalog listings, pricing, stock levels, and images.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#0057ff]/20 bg-white/80 dark:bg-white/10 text-xs font-display font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <X size={14} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
          <Link
            href="/admin/products/new"
            className="button-primary inline-flex items-center gap-2 text-xs px-4 py-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
          >
            <Plus size={15} aria-hidden="true" />
            <span>Add product</span>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <section aria-label="Product filters" className="glass-card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="admin-products-search"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Search name or slug
            </label>
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                id="admin-products-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search products..."
                className="field-input !pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-products-category"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Category
            </label>
            <select
              id="admin-products-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as "" | CategoryValue)}
              className="field-input"
            >
              <option value="">All categories</option>
              {ORDERED_ACTIVE_CATEGORIES.map((val) => (
                <option key={val} value={val}>
                  {CATEGORY_LABELS[val]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-products-status"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Status
            </label>
            <select
              id="admin-products-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as StatusFilter)}
              className="field-input"
            >
              <option value="all">All statuses</option>
              <option value="published">Live</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-products-stock"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Stock
            </label>
            <select
              id="admin-products-stock"
              value={stock}
              onChange={(e) => setStock(e.target.value as StockFilter)}
              className="field-input"
            >
              <option value="all">All stock levels</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </div>
        </div>
      </section>

      {(listQuery.isError || actionError) && (
        <div className="form-alert error" role="alert">
          {actionError || listQuery.error?.message || "Unable to load products."}
        </div>
      )}

      {/* Products Table */}
      <section className="glass-card overflow-hidden">
        {listQuery.isLoading ? (
          <div className="p-6 space-y-3" aria-label="Loading products">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-line !h-12 !w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#0057ff]/10 text-[#0057ff] flex items-center justify-center">
              <Package size={20} aria-hidden="true" />
            </div>
            <p className="font-display text-base font-bold text-foreground m-0">
              No products found
            </p>
            <p className="text-xs text-muted-foreground m-0">
              {hasFilters
                ? "Try clearing filters or broadening your search."
                : "Add your first product to get started."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 text-[11px] font-display font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Slug</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4">Colours</th>
                    <th className="py-3.5 px-4 text-right">Price</th>
                    <th className="py-3.5 px-4 text-right">Stock</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Tags</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => (
                    <tr
                      key={row.id}
                      className="border-b border-[var(--line)]/60 hover:bg-[#0057ff]/4 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <div className="w-11 h-14 rounded-lg overflow-hidden bg-[var(--surface-2)] border border-[var(--line)] shrink-0 flex items-center justify-center">
                            {row.imageUrl ? (
                              <img
                                src={row.imageUrl}
                                alt={row.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package
                                size={16}
                                className="text-muted-foreground"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <Link
                            href={`/admin/products/${row.id}`}
                            className="font-semibold text-foreground hover:text-[#0057ff] dark:hover:text-[#6cb8ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded"
                          >
                            {row.name}
                          </Link>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {row.slug}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {row.category === "jersey" ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span>Jersey</span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                              Hidden category
                            </span>
                          </span>
                        ) : (
                          ADMIN_CATEGORY_LABELS[row.category] ?? row.category
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <div className="font-semibold text-foreground">
                          {row.variantCount}{" "}
                          {row.variantCount === 1 ? "colour" : "colours"}
                        </div>
                        {row.color && (
                          <div className="text-[11px] text-muted-foreground">
                            {row.color}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-normal whitespace-nowrap">
                        {formatPaise(row.pricePaise)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-semibold">
                          {row.totalStock.toLocaleString("en-IN")}
                        </div>
                        {row.totalStock === 0 ? (
                          <span className="text-[10px] font-display font-semibold uppercase tracking-wider text-muted-foreground">
                            Out
                          </span>
                        ) : row.lowStock ? (
                          <span className="text-[10px] font-display font-semibold uppercase tracking-wider text-[#0057ff] dark:text-[#6cb8ff]">
                            Low
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-display font-semibold uppercase tracking-wider border ${
                            row.isPublished
                              ? "bg-[#0057ff]/15 text-[#0033b3] dark:text-[#7fb8ff] border-[#0057ff]/30"
                              : "bg-[var(--surface-2)] text-[var(--muted)] border-[var(--line)]"
                          }`}
                        >
                          {row.isPublished ? "Live" : "Draft"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {row.tags.length === 0 ? (
                            <span className="text-xs text-muted-foreground">—</span>
                          ) : (
                            row.tags.map((t) => (
                              <span
                                key={t}
                                className="px-2 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-[#0057ff]/8 text-[#0057ff] dark:text-[#6cb8ff] border border-[#0057ff]/15"
                              >
                                {TAG_LABELS[t] ?? t}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/products/${row.id}`}
                            aria-label={`Edit ${row.name}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#0057ff]/20 text-xs font-display font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                          >
                            <Pencil size={13} aria-hidden="true" />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            disabled={togglingId === row.id}
                            onClick={() => handleTogglePublished(row)}
                            className="px-2.5 py-1.5 rounded-lg border border-[#0057ff]/20 text-xs font-display font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                          >
                            {togglingId === row.id
                              ? "..."
                              : row.isPublished
                              ? "Set draft"
                              : "Go live"}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${row.name}`}
                            onClick={() => {
                              setActionError("");
                              setConfirmSlug("");
                              setDeleteTarget(row);
                            }}
                            className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--line)] text-muted-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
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

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteTarget(null);
            setConfirmSlug("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete product?</DialogTitle>
            <DialogDescription>
              This permanently removes{" "}
              <strong>{deleteTarget?.name}</strong>, its stock records, tags, and
              uploaded images. Type{" "}
              <code className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-foreground">
                {deleteTarget?.slug}
              </code>{" "}
              to confirm.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label
              htmlFor="list-delete-confirm-slug"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground"
            >
              Product slug
            </label>
            <input
              id="list-delete-confirm-slug"
              type="text"
              value={confirmSlug}
              onChange={(e) => setConfirmSlug(e.target.value)}
              placeholder={deleteTarget?.slug ?? ""}
              autoComplete="off"
              className="field-input"
            />
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                setDeleteTarget(null);
                setConfirmSlug("");
              }}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                deleteMutation.isPending ||
                !deleteTarget ||
                confirmSlug.trim() !== deleteTarget.slug
              }
              onClick={handleConfirmDelete}
              className="button-primary text-xs px-5 py-2 disabled:opacity-40"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

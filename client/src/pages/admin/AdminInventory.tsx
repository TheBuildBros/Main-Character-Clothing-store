import { Fragment, useEffect, useState, type FormEvent } from "react";
import { Boxes, History, Package, Search, X } from "lucide-react";
import { Link } from "wouter";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatIstDateTime } from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import {
  CATEGORY_LABELS,
  ORDERED_ACTIVE_CATEGORIES,
  type ActiveCategoryKey,
  type ProductSizeCode,
} from "@shared/product-config";

type CategoryValue = ActiveCategoryKey;

type SizeValue = ProductSizeCode;
type StockFilter = "all" | "low" | "out";
type AdjustReason = "restock" | "manual_adjustment" | "return";

const ADMIN_CATEGORY_LABELS: Record<string, string> = CATEGORY_LABELS;

const REASON_LABELS: Record<string, string> = {
  order: "Order",
  restock: "Restock",
  return: "Return",
  manual_adjustment: "Manual adjustment",
};

const PLAIN_REFERENCE_RE = /^[a-zA-Z0-9_-]{1,32}$/;

interface InventorySizeRow {
  size: SizeValue;
  stock: number;
  lowStockThreshold: number;
}

interface InventoryVariantRow {
  id: number;
  color: string;
  colorHex: string | null;
  totalStock: number;
  hasLowStock: boolean;
  sizes: InventorySizeRow[];
}

interface InventoryItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  color: string;
  isPublished: boolean;
  imageUrl: string | null;
  totalStock: number;
  hasLowStock: boolean;
  variants: InventoryVariantRow[];
  sizes: InventorySizeRow[];
}

interface EditingState {
  productId: number;
  variantId: number;
  variantColor: string;
  size: SizeValue;
  currentStock: number;
  newStock: string;
  reason: AdjustReason;
  note: string;
}

export default function AdminInventory() {
  useMeta({
    title: "Admin | main character cultr — Inventory",
    robots: "noindex, nofollow",
  });

  const utils = trpc.useUtils();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<"" | CategoryValue>("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");

  const [extraItems, setExtraItems] = useState<InventoryItem[]>([]);
  const [extraCursor, setExtraCursor] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  const [editing, setEditing] = useState<EditingState | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const [historyTarget, setHistoryTarget] = useState<{
    id: number;
    name: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setExtraItems([]);
    setExtraCursor(null);
    setEditing(null);
  }, [debouncedSearch, category, stockFilter]);

  const filterInput = {
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(category ? { category } : {}),
    stock: stockFilter,
    limit: 50,
  };

  const inventoryQuery = trpc.adminProducts.inventory.useQuery(filterInput);
  const adjustMutation = trpc.adminProducts.adjustStock.useMutation();
  const historyQuery = trpc.adminProducts.stockHistory.useQuery(
    { productId: historyTarget?.id ?? 0, limit: 20 },
    { enabled: historyTarget !== null }
  );

  const baseItems = inventoryQuery.data?.items ?? [];
  const items = extraItems.length > 0 ? [...baseItems, ...extraItems] : baseItems;
  const nextCursor =
    extraItems.length > 0 ? extraCursor : inventoryQuery.data?.nextCursor ?? null;

  const hasFilters = Boolean(
    searchInput.trim() || category || stockFilter !== "all"
  );

  const clearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setCategory("");
    setStockFilter("all");
    setExtraItems([]);
    setExtraCursor(null);
  };

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setActionError("");
    setLoadingMore(true);
    try {
      const page = await utils.adminProducts.inventory.fetch({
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
          : "Unable to load more products.";
      setActionError(msg);
    } finally {
      setLoadingMore(false);
    }
  };

  const openEditor = (
    product: InventoryItem,
    variant: InventoryVariantRow,
    sizeRow: InventorySizeRow
  ) => {
    setActionError("");
    setActionSuccess("");
    setEditing({
      productId: product.id,
      variantId: variant.id,
      variantColor: variant.color,
      size: sizeRow.size,
      currentStock: sizeRow.stock,
      newStock: String(sizeRow.stock),
      reason: "restock",
      note: "",
    });
  };

  const handleSaveAdjustment = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    setActionError("");
    setActionSuccess("");

    const parsedStock = Number(editing.newStock);
    if (
      editing.newStock.trim() === "" ||
      !Number.isInteger(parsedStock) ||
      parsedStock < 0 ||
      parsedStock > 100_000
    ) {
      setActionError("Enter a whole number stock between 0 and 100,000.");
      return;
    }
    if (parsedStock === editing.currentStock) {
      setActionError("New stock must differ from the current stock.");
      return;
    }
    const cleanNote = editing.note.trim();
    if (cleanNote.length < 3 || cleanNote.length > 200) {
      setActionError("Enter a note between 3 and 200 characters.");
      return;
    }

    try {
      await adjustMutation.mutateAsync({
        productId: editing.productId,
        variantId: editing.variantId,
        size: editing.size,
        newStock: parsedStock,
        reason: editing.reason,
        note: cleanNote,
      });

      setExtraItems((prev) =>
        prev.map((item) => {
          if (item.id !== editing.productId) return item;
          const nextVariants = item.variants.map((variant) => {
            if (variant.id !== editing.variantId) return variant;
            const nextSizes = variant.sizes.map((s) =>
              s.size === editing.size ? { ...s, stock: parsedStock } : s
            );
            const vTotal = nextSizes.reduce((sum, s) => sum + s.stock, 0);
            const vLow = nextSizes.some(
              (s) => s.stock > 0 && s.stock <= s.lowStockThreshold
            );
            return {
              ...variant,
              sizes: nextSizes,
              totalStock: vTotal,
              hasLowStock: vLow,
            };
          });
          const totalStock = nextVariants.reduce((sum, v) => sum + v.totalStock, 0);
          const hasLowStock = nextVariants.some((v) => v.hasLowStock);
          return {
            ...item,
            variants: nextVariants,
            sizes: nextVariants[0]?.sizes ?? item.sizes,
            totalStock,
            hasLowStock,
          };
        })
      );

      setActionSuccess(
        `Updated ${editing.variantColor} · size ${editing.size} stock to ${parsedStock}.`
      );
      setEditing(null);

      await Promise.all([
        utils.adminProducts.inventory.invalidate(),
        utils.adminProducts.stockHistory.invalidate({
          productId: editing.productId,
        }),
        utils.adminProducts.list.invalidate(),
      ]);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to adjust stock.";
      setActionError(msg);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">STOCK CONTROL</span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
            Inventory
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground m-0">
            Select a size chip to adjust stock and record a stock movement.
          </p>
        </div>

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
      </div>

      {/* Filters */}
      <section aria-label="Inventory filters" className="glass-card p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="admin-inventory-search"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Search product
            </label>
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                id="admin-inventory-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Name or slug..."
                className="field-input !pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-inventory-category"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Category
            </label>
            <select
              id="admin-inventory-category"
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
              htmlFor="admin-inventory-stock"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Stock status
            </label>
            <select
              id="admin-inventory-stock"
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              className="field-input"
            >
              <option value="all">All stock levels</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
            </select>
          </div>
        </div>
      </section>

      {(inventoryQuery.isError || actionError) && (
        <div className="form-alert error" role="alert">
          {actionError ||
            inventoryQuery.error?.message ||
            "Unable to load inventory."}
        </div>
      )}

      {actionSuccess && (
        <div className="form-alert success" role="status">
          {actionSuccess}
        </div>
      )}

      {/* Inventory Table */}
      <section className="glass-card overflow-hidden">
        {inventoryQuery.isLoading ? (
          <div className="p-6 space-y-3" aria-label="Loading inventory">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-line !h-12 !w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#0057ff]/10 text-[#0057ff] flex items-center justify-center">
              <Boxes size={20} aria-hidden="true" />
            </div>
            <p className="font-display text-base font-bold text-foreground m-0">
              No inventory rows found
            </p>
            <p className="text-xs text-muted-foreground m-0">
              {hasFilters
                ? "Try clearing filters or broadening your search."
                : "Products with sizes will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 text-[11px] font-display font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Colours &amp; sizes</th>
                    <th className="py-3.5 px-4 text-right">History</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((row) => {
                    const isEditingRow = editing?.productId === row.id;

                    return (
                      <Fragment key={row.id}>
                        <tr className="border-b border-[var(--line)]/60">
                          <td className="py-3.5 px-4 align-top">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <div className="w-10 h-12 rounded-lg overflow-hidden bg-[var(--surface-2)] border border-[var(--line)] shrink-0 flex items-center justify-center">
                                {row.imageUrl ? (
                                  <img
                                    src={row.imageUrl}
                                    alt={row.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Package
                                    size={15}
                                    className="text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                              <div>
                                <Link
                                  href={`/admin/products/${row.id}`}
                                  className="font-semibold text-foreground hover:text-[#0057ff] dark:hover:text-[#6cb8ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded"
                                >
                                  {row.name}
                                </Link>
                                <p className="text-xs text-muted-foreground m-0 flex items-center gap-1.5 flex-wrap">
                                  {row.category === "jersey" ? (
                                    <>
                                      <span>Jersey</span>
                                      <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                                        Hidden category
                                      </span>
                                    </>
                                  ) : (
                                    <span>{ADMIN_CATEGORY_LABELS[row.category] ?? row.category}</span>
                                  )}
                                  <span>
                                    · {row.variants.length}{" "}
                                    {row.variants.length === 1 ? "colour" : "colours"}
                                  </span>
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-top whitespace-nowrap">
                            <div className="font-semibold text-sm">
                              {row.totalStock.toLocaleString("en-IN")} total
                            </div>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {row.totalStock === 0 ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-[var(--surface-2)] text-muted-foreground border border-[var(--line)]">
                                  Out of stock
                                </span>
                              ) : row.hasLowStock ? (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-[#0057ff]/12 text-[#0057ff] dark:text-[#6cb8ff] border border-[#0057ff]/25">
                                  Low stock
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-[#00aeff]/10 text-[#0033b3] dark:text-[#7fb8ff] border border-[#0057ff]/20">
                                  In stock
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 align-top">
                            {row.variants.length === 0 ? (
                              <span className="text-xs text-muted-foreground">
                                No colours configured — edit product to add colours and sizes.
                              </span>
                            ) : (
                              <div className="space-y-3">
                                {row.variants.map((variant) => (
                                  <div
                                    key={variant.id}
                                    className="space-y-1.5 pb-2.5 border-b border-[var(--line)]/40 last:border-b-0 last:pb-0"
                                  >
                                    <div className="flex items-center gap-2 text-xs">
                                      <span
                                        className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                                        style={{
                                          backgroundColor:
                                            variant.colorHex || "#0057ff",
                                        }}
                                        aria-hidden="true"
                                      />
                                      <span className="font-semibold text-foreground">
                                        {variant.color}
                                      </span>
                                      <span className="text-[11px] text-muted-foreground">
                                        ({variant.totalStock.toLocaleString("en-IN")})
                                      </span>
                                    </div>
                                    {variant.sizes.length === 0 ? (
                                      <span className="text-xs text-muted-foreground">
                                        No sizes configured for this colour.
                                      </span>
                                    ) : (
                                      <div className="flex flex-wrap gap-1.5">
                                        {variant.sizes.map((s) => {
                                          const isSelected =
                                            isEditingRow &&
                                            editing?.variantId === variant.id &&
                                            editing?.size === s.size;
                                          const isOut = s.stock === 0;
                                          const isLow =
                                            s.stock > 0 &&
                                            s.stock <= s.lowStockThreshold;
                                          return (
                                            <button
                                              key={s.size}
                                              type="button"
                                              aria-pressed={isSelected}
                                              aria-label={`Adjust ${row.name} ${variant.color} size ${s.size}, current stock ${s.stock}`}
                                              onClick={() =>
                                                openEditor(row, variant, s)
                                              }
                                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-display font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] ${
                                                isSelected
                                                  ? "bg-[#0057ff] text-white border border-[#0057ff]"
                                                  : isOut
                                                  ? "bg-[var(--surface-2)] text-muted-foreground border border-[var(--line)] hover:border-[#0057ff]"
                                                  : isLow
                                                  ? "bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] border border-[#0057ff]/35 hover:bg-[#0057ff]/18"
                                                  : "bg-white/80 dark:bg-white/10 text-foreground border border-[var(--line)] hover:border-[#0057ff]"
                                              }`}
                                            >
                                              <span>{s.size}</span>
                                              <span className="opacity-75">·</span>
                                              <span>{s.stock}</span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setHistoryTarget({ id: row.id, name: row.name })
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0057ff]/20 text-xs font-display font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                            >
                              <History size={13} aria-hidden="true" />
                              <span>History</span>
                            </button>
                          </td>
                        </tr>

                        {isEditingRow && editing && (
                          <tr className="border-b border-[var(--line)] bg-[#0057ff]/4">
                            <td colSpan={4} className="px-4 py-4">
                              <form
                                onSubmit={handleSaveAdjustment}
                                className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                                noValidate
                              >
                                <div className="sm:col-span-2">
                                    <label
                                      htmlFor={`inv-stock-${row.id}-${editing.variantId}-${editing.size}`}
                                      className="block text-[11px] font-display font-medium uppercase tracking-wider text-muted-foreground mb-1"
                                    >
                                      {editing.variantColor} · Size {editing.size}
                                    </label>
                                    <input
                                      id={`inv-stock-${row.id}-${editing.variantId}-${editing.size}`}
                                    type="number"
                                    inputMode="numeric"
                                    min="0"
                                    max="100000"
                                    step="1"
                                    value={editing.newStock}
                                    onChange={(e) =>
                                      setEditing((prev) =>
                                        prev
                                          ? { ...prev, newStock: e.target.value }
                                          : prev
                                      )
                                    }
                                    className="field-input !py-2"
                                  />
                                </div>

                                <div className="sm:col-span-3">
                                  <label
                                    htmlFor={`inv-reason-${row.id}-${editing.size}`}
                                    className="block text-[11px] font-display font-medium uppercase tracking-wider text-muted-foreground mb-1"
                                  >
                                    Reason
                                  </label>
                                  <select
                                    id={`inv-reason-${row.id}-${editing.size}`}
                                    value={editing.reason}
                                    onChange={(e) =>
                                      setEditing((prev) =>
                                        prev
                                          ? {
                                              ...prev,
                                              reason: e.target
                                                .value as AdjustReason,
                                            }
                                          : prev
                                      )
                                    }
                                    className="field-input !py-2"
                                  >
                                    <option value="restock">Restock</option>
                                    <option value="manual_adjustment">
                                      Manual adjustment
                                    </option>
                                    <option value="return">Return</option>
                                  </select>
                                </div>

                                <div className="sm:col-span-4">
                                  <label
                                    htmlFor={`inv-note-${row.id}-${editing.size}`}
                                    className="block text-[11px] font-display font-medium uppercase tracking-wider text-muted-foreground mb-1"
                                  >
                                    Note <span className="text-[#1e6bff]">*</span>
                                  </label>
                                  <input
                                    id={`inv-note-${row.id}-${editing.size}`}
                                    type="text"
                                    value={editing.note}
                                    onChange={(e) =>
                                      setEditing((prev) =>
                                        prev
                                          ? { ...prev, note: e.target.value }
                                          : prev
                                      )
                                    }
                                    placeholder="e.g. PO-1042 or stock recount"
                                    maxLength={200}
                                    required
                                    className="field-input !py-2"
                                  />
                                </div>

                                <div className="sm:col-span-3 flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditing(null);
                                      setActionError("");
                                    }}
                                    className="px-3.5 py-2 rounded-full border border-[var(--line)] bg-white/80 dark:bg-white/10 text-xs font-display font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={adjustMutation.isPending}
                                    className="button-primary text-xs px-4 py-2"
                                  >
                                    {adjustMutation.isPending ? "Saving..." : "Save"}
                                  </button>
                                </div>
                              </form>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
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

      {/* Stock History Panel */}
      <Sheet
        open={historyTarget !== null}
        onOpenChange={(open) => {
          if (!open) setHistoryTarget(null);
        }}
      >
        <SheetContent
          side="right"
          className="w-full sm:max-w-md bg-white/95 dark:bg-[#051029]/95 backdrop-blur-2xl border-l border-[#0057ff]/20 overflow-y-auto"
        >
          <SheetHeader className="pb-4 border-b border-[var(--line)]">
            <SheetTitle className="font-display text-lg font-bold">
              Stock history
            </SheetTitle>
            <SheetDescription>
              Last 20 movements for {historyTarget?.name ?? "product"} (IST).
            </SheetDescription>
          </SheetHeader>

          <div className="py-4">
            {historyQuery.isLoading ? (
              <div className="space-y-3" aria-label="Loading stock history">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="skeleton-line !h-12 !w-full" />
                ))}
              </div>
            ) : historyQuery.isError ? (
              <div className="form-alert error" role="alert">
                {historyQuery.error.message || "Unable to load stock history."}
              </div>
            ) : (historyQuery.data?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8 m-0">
                No stock movements recorded yet.
              </p>
            ) : (
              <ol className="space-y-3 list-none p-0 m-0">
                {historyQuery.data!.map((m) => {
                  const showPlainRef =
                    typeof m.referenceId === "string" &&
                    PLAIN_REFERENCE_RE.test(m.referenceId.trim());
                  return (
                    <li
                      key={m.id}
                      className="p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/40 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold text-foreground">
                          Size {m.size} ·{" "}
                          <span className="text-[#0057ff] dark:text-[#6cb8ff]">
                            {m.change > 0 ? `+${m.change}` : m.change}
                          </span>
                        </span>
                        <span className="font-display font-bold uppercase tracking-wider text-[10px] text-muted-foreground">
                          {REASON_LABELS[m.reason] ?? m.reason}
                        </span>
                      </div>
                      {showPlainRef && (
                        <p className="text-[11px] text-muted-foreground m-0">
                          Ref: <code>{m.referenceId}</code>
                        </p>
                      )}
                      <p className="text-[11px] text-muted-foreground m-0">
                        {formatIstDateTime(m.createdAt)} IST
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

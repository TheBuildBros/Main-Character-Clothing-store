import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search, ShoppingBag, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  formatIstDateTime,
  formatPaise,
  getStatusBadgeClass,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";

type OrderStatusValue =
  | "pending_payment"
  | "placed"
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

type PaymentValue = "cod" | "upi" | "razorpay";

const STATUS_CHIPS: { value: "" | OrderStatusValue; label: string }[] = [
  { value: "", label: "All" },
  { value: "placed", label: "Placed" },
  { value: "paid", label: "Paid" },
  { value: "packed", label: "Packed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "returned", label: "Returned" },
];

const ORDER_PAYMENT_FILTER_OPTIONS: ReadonlyArray<{
  value: "" | PaymentValue;
  label: string;
}> = [
  { value: "", label: "All payment methods" },
  { value: "razorpay", label: "Razorpay" },
];

export default function AdminOrders() {
  useMeta({
    title: "Admin | main character cultr — Orders",
    robots: "noindex, nofollow",
  });

  const [, setLocation] = useLocation();
  const [status, setStatus] = useState<"" | OrderStatusValue>("");
  const [paymentMethod, setPaymentMethod] = useState<"" | PaymentValue>("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [cursorStack, setCursorStack] = useState<Array<number | undefined>>([
    undefined,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    setCursorStack([undefined]);
  }, [status, paymentMethod, fromDate, toDate, debouncedSearch]);

  const currentCursor = cursorStack[cursorStack.length - 1];

  const ordersQuery = trpc.adminOrders.list.useQuery({
    ...(status ? { status } : {}),
    ...(paymentMethod ? { paymentMethod } : {}),
    ...(fromDate ? { from: fromDate } : {}),
    ...(toDate ? { to: toDate } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...(currentCursor ? { cursor: currentCursor } : {}),
  });

  const hasFilters = Boolean(
    status || paymentMethod || fromDate || toDate || searchInput.trim()
  );

  const clearFilters = () => {
    setStatus("");
    setPaymentMethod("");
    setFromDate("");
    setToDate("");
    setSearchInput("");
    setDebouncedSearch("");
    setCursorStack([undefined]);
  };

  const items = ordersQuery.data?.items ?? [];
  const nextCursor = ordersQuery.data?.nextCursor ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">ORDER MANAGEMENT</span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
            Orders
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground m-0">
            Search, filter, and manage fulfillment across all orders (IST).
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

      {/* Filters Card */}
      <section aria-label="Order filters" className="glass-card p-4 sm:p-5 space-y-4">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter by order status"
        >
          {STATUS_CHIPS.map((chip) => {
            const active = status === chip.value;
            return (
              <button
                key={chip.value || "all"}
                type="button"
                aria-pressed={active}
                onClick={() => setStatus(chip.value)}
                className={`px-3.5 py-1.5 rounded-full font-display text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2 ${
                  active
                    ? "bg-[#0057ff] text-white shadow-[0_6px_16px_rgba(0,87,255,0.26)]"
                    : "bg-white/80 dark:bg-white/10 text-foreground border border-[#0057ff]/20 hover:border-[#0057ff] hover:text-[#0057ff]"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <label
              htmlFor="admin-orders-search"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Order # or phone
            </label>
            <div className="relative">
              <Search
                size={15}
                aria-hidden="true"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
              />
              <input
                id="admin-orders-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="MC-26... or phone"
                className="field-input !pl-9"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-orders-payment"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Payment method
            </label>
            <select
              id="admin-orders-payment"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as "" | PaymentValue)
              }
              className="field-input"
            >
              {ORDER_PAYMENT_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="admin-orders-from"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              From date (IST)
            </label>
            <input
              id="admin-orders-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="field-input"
            />
          </div>

          <div>
            <label
              htmlFor="admin-orders-to"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              To date (IST)
            </label>
            <input
              id="admin-orders-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="field-input"
            />
          </div>
        </div>
      </section>

      {ordersQuery.isError && (
        <div className="form-alert error" role="alert">
          {ordersQuery.error.message || "Unable to load orders."}
        </div>
      )}

      {/* Orders Table */}
      <section className="glass-card overflow-hidden">
        {ordersQuery.isLoading ? (
          <div className="p-6 space-y-3" aria-label="Loading orders">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="skeleton-line !h-10 !w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#0057ff]/10 text-[#0057ff] flex items-center justify-center">
              <ShoppingBag size={20} aria-hidden="true" />
            </div>
            <p className="font-display text-base font-bold text-foreground m-0">
              No orders found
            </p>
            <p className="text-xs text-muted-foreground m-0">
              {hasFilters
                ? "Try adjusting your status, date, payment, or search filters."
                : "Orders placed by customers will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 text-[11px] font-display font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3.5 px-4">Order #</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4 text-right">Items</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Date (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((order) => (
                    <tr
                      key={order.orderNumber}
                      onClick={() =>
                        setLocation(
                          `/admin/orders/${encodeURIComponent(order.orderNumber)}`
                        )
                      }
                      className="border-b border-[var(--line)]/60 hover:bg-[#0057ff]/5 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-display font-normal whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(order.orderNumber)}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#0057ff] dark:text-[#6cb8ff] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-normal text-foreground">
                          {order.customerName || "—"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {order.customerPhone || "—"}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {order.itemCount}
                      </td>
                      <td className="py-3.5 px-4 text-right font-normal whitespace-nowrap">
                        {formatPaise(order.totalPaise)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                          order.paymentMethod}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-display font-semibold uppercase tracking-wider border ${getStatusBadgeClass(
                            order.status
                          )}`}
                        >
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-muted-foreground">
                        {formatIstDateTime(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {(cursorStack.length > 1 || nextCursor !== null) && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-[var(--line)]">
                <span className="text-xs text-muted-foreground">
                  Page {cursorStack.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={cursorStack.length <= 1}
                    onClick={() =>
                      setCursorStack((prev) =>
                        prev.length > 1 ? prev.slice(0, -1) : prev
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#0057ff]/20 text-xs font-display font-semibold uppercase tracking-wider disabled:opacity-40 hover:border-[#0057ff] hover:text-[#0057ff] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={nextCursor === null}
                    onClick={() => {
                      if (nextCursor !== null) {
                        setCursorStack((prev) => [...prev, nextCursor]);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#0057ff]/20 text-xs font-display font-semibold uppercase tracking-wider disabled:opacity-40 hover:border-[#0057ff] hover:text-[#0057ff] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                  >
                    <span>Next</span>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

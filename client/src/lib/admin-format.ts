import { formatPrice } from "@/store/Storefront";
import { CATEGORY_LABELS } from "@shared/product-config";

export function formatPaise(paise: number): string {
  return formatPrice(Math.round(paise) / 100);
}

const istDateTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const istDateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const istShortDayFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
});

export function formatIstDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return istDateTimeFormatter.format(date);
}

export function formatIstDate(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return istDateFormatter.format(date);
}

export function formatIstShortDay(yyyyMmDd: string): string {
  const [y, m, d] = yyyyMmDd.split("-").map(Number);
  if (!y || !m || !d) return yyyyMmDd;
  const date = new Date(Date.UTC(y, m - 1, d, 6, 0, 0));
  return istShortDayFormatter.format(date);
}

export function getIstDateInputValue(daysAgo = 0): string {
  const istOffsetMs = 330 * 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;
  const shifted = new Date(Date.now() + istOffsetMs - daysAgo * dayMs);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending_payment: "Pending payment",
  placed: "Placed",
  paid: "Paid",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  upi: "UPI",
  razorpay: "Razorpay",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  created: "Created",
  authorized: "Authorized",
  captured: "Captured",
  failed: "Failed",
  refunded: "Refunded",
  cod_pending: "COD Pending",
  cod_collected: "COD Collected",
};

export const CATEGORY_FILTER_OPTIONS = [
  { value: "", label: "All product types" },
  { value: "jeans", label: CATEGORY_LABELS.jeans },
  { value: "other-bottoms", label: CATEGORY_LABELS["other-bottoms"] },
  { value: "shirt", label: CATEGORY_LABELS.shirt },
  { value: "t-shirt", label: CATEGORY_LABELS["t-shirt"] },
  { value: "jacket", label: CATEGORY_LABELS.jacket },
  { value: "shacket", label: CATEGORY_LABELS.shacket },
  { value: "knitwear", label: CATEGORY_LABELS.knitwear },
  { value: "accessories", label: CATEGORY_LABELS.accessories },
] as const;

export const TAG_FILTER_OPTIONS = [
  { value: "", label: "All tags" },
  { value: "new-drop", label: "New drop" },
  { value: "flash-sale", label: "Flash sale" },
  { value: "limited-edition", label: "Limited edition" },
  { value: "bestseller", label: "Bestseller" },
] as const;

export const PAYMENT_FILTER_OPTIONS = [
  { value: "", label: "All payment methods" },
  { value: "cod", label: "Cash on Delivery" },
  { value: "upi", label: "UPI" },
  { value: "razorpay", label: "Razorpay" },
] as const;

export function getStatusBadgeClass(status: string): string {
  switch (status) {
    case "delivered":
    case "paid":
      return "bg-[#0057ff]/15 text-[#0033b3] dark:text-[#7fb8ff] border-[#0057ff]/30";
    case "shipped":
    case "packed":
    case "placed":
      return "bg-[#00aeff]/12 text-[#0057ff] dark:text-[#6cb8ff] border-[#0057ff]/25";
    case "cancelled":
    case "returned":
      return "bg-[var(--surface-2)] text-[var(--muted)] border-[var(--line)] line-through decoration-[var(--muted)]/50";
    default:
      return "bg-[var(--surface-2)] text-[var(--text)] border-[var(--line)]";
  }
}

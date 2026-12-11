import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  Package,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";
import { Link, useRoute } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatIstDateTime,
  formatPaise,
  getStatusBadgeClass,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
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

const DEFAULT_COURIER_NAME = "ST Courier";
const AWB_NUMBER_RE = /^[A-Za-z0-9]{6,20}$/;

const NEXT_TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]> = {
  pending_payment: ["cancelled"],
  placed: ["packed", "cancelled"],
  paid: [],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export default function AdminOrderDetail() {
  useMeta({
    title: "Admin | main character cultr — Order detail",
    robots: "noindex, nofollow",
  });

  const [, params] = useRoute("/admin/orders/:orderNumber");
  const orderNumber = params?.orderNumber
    ? decodeURIComponent(params.orderNumber)
    : "";

  const utils = trpc.useUtils();
  const detailQuery = trpc.adminOrders.getDetail.useQuery(
    { orderNumber },
    { enabled: Boolean(orderNumber) }
  );
  const advanceMutation = trpc.adminOrders.advanceStatus.useMutation();

  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [showShipForm, setShowShipForm] = useState(false);
  const [courierName, setCourierName] = useState(DEFAULT_COURIER_NAME);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [shipNote, setShipNote] = useState("");
  const [confirmTarget, setConfirmTarget] = useState<"cancelled" | "returned" | null>(
    null
  );
  const [confirmNote, setConfirmNote] = useState("");

  const order = detailQuery.data;
  const validNext = order
    ? NEXT_TRANSITIONS[order.status as OrderStatusValue] ?? []
    : [];

  const runStatusUpdate = async (payload: {
    to: OrderStatusValue;
    note?: string;
    courierName?: string;
    trackingNumber?: string;
  }) => {
    if (!order) return;
    setActionError("");
    setActionSuccess("");
    try {
      await advanceMutation.mutateAsync({
        orderNumber: order.orderNumber,
        ...payload,
      });
      setShowShipForm(false);
      setCourierName(DEFAULT_COURIER_NAME);
      setTrackingNumber("");
      setShipNote("");
      setConfirmTarget(null);
      setConfirmNote("");
      setActionSuccess(
        `Order moved to ${ORDER_STATUS_LABELS[payload.to] ?? payload.to}.`
      );
      await Promise.all([
        utils.adminOrders.getDetail.invalidate({ orderNumber: order.orderNumber }),
        utils.adminOrders.list.invalidate(),
        utils.adminAnalytics.invalidate(),
      ]);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to update order status.";
      setActionError(msg);
    }
  };

  const handleShipSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanCourier = courierName.trim();
    const cleanAwb = trackingNumber.trim();
    if (!cleanCourier || !cleanAwb) {
      setActionError("Enter both courier name and AWB number.");
      return;
    }
    if (!AWB_NUMBER_RE.test(cleanAwb)) {
      setActionError("AWB number must be 6 to 20 letters or digits.");
      return;
    }
    await runStatusUpdate({
      to: "shipped",
      courierName: cleanCourier,
      trackingNumber: cleanAwb,
      note: shipNote.trim() || undefined,
    });
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading order details">
        <div className="skeleton-line !h-8 !w-48 !mt-0" />
        <div className="glass-card p-6 space-y-4">
          <div className="skeleton-line !h-6 !w-1/3" />
          <div className="skeleton-line !h-32 !w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !order) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/orders"
          className="text-link inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to orders</span>
        </Link>
        <div className="form-alert error" role="alert">
          {detailQuery.error?.message || "Order not found."}
        </div>
      </div>
    );
  }

  const addr = order.shippingAddress;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/orders"
            className="text-link inline-flex items-center gap-1.5 text-xs font-display uppercase tracking-wider"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to orders</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight m-0">
              {order.orderNumber}
            </h2>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-display font-bold uppercase tracking-wider border ${getStatusBadgeClass(
                order.status
              )}`}
            >
              {ORDER_STATUS_LABELS[order.status] ?? order.status}
            </span>
          </div>
          <p className="text-xs text-muted-foreground m-0">
            Placed {formatIstDateTime(order.createdAt)} IST
          </p>
        </div>

        {/* Action Buttons (Valid Next Transitions Only) */}
        {validNext.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            {validNext.includes("packed") && (
              <button
                type="button"
                disabled={advanceMutation.isPending}
                onClick={() => runStatusUpdate({ to: "packed" })}
                className="button-primary inline-flex items-center gap-2 text-xs px-4 py-2.5"
              >
                <Package size={15} aria-hidden="true" />
                <span>Mark as packed</span>
              </button>
            )}

            {validNext.includes("shipped") && (
              <button
                type="button"
                disabled={advanceMutation.isPending}
                aria-expanded={showShipForm}
                onClick={() => {
                  setActionError("");
                  setCourierName((prev) => prev.trim() || DEFAULT_COURIER_NAME);
                  setShowShipForm((prev) => !prev);
                }}
                className="button-primary inline-flex items-center gap-2 text-xs px-4 py-2.5"
              >
                <Truck size={15} aria-hidden="true" />
                <span>Mark as shipped</span>
              </button>
            )}

            {validNext.includes("delivered") && (
              <button
                type="button"
                disabled={advanceMutation.isPending}
                onClick={() => runStatusUpdate({ to: "delivered" })}
                className="button-primary inline-flex items-center gap-2 text-xs px-4 py-2.5"
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>
                  {order.paymentMethod === "cod"
                    ? "Mark delivered & COD collected"
                    : "Mark as delivered"}
                </span>
              </button>
            )}

            {validNext.includes("returned") && (
              <button
                type="button"
                disabled={advanceMutation.isPending}
                onClick={() => {
                  setActionError("");
                  setConfirmNote("");
                  setConfirmTarget("returned");
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#0057ff]/25 bg-white/85 dark:bg-white/10 font-display text-xs font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Mark as returned</span>
              </button>
            )}

            {validNext.includes("cancelled") && (
              <button
                type="button"
                disabled={advanceMutation.isPending}
                onClick={() => {
                  setActionError("");
                  setConfirmNote("");
                  setConfirmTarget("cancelled");
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[#0057ff]/25 bg-white/85 dark:bg-white/10 font-display text-xs font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
              >
                <XCircle size={15} aria-hidden="true" />
                <span>Cancel order</span>
              </button>
            )}
          </div>
        )}
      </div>

      {actionError && (
        <div className="form-alert error" role="alert">
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div className="form-alert success" role="status">
          {actionSuccess}
        </div>
      )}

      {/* Shipping Inputs when moving packed -> shipped */}
      {showShipForm && validNext.includes("shipped") && (
        <form
          onSubmit={handleShipSubmit}
          className="glass-card p-5 sm:p-6 space-y-4"
          noValidate
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold m-0">
              Shipment details
            </h3>
            <button
              type="button"
              onClick={() => setShowShipForm(false)}
              className="text-link text-xs"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ship-courier-name"
                className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                Courier name <span className="text-[#1e6bff]">*</span>
              </label>
              <input
                id="ship-courier-name"
                type="text"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                placeholder="ST Courier"
                maxLength={80}
                required
                className="field-input"
              />
            </div>
            <div>
              <label
                htmlFor="ship-tracking-number"
                className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                AWB number <span className="text-[#1e6bff]">*</span>
              </label>
              <input
                id="ship-tracking-number"
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="6–20 letters or digits"
                minLength={6}
                maxLength={20}
                required
                className="field-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label
                htmlFor="ship-note"
                className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                Note (optional)
              </label>
              <input
                id="ship-note"
                type="text"
                value={shipNote}
                onChange={(e) => setShipNote(e.target.value)}
                placeholder="Dispatch note"
                maxLength={300}
                className="field-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowShipForm(false)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={advanceMutation.isPending}
              className="button-primary text-xs px-5 py-2"
            >
              {advanceMutation.isPending ? "Saving..." : "Confirm shipment"}
            </button>
          </div>
        </form>
      )}

      {/* Main Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Items + Status Timeline */}
        <div className="lg:col-span-2 space-y-6">
          {/* Items Card */}
          <section className="glass-card p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-base font-semibold tracking-tight m-0">
              Items ({order.items.reduce((sum, i) => sum + i.quantity, 0)})
            </h3>
            <div className="divide-y divide-[var(--line)]/60">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productSlug}-${item.size}-${idx}`}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-4"
                >
                  <div className="w-16 h-20 rounded-xl overflow-hidden bg-[var(--surface-2)] border border-[var(--line)] shrink-0 flex items-center justify-center">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.productName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package
                        size={20}
                        className="text-muted-foreground"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm text-foreground m-0 truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 mb-0">
                      Size {item.size} · Qty {item.quantity} ·{" "}
                      {formatPaise(item.unitPricePaise)} each
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5 mb-0">
                      {item.productSlug}
                    </p>
                  </div>
                  <div className="text-right font-display font-bold text-sm whitespace-nowrap">
                    {formatPaise(item.lineTotalPaise)}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[var(--line)] space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatPaise(order.subtotalPaise)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>{formatPaise(order.shippingPaise)}</span>
              </div>
              {order.discountPaise > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Discount</span>
                  <span>-{formatPaise(order.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between font-display font-bold text-base text-foreground pt-2 border-t border-[var(--line)]/60">
                <span>Total</span>
                <span>{formatPaise(order.totalPaise)}</span>
              </div>
            </div>
          </section>

          {/* Status Timeline */}
          <section className="glass-card p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-base font-semibold tracking-tight m-0">
              Status timeline
            </h3>
            {order.statusHistory.length === 0 ? (
              <p className="text-xs text-muted-foreground m-0">
                No status updates recorded yet.
              </p>
            ) : (
              <ol className="space-y-4 list-none p-0 m-0">
                {order.statusHistory.map((entry, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span
                      className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#0057ff] shrink-0"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground m-0">
                        {entry.fromStatus
                          ? `${ORDER_STATUS_LABELS[entry.fromStatus] ?? entry.fromStatus} → ${
                              ORDER_STATUS_LABELS[entry.toStatus] ?? entry.toStatus
                            }`
                          : ORDER_STATUS_LABELS[entry.toStatus] ?? entry.toStatus}
                      </p>
                      {entry.note && (
                        <p className="text-xs text-muted-foreground mt-0.5 mb-0">
                          {entry.note}
                        </p>
                      )}
                      <p className="text-[11px] text-muted-foreground mt-0.5 mb-0">
                        {formatIstDateTime(entry.createdAt)} IST
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* Right Column: Shipping Address + Payment */}
        <div className="space-y-6">
          {/* Shipping Address Card */}
          <section className="glass-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-[#0057ff]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold tracking-tight m-0">
                Shipping address
              </h3>
            </div>
            <div className="text-sm space-y-1 text-foreground">
              <p className="font-semibold m-0">
                {addr.fullName}{" "}
                <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-display uppercase tracking-wider bg-[var(--surface-2)] text-muted-foreground">
                  {addr.addressType}
                </span>
              </p>
              <p className="text-xs text-muted-foreground m-0">{addr.phone}</p>
              <p className="text-xs text-muted-foreground m-0 pt-1">
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ""}
              </p>
              {addr.landmark && (
                <p className="text-xs text-muted-foreground m-0">
                  Landmark: {addr.landmark}
                </p>
              )}
              <p className="text-xs text-muted-foreground m-0">
                {addr.city}, {addr.state} — {addr.pincode}
              </p>
            </div>

            {(order.courierName || order.trackingNumber) && (
              <div className="pt-3 mt-3 border-t border-[var(--line)] space-y-1">
                <p className="text-[11px] font-display font-bold uppercase tracking-wider text-muted-foreground m-0">
                  Shipment
                </p>
                {order.courierName && (
                  <p className="text-xs text-foreground m-0">
                    Courier: <strong>{order.courierName}</strong>
                  </p>
                )}
                {order.trackingNumber && (
                  <p className="text-xs text-foreground m-0">
                    AWB: <strong>{order.trackingNumber}</strong>
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Payment Card */}
          <section className="glass-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard size={16} className="text-[#0057ff]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold tracking-tight m-0">
                Payment
              </h3>
            </div>
            <p className="text-xs text-muted-foreground m-0">
              Method:{" "}
              <strong className="text-foreground">
                {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
              </strong>
            </p>
            {order.payments.length === 0 ? (
              <p className="text-xs text-muted-foreground m-0">
                No payment transactions recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5 pt-1">
                {order.payments.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/50 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {PAYMENT_METHOD_LABELS[p.provider] ?? p.provider}
                      </span>
                      <span className="font-display font-bold uppercase tracking-wider text-[#0057ff] dark:text-[#6cb8ff]">
                        {PAYMENT_STATUS_LABELS[p.status] ?? p.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>{formatPaise(p.amountPaise)}</span>
                      <span>{formatIstDateTime(p.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Cancel / Return Confirmation Dialog */}
      <Dialog
        open={confirmTarget !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmTarget === "cancelled"
                ? "Cancel this order?"
                : "Mark this order as returned?"}
            </DialogTitle>
            <DialogDescription>
              {confirmTarget === "cancelled"
                ? `This will move ${order.orderNumber} to Cancelled and log the action.`
                : `This will move ${order.orderNumber} to Returned and log the action.`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <label
              htmlFor="confirm-status-note"
              className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground"
            >
              Reason / note (optional)
            </label>
            <input
              id="confirm-status-note"
              type="text"
              value={confirmNote}
              onChange={(e) => setConfirmNote(e.target.value)}
              placeholder="Add an internal note"
              maxLength={300}
              className="field-input"
            />
          </div>

          <DialogFooter>
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Keep order
            </button>
            <button
              type="button"
              disabled={advanceMutation.isPending}
              onClick={() => {
                if (confirmTarget) {
                  runStatusUpdate({
                    to: confirmTarget,
                    note: confirmNote.trim() || undefined,
                  });
                }
              }}
              className="button-primary text-xs px-5 py-2"
            >
              {advanceMutation.isPending
                ? "Updating..."
                : confirmTarget === "cancelled"
                ? "Confirm cancel"
                : "Confirm return"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

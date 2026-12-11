import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMeta } from "@/lib/use-meta";
import {
  formatPrice,
  formatSizeLabel,
  MAX_BAG_QUANTITY,
  MIN_BAG_QUANTITY,
  products,
  useStore,
} from "@/store/Storefront";

const FREE_DELIVERY_THRESHOLD = 5000;
const STANDARD_DELIVERY_CHARGE = 199;

export default function ConfirmPage() {
  useMeta({
    title: "Checkout | main character cultr",
    description:
      "Complete your order securely. Confirm your delivery address, review the pieces in your bag, and place your main character cultr order.",
    robots: "noindex, nofollow",
  });

  const [, navigate] = useLocation();
  const { bag, catalogProducts, checkoutAddress, setQuantity, removeFromBag, toast } =
    useStore();

  const lines = bag
    .map((line) => ({
      ...line,
      product:
        catalogProducts.find((p) => p.id === line.productId) ??
        products.find((p) => p.id === line.productId),
    }))
    .filter((line): line is typeof line & { product: NonNullable<typeof line.product> } =>
      Boolean(line.product)
    );

  const totalCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0
  );
  const mrpTotal = lines.reduce((sum, line) => {
    const unitMrp =
      line.product.compareAtPrice && line.product.compareAtPrice > line.product.price
        ? line.product.compareAtPrice
        : line.product.price;
    return sum + unitMrp * line.quantity;
  }, 0);
  const discount = mrpTotal - subtotal;
  const hasCompareAtDiscount = discount > 0;
  const isFreeDelivery = totalCount > 0 && subtotal >= FREE_DELIVERY_THRESHOLD;
  const deliveryCharge =
    totalCount === 0 ? 0 : isFreeDelivery ? 0 : STANDARD_DELIVERY_CHARGE;
  const totalAmount = totalCount === 0 ? 0 : subtotal + deliveryCharge;

  const hasAddress = Boolean(checkoutAddress);
  const hasItems = lines.length > 0;
  const isContinueDisabled = !hasAddress || !hasItems;

  const disabledReason =
    !hasAddress && !hasItems
      ? "Add a delivery address and at least one item to continue to payment."
      : !hasAddress
      ? "Add a delivery address to continue to payment."
      : !hasItems
      ? "Your bag is empty. Add an item to continue to payment."
      : "";

  const addressLineParts = checkoutAddress
    ? [
        checkoutAddress.houseBuilding,
        checkoutAddress.roadArea,
        checkoutAddress.landmark ? `Landmark: ${checkoutAddress.landmark}` : "",
      ].filter(Boolean)
    : [];

  return (
    <div className="catalog-page confirm-page max-w-6xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span>{" "}
        <Link href="/address" className="hover:text-[var(--blue)] transition-colors">
          ADDRESS
        </Link>{" "}
        <span>/</span> CONFIRM DETAILS
      </div>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-[13px] font-medium text-[var(--muted)]">
            Step 2 of 3
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-1 text-[var(--text)]">
            Confirm details
          </h1>
        </div>
        <Link
          href="/address"
          className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Numbered Step Cards */}
        <div className="lg:col-span-8 space-y-5 min-w-0">
          {/* Step 1: Deliver to */}
          <section
            aria-labelledby="confirm-step-deliver"
            className="glass-card p-5 sm:p-7"
          >
            <div className="confirm-step-header">
              <div className="flex items-center gap-3 min-w-0">
                <span className="confirm-step-badge" aria-hidden="true">
                  1
                </span>
                <h2
                  id="confirm-step-deliver"
                  className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--text)] m-0"
                >
                  Deliver to
                </h2>
              </div>
              {checkoutAddress && (
                <Link
                  href="/address"
                  aria-label="Change delivery address"
                  className="confirm-change-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  Change
                </Link>
              )}
            </div>

            {checkoutAddress ? (
              <div className="mt-4 pt-4 border-t border-[var(--line)] space-y-1.5 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-display text-base font-bold text-[var(--text)]">
                    {checkoutAddress.fullName}
                  </strong>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-[var(--blue)]">
                    <MapPin size={10} aria-hidden="true" />
                    {checkoutAddress.addressType}
                  </span>
                </div>
                <p className="m-0 text-xs sm:text-sm text-[var(--muted)] leading-relaxed break-words">
                  {addressLineParts.join(", ")}
                </p>
                <p className="m-0 text-xs sm:text-sm text-[var(--text)] font-medium">
                  {checkoutAddress.city}, {checkoutAddress.state} -{" "}
                  {checkoutAddress.pincode}
                </p>
                <p className="m-0 pt-1 text-xs text-[var(--muted)]">
                  Mobile:{" "}
                  <span className="font-semibold text-[var(--text)]">
                    +91 {checkoutAddress.mobile}
                  </span>
                </p>
              </div>
            ) : (
              <div className="mt-4 pt-4 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                <p className="m-0 text-sm text-[var(--muted)]">
                  No address added yet
                </p>
                <Link
                  href="/address"
                  aria-label="Add delivery address"
                  className="confirm-change-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  Add address
                </Link>
              </div>
            )}
          </section>

          {/* Step 2: Order items */}
          <section
            aria-labelledby="confirm-step-items"
            className="glass-card p-5 sm:p-7"
          >
            <div className="confirm-step-header">
              <div className="flex items-center gap-3 min-w-0">
                <span className="confirm-step-badge" aria-hidden="true">
                  2
                </span>
                <h2
                  id="confirm-step-items"
                  className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[var(--text)] m-0"
                >
                  Order items
                </h2>
              </div>
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[var(--blue)]">
                {totalCount} {totalCount === 1 ? "item" : "items"}
              </span>
            </div>

            {hasItems ? (
              <ul className="mt-4 pt-2 border-t border-[var(--line)] divide-y divide-[var(--line)] list-none p-0 m-0">
                {lines.map((line) => {
                  const displayColor = line.color || line.product.color;
                  const atMin = line.quantity <= MIN_BAG_QUANTITY;
                  const atMax = line.quantity >= MAX_BAG_QUANTITY;
                  const lineTotal = line.product.price * line.quantity;
                  const hasItemCompare =
                    Boolean(line.product.compareAtPrice) &&
                    line.product.compareAtPrice! > line.product.price;
                  const lineMrp = hasItemCompare
                    ? line.product.compareAtPrice! * line.quantity
                    : lineTotal;

                  return (
                    <li
                      key={`${line.productId}-${line.size}-${displayColor}`}
                      className="confirm-item-row"
                    >
                      <Link
                        href={`/product/${line.product.id}`}
                        className="bag-image confirm-item-image focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                        aria-label={`View ${line.product.name}`}
                      >
                        <img src={line.product.image} alt={line.product.name} />
                      </Link>

                      <div className="min-w-0 flex flex-col gap-1">
                        <Link
                          href={`/product/${line.product.id}`}
                          className="font-display text-sm sm:text-base font-semibold text-[var(--text)] hover:text-[var(--blue)] transition-colors truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                        >
                          {line.product.name}
                        </Link>
                        <p className="m-0 text-[13px] font-normal text-[var(--muted)]">
                          Size: <span className="text-[var(--text)] font-normal">{formatSizeLabel(line.size)}</span>
                          {" · "}
                          Color:{" "}
                          <span className="text-[var(--text)] font-normal">
                            {displayColor}
                          </span>
                        </p>

                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <strong className="font-display text-sm font-bold text-[var(--blue)]">
                            {formatPrice(lineTotal)}
                          </strong>
                          {hasItemCompare && (
                            <span className="text-xs line-through text-[var(--muted)]">
                              {formatPrice(lineMrp)}
                            </span>
                          )}
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-3">
                          <div
                            className="quantity-control"
                            role="group"
                            aria-label={`Quantity for ${line.product.name}`}
                          >
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              disabled={atMin}
                              onClick={() =>
                                setQuantity(
                                  line.productId,
                                  line.size,
                                  line.quantity - 1,
                                  displayColor
                                )
                              }
                              className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                            >
                              <Minus size={13} aria-hidden="true" />
                            </button>
                            <span aria-live="polite">{line.quantity}</span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={atMax}
                              title={
                                atMax
                                  ? `Maximum quantity is ${MAX_BAG_QUANTITY}`
                                  : undefined
                              }
                              onClick={() =>
                                setQuantity(
                                  line.productId,
                                  line.size,
                                  line.quantity + 1,
                                  displayColor
                                )
                              }
                              className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                            >
                              <Plus size={13} aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            className="remove-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                            aria-label={`Remove ${line.product.name} from bag`}
                            onClick={() => {
                              removeFromBag(line.productId, line.size, displayColor);
                              toast("Removed from your bag", "info");
                            }}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-4 pt-6 pb-2 border-t border-[var(--line)] text-center space-y-3">
                <div
                  className="mx-auto w-11 h-11 rounded-full bg-[var(--surface-2)] text-[var(--blue)] flex items-center justify-center"
                  aria-hidden="true"
                >
                  <ShoppingBag size={20} />
                </div>
                <p className="m-0 text-sm text-[var(--muted)]">
                  Your bag is empty. Add pieces before continuing to payment.
                </p>
                <Link
                  href="/collections"
                  className="button-primary inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  <span>Browse collections</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Sticky Price Details Card */}
        <aside
          aria-labelledby="confirm-price-details"
          className="order-summary lg:col-span-4"
        >
          <h2 id="confirm-price-details" className="!text-xl sm:!text-2xl !mb-4">
            Price details
          </h2>

          <div className="summary-row">
            <span>
              Price ({totalCount} {totalCount === 1 ? "item" : "items"})
            </span>
            <strong>{formatPrice(mrpTotal)}</strong>
          </div>

          {hasCompareAtDiscount && (
            <div className="summary-row">
              <span>Discount</span>
              <strong className="!text-[var(--blue)]">
                -{formatPrice(discount)}
              </strong>
            </div>
          )}

          <div className="summary-row">
            <span>Delivery charges</span>
            <span>
              {totalCount === 0 ? (
                <strong>{formatPrice(0)}</strong>
              ) : isFreeDelivery ? (
                <>
                  <span className="line-through text-[var(--muted)] mr-1.5">
                    {formatPrice(STANDARD_DELIVERY_CHARGE)}
                  </span>
                  <strong className="!text-[var(--blue)]">Free</strong>
                </>
              ) : (
                <strong>{formatPrice(deliveryCharge)}</strong>
              )}
            </span>
          </div>

          <div className="summary-total">
            <span>Total amount</span>
            <strong>{formatPrice(totalAmount)}</strong>
          </div>

          {hasCompareAtDiscount && (
            <p className="confirm-savings">
              You will save {formatPrice(discount)} on this order
            </p>
          )}

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              disabled={isContinueDisabled}
              aria-describedby={isContinueDisabled ? "confirm-disabled-reason" : undefined}
              className="button-primary w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              onClick={() => navigate("/payments")}
            >
              <span>Continue to payment</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            {isContinueDisabled && (
              <p
                id="confirm-disabled-reason"
                role="status"
                className="m-0 text-xs font-medium text-[var(--blue)] leading-relaxed"
              >
                {disabledReason}
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="confirm-mobile-bar lg:hidden">
        {isContinueDisabled && (
          <p
            role="status"
            className="m-0 mb-2 text-[11px] font-medium text-[var(--blue)] leading-snug"
          >
            {disabledReason}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[10px] font-display font-bold uppercase tracking-wider text-[var(--muted)]">
              Total amount
            </span>
            <strong className="font-display text-lg font-bold text-[var(--text)]">
              {formatPrice(totalAmount)}
            </strong>
          </div>
          <button
            type="button"
            disabled={isContinueDisabled}
            aria-label="Continue to payment"
            className="button-primary shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            onClick={() => navigate("/payments")}
          >
            <span>Continue</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

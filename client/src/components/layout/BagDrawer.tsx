import { useEffect } from "react";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import type { BagLine, Product } from "@/store/Storefront";

const FREE_SHIPPING_THRESHOLD = 5000;

function formatRupees(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatSize(size: string): string {
  return size === "ONE" ? "One size" : size;
}

export interface BagDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  bag: BagLine[];
  catalogProducts: Product[];
  fallbackProducts: Product[];
  maxQuantity: number;
  onUpdateQuantity: (
    productId: string,
    size: string,
    quantity: number,
    color?: string
  ) => void;
  onRemove: (productId: string, size: string, color?: string) => void;
}

export function BagDrawer({
  isOpen,
  onClose,
  bag,
  catalogProducts,
  fallbackProducts,
  maxQuantity,
  onUpdateQuantity,
  onRemove,
}: BagDrawerProps) {
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const lines = bag
    .map((line) => ({
      ...line,
      product:
        catalogProducts.find((p) => p.id === line.productId) ??
        fallbackProducts.find((p) => p.id === line.productId),
    }))
    .filter(
      (
        line
      ): line is typeof line & { product: NonNullable<typeof line.product> } =>
        Boolean(line.product)
    );

  const totalCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0
  );
  const remainingForFreeShipping = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD - subtotal
  );
  const shippingProgress = Math.min(
    100,
    Math.round((subtotal / FREE_SHIPPING_THRESHOLD) * 100)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#071430]/45 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Slide-over Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="relative z-10 w-full max-w-md h-full bg-white dark:bg-[#07090f] text-[var(--text)] border-l border-[var(--line)] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 h-16 border-b border-[var(--line)] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <ShoppingBag size={18} className="text-[var(--blue)]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold tracking-tight m-0">
                  Your bag ({totalCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping bag"
                className="w-9 h-9 rounded-full border border-[var(--line)] inline-flex items-center justify-center text-foreground/80 hover:border-[var(--blue)] hover:text-[var(--blue)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {/* Complimentary Shipping Progress Bar */}
            {lines.length > 0 && (
              <div className="px-5 sm:px-6 py-3.5 bg-[var(--surface-2)]/70 border-b border-[var(--line)] space-y-2 shrink-0">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--text)]">
                  <Truck size={14} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
                  {remainingForFreeShipping === 0 ? (
                    <span>Complimentary shipping unlocked</span>
                  ) : (
                    <span>
                      Add{" "}
                      <strong className="font-semibold text-[var(--blue)]">
                        {formatRupees(remainingForFreeShipping)}
                      </strong>{" "}
                      more for complimentary shipping
                    </span>
                  )}
                </div>
                <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#0057ff] to-[#0094ff] transition-all duration-300"
                    style={{ width: `${shippingProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Items List / Empty State */}
            <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
              {lines.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[var(--surface-2)] flex items-center justify-center text-[var(--muted)]">
                    <ShoppingBag size={22} aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-display text-lg font-semibold m-0">
                      Your bag is empty
                    </p>
                    <p className="text-sm text-[var(--muted)] max-w-xs m-0">
                      Add silhouettes from the collection to review them here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/collections");
                    }}
                    className="button-primary px-6"
                  >
                    <span>Explore collection</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <ul className="space-y-4 m-0 p-0 list-none">
                  {lines.map((line) => (
                    <li
                      key={`${line.productId}-${line.size}-${line.color}`}
                      className="flex gap-3.5 pb-4 border-b border-[var(--line)] last:border-b-0"
                    >
                      <Link
                        href={`/product/${line.productId}`}
                        onClick={onClose}
                        className="w-20 h-24 rounded-lg overflow-hidden bg-[var(--surface-2)] shrink-0 border border-[var(--line)]"
                      >
                        <img
                          src={line.product.image}
                          alt={line.product.name}
                          className="w-full h-full object-cover"
                        />
                      </Link>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/product/${line.productId}`}
                              onClick={onClose}
                              className="font-display text-sm font-medium text-[var(--text)] hover:text-[var(--blue)] transition-colors block truncate"
                            >
                              {line.product.name}
                            </Link>
                            <p className="text-xs text-[var(--muted)] mt-0.5 mb-0">
                              Size {formatSize(line.size)}
                              {line.color ? ` · ${line.color}` : ""}
                            </p>
                          </div>
                          <span className="font-display text-sm font-semibold tabular-nums shrink-0">
                            {formatRupees(line.product.price * line.quantity)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2">
                          <div
                            className="inline-flex items-center rounded-lg border border-[var(--line)] h-8"
                            role="group"
                            aria-label={`Quantity for ${line.product.name}`}
                          >
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              disabled={line.quantity <= 1}
                              onClick={() =>
                                onUpdateQuantity(
                                  line.productId,
                                  line.size,
                                  line.quantity - 1,
                                  line.color
                                )
                              }
                              className="w-7 h-full inline-flex items-center justify-center text-foreground/80 hover:text-[var(--blue)] disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              <Minus size={12} aria-hidden="true" />
                            </button>
                            <span className="w-7 text-center text-xs font-medium tabular-nums">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              disabled={line.quantity >= maxQuantity}
                              onClick={() =>
                                onUpdateQuantity(
                                  line.productId,
                                  line.size,
                                  line.quantity + 1,
                                  line.color
                                )
                              }
                              className="w-7 h-full inline-flex items-center justify-center text-foreground/80 hover:text-[var(--blue)] disabled:opacity-35 disabled:cursor-not-allowed"
                            >
                              <Plus size={12} aria-hidden="true" />
                            </button>
                          </div>

                          <button
                            type="button"
                            aria-label={`Remove ${line.product.name} from bag`}
                            onClick={() =>
                              onRemove(line.productId, line.size, line.color)
                            }
                            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-red-500 transition-colors px-2 py-1 rounded"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer Actions */}
            {lines.length > 0 && (
              <div className="px-5 sm:px-6 py-4 border-t border-[var(--line)] bg-white dark:bg-[#07090f] space-y-3 shrink-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[var(--muted)]">Subtotal</span>
                  <strong className="font-display text-base font-semibold tabular-nums">
                    {formatRupees(subtotal)}
                  </strong>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/bag");
                    }}
                    className="buy-now w-full justify-center"
                  >
                    View full bag
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate("/address");
                    }}
                    className="button-primary w-full justify-center"
                  >
                    <span>Checkout</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

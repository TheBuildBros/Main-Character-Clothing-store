import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  formatPrice,
  formatSizeLabel,
  MAX_BAG_QUANTITY,
  products,
  useStore,
} from "@/store/Storefront";
import { ScrollReveal } from "@/components/MotionPrimitives";
import { useMeta } from "@/lib/use-meta";

const FREE_SHIPPING_THRESHOLD = 5000;
const STANDARD_SHIPPING_CHARGE = 199;

export default function Bag() {
  useMeta({
    title: "Your bag | MainCharacterCulture",
    description:
      "The pieces you have chosen so far. Review your sizes, check your delivery total, and move smoothly to checkout with MainCharacterCulture.",
    robots: "noindex, nofollow",
  });

  const [, navigate] = useLocation();
  const { bag, catalogProducts, setQuantity, removeFromBag, toast } = useStore();
  const sourceProducts = catalogProducts.length > 0 ? catalogProducts : products;

  const lines = bag
    .map((line) => ({
      ...line,
      product:
        catalogProducts.find((p) => p.id === line.productId) ??
        products.find((p) => p.id === line.productId),
    }))
    .filter(
      (line): line is typeof line & { product: NonNullable<typeof line.product> } =>
        Boolean(line.product)
    );

  const totalCount = lines.reduce((n, line) => n + line.quantity, 0);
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
  const shippingCost =
    totalCount === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_CHARGE;
  const orderTotal = subtotal + shippingCost;

  if (!lines.length) {
    return (
      <div className="bag-page max-w-5xl mx-auto">
        <div className="breadcrumbs">
          <Link href="/" className="hover:text-[var(--blue)] transition-colors">
            HOME
          </Link>{" "}
          <span>/</span> YOUR BAG
        </div>
        <ScrollReveal>
          <div className="empty-bag">
            <div className="empty-bag-icon" aria-hidden="true">
              <ShoppingBag size={24} />
            </div>
            <h1>Your bag is empty</h1>
            <p>Explore the collection and add pieces you want to purchase.</p>
            <Link
              className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              href="/collections"
            >
              Continue shopping <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>
        {sourceProducts.length > 0 && (
          <div className="bag-recommend">
            <h2>Recommended pieces</h2>
            <div className="mini-recommendations">
              {sourceProducts.slice(0, 3).map((p) => (
                <Link href={`/product/${p.id}`} key={p.id}>
                  <img src={p.image} alt={p.name} />
                  <span>{p.name}</span>
                  <strong>{formatPrice(p.price)}</strong>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bag-page max-w-7xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span> YOUR BAG
      </div>

      <ScrollReveal>
        <div className="bag-heading">
          <h1>Shopping bag</h1>
          <span>
            {totalCount} {totalCount === 1 ? "item" : "items"}
          </span>
        </div>
      </ScrollReveal>

      <div className="bag-layout">
        <section className="bag-lines" aria-label="Items in your bag">
          <AnimatePresence>
            {lines.map((line) => {
              const displayColor = line.color || line.product.color;
              const atMax = line.quantity >= MAX_BAG_QUANTITY;
              return (
                <motion.article
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="bag-line"
                  key={`${line.productId}-${line.size}-${displayColor}`}
                >
                  <Link href={`/product/${line.product.id}`} className="bag-image">
                    <img src={line.product.image} alt={line.product.name} />
                  </Link>
                  <div className="bag-item-copy">
                    <span className="text-[13px] text-[var(--muted)]">
                      {line.product.category}
                    </span>
                    <Link href={`/product/${line.product.id}`} className="bag-item-name">
                      {line.product.name}
                    </Link>
                    <span className="bag-item-meta">
                      {displayColor} · Size {formatSizeLabel(line.size)}
                    </span>
                    <div className="bag-item-bottom">
                      <div className="quantity-control" role="group" aria-label={`Quantity for ${line.product.name}`}>
                        <button
                          type="button"
                          aria-label={`Decrease quantity for ${line.product.name}`}
                          onClick={() =>
                            line.quantity === 1
                              ? removeFromBag(line.productId, line.size, displayColor)
                              : setQuantity(
                                  line.productId,
                                  line.size,
                                  line.quantity - 1,
                                  displayColor
                                )
                          }
                          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                        >
                          <Minus size={13} aria-hidden="true" />
                        </button>
                        <span aria-live="polite">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label={
                            atMax
                              ? `Maximum quantity (${MAX_BAG_QUANTITY}) reached for ${line.product.name}`
                              : `Increase quantity for ${line.product.name}`
                          }
                          disabled={atMax}
                          title={atMax ? `Maximum quantity is ${MAX_BAG_QUANTITY}` : undefined}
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
                  <div className="text-right">
                    <strong className="bag-line-price block">
                      {formatPrice(line.product.price * line.quantity)}
                    </strong>
                    {line.product.compareAtPrice &&
                      line.product.compareAtPrice > line.product.price && (
                        <span className="text-[13px] line-through text-[var(--muted)] tabular-nums">
                          {formatPrice(line.product.compareAtPrice * line.quantity)}
                        </span>
                      )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </section>

        <aside className="order-summary">
          <h2>Order summary</h2>
          <div className="summary-row">
            <span>Subtotal</span>
            <strong>{formatPrice(mrpTotal)}</strong>
          </div>
          {discount > 0 && (
            <div className="summary-row">
              <span>Discount</span>
              <strong className="!text-[var(--blue)]">-{formatPrice(discount)}</strong>
            </div>
          )}
          <div className="summary-row">
            <span>Shipping</span>
            <span>
              {shippingCost === 0 ? "Free" : formatPrice(shippingCost)}
            </span>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>{formatPrice(orderTotal)}</strong>
          </div>
          <p className="tax-note">
            Inclusive of taxes. Complimentary shipping on orders above ₹5,000.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.99 }}
            className="button-primary checkout-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            onClick={() => navigate("/address")}
          >
            Continue to checkout <ArrowRight size={16} aria-hidden="true" />
          </motion.button>
          <div className="secure-note">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Encrypted checkout with 14-day return guarantee.</span>
          </div>
          <Link className="continue-link" href="/collections">
            <ArrowLeft size={15} aria-hidden="true" /> Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}

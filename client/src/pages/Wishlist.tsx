import { ArrowLeft, ArrowRight, Heart, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import {
  formatPrice,
  formatSizeLabel,
  products,
  useStore,
} from "@/store/Storefront";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function Wishlist() {
  const {
    wishlistItems,
    wishlistLoading,
    catalogProducts,
    toggleFavorite,
    addToBag,
    toast,
  } = useStore();

  const recommendations =
    catalogProducts.length > 0 ? catalogProducts.slice(0, 3) : products.slice(0, 3);

  if (wishlistLoading && wishlistItems.length === 0) {
    return (
      <div className="bag-page max-w-5xl mx-auto" aria-busy="true">
        <div className="breadcrumbs">
          <Link href="/" className="hover:text-[var(--blue)] transition-colors">
            HOME
          </Link>{" "}
          <span>/</span> WISHLIST
        </div>
        <div className="empty-bag">
          <p role="status" className="text-sm text-[var(--muted)]">
            Loading your wishlist...
          </p>
        </div>
      </div>
    );
  }

  if (!wishlistItems.length) {
    return (
      <div className="bag-page max-w-5xl mx-auto">
        <div className="breadcrumbs">
          <Link href="/" className="hover:text-[var(--blue)] transition-colors">
            HOME
          </Link>{" "}
          <span>/</span> WISHLIST
        </div>
        <ScrollReveal>
          <div className="empty-bag">
            <div className="empty-bag-icon" aria-hidden="true">
              <Heart size={26} />
            </div>
            <span className="eyebrow">SAVED FOR LATER</span>
            <h1>
              Your wishlist is
              <br />
              waiting for you.
            </h1>
            <p>Tap the heart on any piece to keep track of your favorites here.</p>
            <Link
              className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              href="/collections"
            >
              Continue shopping <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>
        <div className="bag-recommend">
          <h2>Good place to start</h2>
          <div className="mini-recommendations">
            {recommendations.map((p) => (
              <Link href={`/product/${p.id}`} key={p.id}>
                <img src={p.image} alt={p.name} />
                <span>{p.name}</span>
                <strong>{formatPrice(p.price)}</strong>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bag-page max-w-7xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span> WISHLIST
      </div>

      <ScrollReveal>
        <div className="bag-heading">
          <div>
            <span className="eyebrow">SAVED FOR LATER</span>
            <h1>
              Your wishlist<span className="blue-period">.</span>
            </h1>
          </div>
          <span>
            {wishlistItems.length}{" "}
            {wishlistItems.length === 1 ? "PIECE" : "PIECES"}
          </span>
        </div>
      </ScrollReveal>

      <section className="bag-lines mt-4" aria-label="Saved wishlist items">
        <AnimatePresence>
          {wishlistItems.map((item) => {
            const selectableSizes = item.sizes
              .filter((row) => row.status !== "sold_out")
              .map((row) => row.size);
            const isSoldOut =
              item.stockStatus === "sold_out" || selectableSizes.length === 0;
            const defaultSize = selectableSizes.includes("M")
              ? "M"
              : selectableSizes[0] ?? "";
            const allSizeLabels = item.sizes.map((row) => formatSizeLabel(row.size));

            return (
              <motion.article
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="bag-line"
                key={item.slug}
              >
                <Link href={`/product/${item.slug}`} className="bag-image">
                  <img src={item.imageUrl} alt={item.name} />
                </Link>
                <div className="bag-item-copy">
                  <span className="eyebrow">{item.category}</span>
                  <Link href={`/product/${item.slug}`} className="bag-item-name">
                    {item.name}
                  </Link>
                  <span className="bag-item-meta">
                    {item.color}
                    {allSizeLabels.length > 0 && (
                      <>
                        {" · "}
                        {allSizeLabels.length === 1
                          ? allSizeLabels[0]
                          : `Sizes ${allSizeLabels.join(" · ")}`}
                      </>
                    )}
                    {isSoldOut
                      ? " · Sold out"
                      : item.stockStatus === "low_stock"
                      ? " · Low stock"
                      : ""}
                  </span>
                  <div className="bag-item-bottom flex-wrap">
                    <button
                      type="button"
                      disabled={isSoldOut}
                      aria-disabled={isSoldOut}
                      className="button-primary !min-h-[36px] !px-4 !text-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                      aria-label={
                        isSoldOut
                          ? `${item.name} is sold out`
                          : `Add ${item.name} (Size ${formatSizeLabel(defaultSize)}) to bag`
                      }
                      onClick={() => {
                        if (isSoldOut || !defaultSize) return;
                        addToBag(item.slug, defaultSize, 1, item.color);
                      }}
                    >
                      <ShoppingBag size={13} aria-hidden="true" />
                      <span>
                        {isSoldOut
                          ? "Sold out"
                          : `Add to bag · ${formatSizeLabel(defaultSize)}`}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="remove-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                      aria-label={`Remove ${item.name} from wishlist`}
                      onClick={() => {
                        toggleFavorite(item.slug);
                        toast("Removed from wishlist", "info");
                      }}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
                <strong className="bag-line-price">
                  {formatPrice(item.priceRupees)}
                </strong>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </section>

      <Link className="continue-link" href="/collections">
        <ArrowLeft size={15} aria-hidden="true" /> Continue shopping
      </Link>
    </div>
  );
}

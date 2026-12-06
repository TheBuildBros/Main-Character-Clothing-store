import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Heart, Minus, Plus } from "lucide-react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { motion } from "framer-motion";
import { trpc } from "@/lib/trpc";
import {
  formatPrice,
  formatSizeLabel,
  mapCatalogCategoryLabel,
  mapCatalogListItemToProduct,
  mapCatalogTagLabel,
  MAX_BAG_QUANTITY,
  MIN_BAG_QUANTITY,
  ProductCard,
  useStore,
} from "@/store/Storefront";
import {
  DEFAULT_CARE_INSTRUCTIONS,
  DEFAULT_REPLACEMENT_POLICY,
  DEFAULT_RETURN_POLICY,
} from "@/store/policies";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ScrollReveal, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

export default function Product() {
  const [, navigate] = useLocation();
  const [, params] = useRoute("/product/:id");
  const search = useSearch();
  const slug = params?.id ?? "";

  const productQuery = trpc.catalog.getProduct.useQuery(
    { slug },
    { enabled: Boolean(slug), retry: false, refetchOnWindowFocus: false }
  );
  const relatedQuery = trpc.catalog.listProducts.useQuery(
    { limit: 4 },
    { retry: false, refetchOnWindowFocus: false }
  );

  const product = productQuery.data;

  const {
    bag,
    addToBag,
    favorites,
    toggleFavorite,
    toast,
    selectedSizes,
    setSelectedSize,
  } = useStore();

  const [size, setSize] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(MIN_BAG_QUANTITY);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [sizeFocusRequested, setSizeFocusRequested] = useState(false);
  const [actionNotice, setActionNotice] = useState("");
  const addedTimerRef = useRef<number | null>(null);
  const sizeGroupRef = useRef<HTMLDivElement | null>(null);
  const firstSelectableSizeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!product) {
      setSize("");
      setSelectedColor("");
      return;
    }

    const selectable = product.sizes.filter((row) => row.status !== "sold_out");
    const saved = selectedSizes[product.slug];
    const nextSize =
      saved && selectable.some((row) => row.size === saved)
        ? saved
        : product.sizes.length === 1 && selectable.length === 1
        ? selectable[0].size
        : "";

    setSize(nextSize);
    setSelectedColor(product.color);
    setAdded(false);
    setQuantity(MIN_BAG_QUANTITY);
    setShowSizeGuide(false);
    setSizeFocusRequested(false);
    setActionNotice("");
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
      addedTimerRef.current = null;
    }
    // Intentionally sync selection when product data/slug changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, product?.slug, product?.color, product?.sizes]);

  useEffect(() => {
    if (!product) return;
    const query = new URLSearchParams(search);
    if (query.get("focus") !== "size") {
      setSizeFocusRequested(false);
      return;
    }
    setSizeFocusRequested(true);
    const timer = window.setTimeout(() => {
      const target = firstSelectableSizeRef.current ?? sizeGroupRef.current;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [search, slug, product]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  if (productQuery.isPending) {
    return (
      <div className="product-detail-page max-w-7xl mx-auto" aria-busy="true">
        <div className="breadcrumbs">
          <Link href="/" className="hover:text-[var(--blue)] transition-colors">
            HOME
          </Link>{" "}
          <span>/</span>{" "}
          <Link href="/collections" className="hover:text-[var(--blue)] transition-colors">
            SHOP ALL
          </Link>
        </div>
        <div className="product-detail">
          <div className="skeleton-image" />
          <div className="detail-copy space-y-4">
            <div className="skeleton-line short" />
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
            <p role="status" className="text-xs text-[var(--muted)]">
              Loading product details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <div className="product-detail-page max-w-4xl mx-auto">
        <div className="empty-results product-missing">
          <h1>This piece is out of frame.</h1>
          <p>
            We could not find this product, or it is not currently published. There are
            more pieces to explore.
          </p>
          <Link
            className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            href="/collections"
          >
            Back to the collection
          </Link>
        </div>
      </div>
    );
  }

  const sizeRows = product.sizes;
  const hasNoSizes = sizeRows.length === 0;
  const selectableSizes = sizeRows.filter((row) => row.status !== "sold_out");
  const isAllSoldOut = sizeRows.length > 0 && selectableSizes.length === 0;
  const isUnavailable = hasNoSizes || isAllSoldOut;
  const unavailableReason = hasNoSizes
    ? "Size not available yet"
    : isAllSoldOut
    ? "This product is sold out"
    : "";

  const isSaved = favorites.includes(product.slug);
  const priceRupees = Math.round(product.pricePaise / 100);
  const compareAtRupees =
    product.compareAtPricePaise != null
      ? Math.round(product.compareAtPricePaise / 100)
      : undefined;
  const primaryImageUrl = product.images[0]?.url ?? product.imageUrl ?? "";
  const primaryImageAlt = product.images[0]?.alt ?? product.name;
  const categoryLabel = mapCatalogCategoryLabel(product.category);
  const tagLabel = mapCatalogTagLabel(product.tags[0]);

  const matchingBagLine = size
    ? bag.find(
        (line) =>
          line.productId === product.slug &&
          line.size === size &&
          line.color === selectedColor
      )
    : undefined;

  const totalProductInBag = bag
    .filter((line) => line.productId === product.slug)
    .reduce((sum, line) => sum + line.quantity, 0);

  const focusSizePicker = () => {
    setSizeFocusRequested(true);
    const target = sizeGroupRef.current ?? firstSelectableSizeRef.current;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.focus();
    }
  };

  const onAdd = () => {
    if (isUnavailable) return;
    if (!size) {
      setActionNotice("Please select a size first");
      focusSizePicker();
      return;
    }
    if (!selectedColor.trim()) {
      setActionNotice("Please select a color first");
      return;
    }
    setActionNotice("");
    addToBag(product.slug, size, quantity, selectedColor);
    setAdded(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setAdded(false);
      addedTimerRef.current = null;
    }, 1500);
  };

  const onBuyNow = () => {
    if (isUnavailable) return;
    if (!size) {
      setActionNotice("Please select a size first");
      focusSizePicker();
      return;
    }
    if (!selectedColor.trim()) {
      setActionNotice("Please select a color first");
      return;
    }
    setActionNotice("");
    addToBag(product.slug, size, quantity, selectedColor);
    navigate("/address");
  };

  const firstSelectableIndex = sizeRows.findIndex((row) => row.status !== "sold_out");
  const relatedProducts = (relatedQuery.data ?? [])
    .filter((item) => item.slug !== product.slug)
    .slice(0, 3)
    .map(mapCatalogListItemToProduct);

  return (
    <div className="product-detail-page max-w-7xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span>{" "}
        <Link href="/collections" className="hover:text-[var(--blue)] transition-colors">
          SHOP ALL
        </Link>{" "}
        <span>/</span> {categoryLabel.toUpperCase()}
      </div>

      <div className="product-detail">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="detail-image"
        >
          <img
            src={primaryImageUrl}
            alt={primaryImageAlt}
            style={{ backgroundColor: "#edf4ff" }}
          />
          <span className="detail-image-caption">
            MC / OBJECT STUDY {product.slug.slice(0, 2).toUpperCase()}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="detail-copy"
        >
          <span className="eyebrow">{tagLabel || "主人公 オリジナル"}</span>
          <h1>
            {product.name}
            <span className="blue-period">.</span>
          </h1>
          <div className="detail-price flex items-baseline gap-2.5">
            <span>{formatPrice(priceRupees)}</span>
            {compareAtRupees && compareAtRupees > priceRupees && (
              <span className="line-through text-[var(--muted)] text-xs font-medium">
                {formatPrice(compareAtRupees)}
              </span>
            )}
            <span className="text-[10px] tracking-[0.12em] text-[var(--muted)] font-semibold">
              INCL. TAX
            </span>
          </div>
          {product.description && (
            <p className="detail-description">{product.description}</p>
          )}

          <div className="detail-color">
            <span>COLOR</span>
            <button
              type="button"
              aria-pressed={selectedColor === product.color}
              aria-label={`Select color ${product.color}`}
              onClick={() => setSelectedColor(product.color)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)] ${
                selectedColor === product.color
                  ? "border-[var(--blue)] bg-[var(--surface)] text-[var(--text)]"
                  : "border-[var(--line)] bg-transparent text-[var(--muted)]"
              }`}
            >
              <i
                style={{ background: product.colorHex ?? "#0057ff" }}
                aria-hidden="true"
              />
              <span>{product.color}</span>
            </button>
          </div>

          <div className="size-heading">
            <span>SELECT SIZE</span>
            <button
              type="button"
              className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              aria-expanded={showSizeGuide}
              aria-controls="size-guide"
              onClick={() => setShowSizeGuide((v) => !v)}
            >
              Size guide <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          {hasNoSizes ? (
            <p
              role="status"
              className="select-size-note !text-[var(--blue)] font-medium"
            >
              Size not available yet
            </p>
          ) : (
            <div
              ref={sizeGroupRef}
              tabIndex={-1}
              className={`size-selectors ${
                sizeFocusRequested && !size
                  ? "ring-2 ring-[var(--blue)] ring-offset-2 rounded-xl p-1.5 -m-1.5"
                  : ""
              }`}
              role="group"
              aria-label="Available sizes"
            >
              {sizeRows.map((row, index) => {
                const isSoldOut = row.status === "sold_out";
                const isLowStock = row.status === "low_stock";
                const displaySize = formatSizeLabel(row.size);
                const isSelected = !isSoldOut && size === row.size;

                return (
                  <motion.button
                    key={row.size}
                    ref={
                      index === firstSelectableIndex
                        ? firstSelectableSizeRef
                        : undefined
                    }
                    type="button"
                    disabled={isSoldOut}
                    aria-disabled={isSoldOut}
                    whileTap={isSoldOut ? undefined : { scale: 0.94 }}
                    aria-pressed={isSelected}
                    aria-label={
                      isSoldOut
                        ? `Size ${displaySize}, Sold out`
                        : isLowStock
                        ? `Size ${displaySize}, Only ${row.stock} left`
                        : `Size ${displaySize}`
                    }
                    className={`size-option-btn ${isSelected ? "selected" : ""} ${
                      isSoldOut ? "is-sold-out" : ""
                    } focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]`}
                    onClick={() => {
                      if (isSoldOut) return;
                      setSize(row.size);
                      setSelectedSize(product.slug, row.size);
                      setSizeFocusRequested(false);
                      setActionNotice("");
                    }}
                  >
                    <span className="size-option-label">{displaySize}</span>
                    {isSoldOut && (
                      <span className="size-option-status">Sold out</span>
                    )}
                    {isLowStock && (
                      <span className="size-option-status size-option-low">
                        Only {row.stock} left
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}

          <div id="size-guide" className={`size-guide ${showSizeGuide ? "visible" : ""}`}>
            {product.sizeGuide ||
              "Designed for a relaxed fit. Between sizes? Choose your usual size for ease, or size down for a closer fit."}
          </div>

          {(isUnavailable || actionNotice) && (
            <p
              id="product-action-reason"
              role="status"
              aria-live="polite"
              className="select-size-note !text-[var(--blue)] font-medium"
            >
              {isUnavailable ? unavailableReason : actionNotice}
            </p>
          )}

          <div className="detail-actions">
            <div className="quantity-control" role="group" aria-label="Quantity">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={isUnavailable || quantity <= MIN_BAG_QUANTITY}
                onClick={() => setQuantity((v) => Math.max(MIN_BAG_QUANTITY, v - 1))}
                className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <Minus size={13} aria-hidden="true" />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={isUnavailable || quantity >= MAX_BAG_QUANTITY}
                onClick={() => setQuantity((v) => Math.min(MAX_BAG_QUANTITY, v + 1))}
                className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <Plus size={13} aria-hidden="true" />
              </button>
            </div>
            <motion.button
              type="button"
              whileTap={isUnavailable ? undefined : { scale: 0.98 }}
              className="button-primary add-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              disabled={isUnavailable}
              aria-disabled={isUnavailable}
              aria-describedby={isUnavailable ? "product-action-reason" : undefined}
              aria-label={
                isUnavailable ? `Add to bag — ${unavailableReason}` : "Add to bag"
              }
              onClick={onAdd}
            >
              {added ? (
                <>
                  <Check size={16} aria-hidden="true" /> Added to bag
                </>
              ) : (
                <>
                  Add to bag <ArrowRight size={16} aria-hidden="true" />
                </>
              )}
            </motion.button>
            <motion.button
              type="button"
              whileTap={isUnavailable ? undefined : { scale: 0.98 }}
              disabled={isUnavailable}
              aria-disabled={isUnavailable}
              aria-describedby={isUnavailable ? "product-action-reason" : undefined}
              className="buy-now detail-buy-now focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              aria-label={`Buy ${product.name} now`}
              onClick={onBuyNow}
            >
              Buy now
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.86 }}
              className={`detail-favorite ${isSaved ? "is-favorite" : ""} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]`}
              aria-pressed={isSaved}
              aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
              onClick={() => {
                toggleFavorite(product.slug);
                toast(isSaved ? "Removed from wishlist" : "Saved to wishlist", "info");
              }}
            >
              <Heart size={18} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
            </motion.button>
          </div>

          {totalProductInBag > 0 && (
            <div className="mt-3 flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <span>
                {matchingBagLine
                  ? `${matchingBagLine.quantity} in your bag (Size ${formatSizeLabel(matchingBagLine.size)})`
                  : `${totalProductInBag} ${totalProductInBag === 1 ? "piece" : "pieces"} of this item in your bag`}
              </span>
              <Link
                href="/bag"
                className="font-semibold text-[var(--blue)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                View bag
              </Link>
            </div>
          )}

          <div className="detail-accordion">
            <Accordion type="single" collapsible className="accordion w-full flex flex-col">
              <AccordionItem value="description">
                <AccordionTrigger>Product description</AccordionTrigger>
                <AccordionContent>
                  <p className="m-0 break-words">
                    {product.description || "Details coming soon."}
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="care">
                <AccordionTrigger>Product care</AccordionTrigger>
                <AccordionContent>
                  {product.careInstructions && product.careInstructions.length > 0 ? (
                    <ul className="m-0 list-disc pl-4 space-y-1 break-words">
                      {product.careInstructions.map((instruction, index) => (
                        <li key={index}>{instruction}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="m-0 break-words">{DEFAULT_CARE_INSTRUCTIONS}</p>
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="replacement">
                <AccordionTrigger>Replacement policy</AccordionTrigger>
                <AccordionContent>
                  <p className="m-0 break-words">
                    {product.replacementPolicy || DEFAULT_REPLACEMENT_POLICY}
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="return">
                <AccordionTrigger>Return policy</AccordionTrigger>
                <AccordionContent>
                  <p className="m-0 break-words">
                    {product.returnPolicy || DEFAULT_RETURN_POLICY}
                  </p>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>

          <div className="detail-promise">
            <span>01</span> Easy returns within 14 days
          </div>
          <div className="detail-promise">
            <span>02</span> Complimentary shipping above ₹5,000
          </div>
          <div className="detail-promise">
            <span>03</span> Thoughtfully sourced, made to be worn
          </div>
        </motion.div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="you-may-like">
          <ScrollReveal>
            <div className="section-heading">
              <div>
                <span className="eyebrow">KEEP THE STORY GOING</span>
                <h2>Make it a look.</h2>
              </div>
              <Link href="/collections" className="text-link">
                Shop all <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>
          <StaggerGrid className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
            {relatedProducts.map((item) => (
              <StaggerItem key={item.id}>
                <ProductCard product={item} />
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      )}

      <Link href="/collections" className="back-to-shop">
        <ArrowLeft size={15} aria-hidden="true" /> Back to the collection
      </Link>
    </div>
  );
}

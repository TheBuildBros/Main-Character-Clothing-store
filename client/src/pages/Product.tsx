import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { motion } from "framer-motion";
import { trpc } from "@/lib/trpc";
import {
  formatPrice,
  formatSizeLabel,
  mapCatalogCategoryLabel,
  mapCatalogListItemToProduct,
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
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(MIN_BAG_QUANTITY);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [sizeFocusRequested, setSizeFocusRequested] = useState(false);
  const [actionNotice, setActionNotice] = useState("");
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [pincodeInput, setPincodeInput] = useState("");
  const [checkedPincode, setCheckedPincode] = useState("");
  const [pincodeError, setPincodeError] = useState("");
  const [showStickyBar, setShowStickyBar] = useState(false);

  const addedTimerRef = useRef<number | null>(null);
  const sizeGroupRef = useRef<HTMLDivElement | null>(null);
  const firstSelectableSizeRef = useRef<HTMLButtonElement | null>(null);
  const actionsRef = useRef<HTMLDivElement | null>(null);

  const pincodeQuery = trpc.checkout.lookupPincode.useQuery(
    { pincode: checkedPincode },
    {
      enabled: /^\d{6}$/.test(checkedPincode),
      retry: false,
      refetchOnWindowFocus: false,
    }
  );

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
    setActiveImageIndex(0);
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

  useEffect(() => {
    if (product?.name) {
      document.title = `${product.name} — 主人公`;
    } else if (productQuery.isError) {
      document.title = "Product not found — 主人公";
    }
  }, [product?.name, productQuery.isError]);

  const galleryCount =
    product && product.images.length > 0
      ? product.images.length
      : product?.imageUrl
      ? 1
      : 0;

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      } else if (e.key === "ArrowLeft" && galleryCount > 1) {
        setActiveImageIndex((prev) => (prev - 1 + galleryCount) % galleryCount);
      } else if (e.key === "ArrowRight" && galleryCount > 1) {
        setActiveImageIndex((prev) => (prev + 1) % galleryCount);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, galleryCount]);

  useEffect(() => {
    const el = actionsRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(
          !entry.isIntersecting && entry.boundingClientRect.top < 0
        );
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.slug]);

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
  const hasDiscount = Boolean(compareAtRupees && compareAtRupees > priceRupees);
  const discountPercent = hasDiscount
    ? Math.round(((compareAtRupees! - priceRupees) / compareAtRupees!) * 100)
    : 0;

  const galleryImages =
    product.images.length > 0
      ? product.images
      : product.imageUrl
      ? [{ url: product.imageUrl, alt: product.name, position: 0 }]
      : [];
  const safeImageIndex =
    galleryImages.length > 0 ? activeImageIndex % galleryImages.length : 0;
  const primaryImageUrl = galleryImages[safeImageIndex]?.url ?? "";
  const primaryImageAlt = galleryImages[safeImageIndex]?.alt ?? product.name;
  const categoryLabel = mapCatalogCategoryLabel(product.category);

  let statusBadge: { label: string; className: string } | null = null;
  if (isAllSoldOut) {
    statusBadge = { label: "Sold Out", className: "badge-sold-out" };
  } else if (hasDiscount && discountPercent > 0) {
    statusBadge = { label: `Sale · -${discountPercent}%`, className: "badge-sale" };
  } else if (product.tags.includes("limited-edition")) {
    statusBadge = { label: "Limited Edition", className: "badge-limited" };
  } else if (product.tags.includes("new-drop")) {
    statusBadge = { label: "New Arrival", className: "badge-new" };
  }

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
    addToBag(product.slug, size, quantity, selectedColor, { openDrawer: true });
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
        <div className="space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => {
              if (primaryImageUrl) setLightboxOpen(true);
            }}
            role={primaryImageUrl ? "button" : undefined}
            tabIndex={primaryImageUrl ? 0 : undefined}
            aria-label={primaryImageUrl ? `Zoom ${primaryImageAlt}` : undefined}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && primaryImageUrl) {
                e.preventDefault();
                setLightboxOpen(true);
              }
            }}
            className="detail-image cursor-zoom-in group"
          >
            <img
              src={primaryImageUrl}
              alt={primaryImageAlt}
              style={{ backgroundColor: "#f5f6f8" }}
            />
            {primaryImageUrl && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 bottom-3 w-9 h-9 rounded-full bg-white/85 dark:bg-[#07090f]/80 text-[#071430] dark:text-white border border-black/10 dark:border-white/15 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity shadow-sm"
              >
                <ZoomIn size={16} />
              </span>
            )}
            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex(
                      (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                    );
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#0b1220] border border-black/10 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  <ChevronLeft size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#0b1220] border border-black/10 flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              </>
            )}
          </motion.div>

          {galleryImages.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {galleryImages.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  aria-label={`View image ${idx + 1}`}
                  aria-pressed={idx === safeImageIndex}
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-16 h-20 rounded-lg overflow-hidden border shrink-0 transition-all cursor-pointer ${
                    idx === safeImageIndex
                      ? "border-[var(--blue)] ring-1 ring-[var(--blue)]"
                      : "border-[var(--line)] opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img.url}
                    alt={img.alt}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="detail-copy"
        >
          {statusBadge && (
            <span className={`product-badge !mt-0 mb-2 ${statusBadge.className}`}>
              {statusBadge.label}
            </span>
          )}
          <h1>{product.name}</h1>
          <div className="detail-price flex flex-wrap items-baseline gap-3">
            <span>{formatPrice(priceRupees)}</span>
            {hasDiscount && (
              <span className="line-through text-[var(--muted)] text-base font-normal">
                {formatPrice(compareAtRupees!)}
              </span>
            )}
            <span className="text-[13px] text-[var(--muted)] font-normal">
              Inclusive of all taxes
            </span>
          </div>
          {product.description && (
            <p className="detail-description">{product.description}</p>
          )}

          <div className="detail-color">
            <span>Color</span>
            <button
              type="button"
              aria-pressed={selectedColor === product.color}
              aria-label={`Select color ${product.color}`}
              onClick={() => setSelectedColor(product.color)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] font-medium cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)] ${
                selectedColor === product.color
                  ? "border-[var(--blue)] bg-[var(--surface-2)] text-[var(--text)]"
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
            <span>Select size</span>
            <button
              type="button"
              className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              aria-expanded={showSizeGuide}
              aria-controls="size-guide"
              onClick={() => setShowSizeGuide((v) => !v)}
            >
              Size guide <ArrowRight size={14} aria-hidden="true" />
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

          <div ref={actionsRef} className="detail-actions">
            {isUnavailable ? (
              <button
                type="button"
                className="button-primary add-button"
                disabled
                aria-disabled="true"
                aria-describedby="product-action-reason"
              >
                {isAllSoldOut ? "Sold out" : "Currently unavailable"}
              </button>
            ) : (
              <>
                <div className="quantity-control" role="group" aria-label="Quantity">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= MIN_BAG_QUANTITY}
                    onClick={() => setQuantity((v) => Math.max(MIN_BAG_QUANTITY, v - 1))}
                    className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    <Minus size={14} aria-hidden="true" />
                  </button>
                  <span aria-live="polite">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= MAX_BAG_QUANTITY}
                    onClick={() => setQuantity((v) => Math.min(MAX_BAG_QUANTITY, v + 1))}
                    className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  className="button-primary add-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  aria-label="Add to bag"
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
                  whileTap={{ scale: 0.98 }}
                  className="buy-now detail-buy-now focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  aria-label={`Buy ${product.name} now`}
                  onClick={onBuyNow}
                >
                  Buy now
                </motion.button>
              </>
            )}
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

          {/* Context-aware WhatsApp inquiry & Pincode Delivery Estimator */}
          <div className="mt-5 space-y-3">
            <a
              href={`https://wa.me/919597659446?text=${encodeURIComponent(
                `Hi Main Character Studio, I have a question about "${product.name}" (${formatPrice(
                  priceRupees
                )}${size ? `, Size ${formatSizeLabel(size)}` : ""}).${
                  typeof window !== "undefined" ? ` ${window.location.href}` : ""
                }`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 min-h-[40px] rounded-lg border border-[#25D366]/45 bg-[#25D366]/8 hover:bg-[#25D366]/14 !text-[#071430] dark:!text-white font-display text-[13px] font-medium transition-colors"
            >
              <MessageCircle size={15} className="text-[#1ebe5d]" aria-hidden="true" />
              <span>Ask about this piece on WhatsApp</span>
            </a>

            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/60 p-3.5 space-y-2">
              <form
                onSubmit={(e: FormEvent) => {
                  e.preventDefault();
                  const cleanPin = pincodeInput.trim();
                  if (!/^\d{6}$/.test(cleanPin)) {
                    setPincodeError("Enter a valid 6-digit Indian pincode");
                    return;
                  }
                  setPincodeError("");
                  setCheckedPincode(cleanPin);
                }}
                className="flex items-center gap-2"
              >
                <MapPin size={15} className="text-[var(--blue)] shrink-0" aria-hidden="true" />
                <label htmlFor="pdp-pincode" className="sr-only">
                  Delivery pincode
                </label>
                <input
                  id="pdp-pincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => {
                    setPincodeInput(e.target.value.replace(/\D/g, "").slice(0, 6));
                    if (pincodeError) setPincodeError("");
                  }}
                  placeholder="Enter 6-digit pincode for delivery"
                  className="field-input !h-9 !min-h-[36px] text-xs flex-1"
                />
                <button
                  type="submit"
                  className="px-3.5 h-9 rounded-lg border border-[#0057ff]/35 text-[var(--blue)] hover:bg-[#0057ff]/8 font-display text-xs font-medium shrink-0 transition-colors cursor-pointer"
                >
                  Check
                </button>
              </form>

              {pincodeError && (
                <p className="text-xs text-red-500 m-0">{pincodeError}</p>
              )}

              {!pincodeError && checkedPincode && pincodeQuery.isFetching && (
                <p className="text-xs text-[var(--muted)] m-0">
                  Checking delivery timeline for {checkedPincode}...
                </p>
              )}

              {!pincodeError && pincodeQuery.isError && (
                <p className="text-xs text-[var(--muted)] m-0">
                  {pincodeQuery.error?.message || "Could not verify pincode right now."}
                </p>
              )}

              {!pincodeError && pincodeQuery.data && (
                <p className="text-xs text-[var(--text)] m-0">
                  Delivery to{" "}
                  <strong>
                    {pincodeQuery.data.city}, {pincodeQuery.data.state}
                  </strong>
                  :{" "}
                  {pincodeQuery.data.state.trim().toLowerCase() === "karnataka"
                    ? "1–2 business days · Studio express."
                    : "3–5 business days across India."}{" "}
                  {priceRupees >= 5000
                    ? "Complimentary shipping."
                    : "Free shipping on orders ₹5,000+."}
                </p>
              )}
            </div>
          </div>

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
            <RotateCcw size={16} aria-hidden="true" />
            <span>Easy returns within 14 days</span>
          </div>
          <div className="detail-promise">
            <Truck size={16} aria-hidden="true" />
            <span>Complimentary shipping above ₹5,000</span>
          </div>
          <div className="detail-promise">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Quality checked and dispatched from our studio</span>
          </div>
        </motion.div>
      </div>

      {relatedProducts.length > 0 && (
        <div className="you-may-like">
          <ScrollReveal>
            <div className="section-heading">
              <h2>You may also like</h2>
              <Link href="/collections" className="text-link">
                Shop all <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </ScrollReveal>
          <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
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

      {/* Sticky Mobile Action Bar when scrolled past primary actions */}
      {!isUnavailable && showStickyBar && (
        <div className="fixed inset-x-0 bottom-0 z-30 md:hidden bg-white/95 dark:bg-[#07090f]/95 backdrop-blur-md border-t border-[var(--line)] px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pr-20 flex items-center justify-between gap-3 shadow-[0_-8px_24px_rgba(7,20,48,0.08)]">
          <div className="min-w-0">
            <p className="font-display text-xs font-semibold text-[var(--text)] truncate m-0">
              {product.name}
            </p>
            <p className="text-xs text-[var(--muted)] m-0">
              {formatPrice(priceRupees)}
              {size ? ` · Size ${formatSizeLabel(size)}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onAdd}
            className="button-primary !min-h-[40px] !px-4 text-xs shrink-0"
          >
            {added ? "Added" : size ? "Add to bag" : "Select size"}
          </button>
        </div>
      )}

      {/* Full-Screen Zoom Lightbox */}
      {lightboxOpen && primaryImageUrl && (
        <div
          className="fixed inset-0 z-[70] bg-black/92 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} zoom view`}
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close zoom view"
            className="fixed top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 !text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            <X size={20} aria-hidden="true" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(
                    (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                  );
                }}
                className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 !text-white flex items-center justify-center transition-colors"
              >
                <ChevronLeft size={22} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex((prev) => (prev + 1) % galleryImages.length);
                }}
                className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 !text-white flex items-center justify-center transition-colors"
              >
                <ChevronRight size={22} aria-hidden="true" />
              </button>
            </>
          )}

          <div
            className="max-w-4xl max-h-[86vh] w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={primaryImageUrl}
              alt={primaryImageAlt}
              className="max-h-[80vh] w-auto max-w-full object-contain rounded-lg select-none"
            />
            {galleryImages.length > 1 && (
              <span className="text-xs font-display tracking-wider uppercase text-white/75">
                {safeImageIndex + 1} / {galleryImages.length}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

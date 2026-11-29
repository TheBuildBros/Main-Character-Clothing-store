import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Heart, Minus, Plus } from "lucide-react";
import { Link, useLocation, useRoute, useSearch } from "wouter";
import { motion } from "framer-motion";
import {
  formatPrice,
  MAX_BAG_QUANTITY,
  MIN_BAG_QUANTITY,
  ProductCard,
  products,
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
  const product = products.find((item) => item.id === params?.id);
  const {
    bag,
    addToBag,
    favorites,
    toggleFavorite,
    toast,
    selectedSizes,
    setSelectedSize,
  } = useStore();
  const [size, setSize] = useState(() => {
    if (!product) return "";
    const saved = selectedSizes[product.id];
    if (saved && product.sizes.includes(saved)) return saved;
    return product.sizes.length === 1 ? product.sizes[0] : "";
  });
  const [selectedColor, setSelectedColor] = useState(() => product?.color ?? "");
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(MIN_BAG_QUANTITY);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [sizeFocusRequested, setSizeFocusRequested] = useState(false);
  const [buyNowNotice, setBuyNowNotice] = useState("");
  const addedTimerRef = useRef<number | null>(null);
  const sizeGroupRef = useRef<HTMLDivElement | null>(null);
  const firstSizeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Reset product selection state cleanly when navigating to a different product
  useEffect(() => {
    const saved = product ? selectedSizes[product.id] : undefined;
    const nextSize =
      saved && product?.sizes.includes(saved)
        ? saved
        : product?.sizes.length === 1
        ? product.sizes[0]
        : "";
    setSize(nextSize);
    setSelectedColor(product?.color ?? "");
    setAdded(false);
    setQuantity(MIN_BAG_QUANTITY);
    setShowSizeGuide(false);
    setSizeFocusRequested(false);
    setBuyNowNotice("");
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
      addedTimerRef.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params?.id, product?.color, product?.sizes]);

  useEffect(() => {
    if (!product) return;
    const query = new URLSearchParams(search);
    if (query.get("focus") !== "size") {
      setSizeFocusRequested(false);
      return;
    }
    setSizeFocusRequested(true);
    const timer = window.setTimeout(() => {
      const target = firstSizeButtonRef.current ?? sizeGroupRef.current;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus();
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [search, params?.id, product]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  if (!product) {
    return (
      <div className="product-detail-page max-w-4xl mx-auto">
        <div className="empty-results product-missing">
          <h1>This piece is out of frame.</h1>
          <p>It may have moved on. There are more things to find.</p>
          <Link className="button-primary" href="/collections">
            Back to the collection
          </Link>
        </div>
      </div>
    );
  }

  const isSaved = favorites.includes(product.id);
  const missingSize = !size;
  const missingColor = !selectedColor;
  const isAddDisabled = missingSize || missingColor;

  const disabledReason =
    missingSize && missingColor
      ? "Select a size and color to add this piece to your bag."
      : missingSize
      ? "Select a size above to add this piece to your bag."
      : missingColor
      ? "Select a color above to add this piece to your bag."
      : "";

  const matchingBagLine = size
    ? bag.find(
        (line) =>
          line.productId === product.id &&
          line.size === size &&
          line.color === selectedColor
      )
    : undefined;

  const totalProductInBag = bag
    .filter((line) => line.productId === product.id)
    .reduce((sum, line) => sum + line.quantity, 0);

  const onAdd = () => {
    if (isAddDisabled) return;
    setBuyNowNotice("");
    addToBag(product.id, size, quantity, selectedColor);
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
    if (product.sizes.length > 0 && !size) {
      setBuyNowNotice("Please select a size first");
      setSizeFocusRequested(true);
      const target = sizeGroupRef.current ?? firstSizeButtonRef.current;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.focus();
      }
      return;
    }
    if (missingColor) {
      setBuyNowNotice("Please select a color first");
      return;
    }
    setBuyNowNotice("");
    addToBag(product.id, size || "One size", quantity, selectedColor);
    navigate("/address");
  };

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
        <span>/</span> {product.category.toUpperCase()}
      </div>

      <div className="product-detail">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="detail-image"
        >
          <img
            src={product.image}
            alt={product.name}
            style={{ backgroundColor: product.tone }}
          />
          <span className="detail-image-caption">
            MC / OBJECT STUDY {product.id.slice(0, 2).toUpperCase()}
          </span>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="detail-copy"
        >
          <span className="eyebrow">{product.tag || "主人公 オリジナル"}</span>
          <h1>
            {product.name}
            <span className="blue-period">.</span>
          </h1>
          <div className="detail-price flex items-baseline gap-2.5">
            <span>{formatPrice(product.price)}</span>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <span className="line-through text-[var(--muted)] text-xs font-medium">
                {formatPrice(product.compareAtPrice)}
              </span>
            )}
            <span className="text-[10px] tracking-[0.12em] text-[var(--muted)] font-semibold">
              INCL. TAX
            </span>
          </div>
          <p className="detail-description">{product.description}</p>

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
              <i style={{ background: product.colorHex }} aria-hidden="true" />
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
            {product.sizes.map((item, index) => (
              <motion.button
                key={item}
                ref={index === 0 ? firstSizeButtonRef : undefined}
                type="button"
                whileTap={{ scale: 0.94 }}
                aria-pressed={size === item}
                aria-label={`Size ${item}`}
                className={`${size === item ? "selected" : ""} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]`}
                onClick={() => {
                  setSize(item);
                  setSelectedSize(product.id, item);
                  setSizeFocusRequested(false);
                  setBuyNowNotice("");
                }}
              >
                {item}
              </motion.button>
            ))}
          </div>

          <div id="size-guide" className={`size-guide ${showSizeGuide ? "visible" : ""}`}>
            Designed for a relaxed fit. Between sizes? Choose your usual size for ease,
            or size down for a closer fit.
          </div>

          {(buyNowNotice || isAddDisabled) && (
            <p
              id="add-to-bag-reason"
              role="status"
              aria-live="polite"
              className="select-size-note !text-[var(--blue)] font-medium"
            >
              {buyNowNotice || disabledReason}
            </p>
          )}

          <div className="detail-actions">
            <div className="quantity-control" role="group" aria-label="Quantity">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= MIN_BAG_QUANTITY}
                onClick={() => setQuantity((v) => Math.max(MIN_BAG_QUANTITY, v - 1))}
                className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <Minus size={13} aria-hidden="true" />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= MAX_BAG_QUANTITY}
                onClick={() => setQuantity((v) => Math.min(MAX_BAG_QUANTITY, v + 1))}
                className="disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <Plus size={13} aria-hidden="true" />
              </button>
            </div>
            <motion.button
              type="button"
              whileTap={isAddDisabled ? undefined : { scale: 0.98 }}
              className="button-primary add-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              disabled={isAddDisabled}
              aria-describedby={isAddDisabled ? "add-to-bag-reason" : undefined}
              aria-label={isAddDisabled ? `Add to bag — ${disabledReason}` : "Add to bag"}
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
            <motion.button
              type="button"
              whileTap={{ scale: 0.86 }}
              className={`detail-favorite ${isSaved ? "is-favorite" : ""} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]`}
              aria-pressed={isSaved}
              aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
              onClick={() => {
                toggleFavorite(product.id);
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
                  ? `${matchingBagLine.quantity} in your bag (Size ${matchingBagLine.size})`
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
                  <p className="m-0 break-words">{product.description}</p>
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
          {products
            .filter((item) => item.id !== product.id)
            .slice(0, 3)
            .map((item) => (
              <StaggerItem key={item.id}>
                <ProductCard product={item} />
              </StaggerItem>
            ))}
        </StaggerGrid>
      </div>

      <Link href="/collections" className="back-to-shop">
        <ArrowLeft size={15} aria-hidden="true" /> Back to the collection
      </Link>
    </div>
  );
}

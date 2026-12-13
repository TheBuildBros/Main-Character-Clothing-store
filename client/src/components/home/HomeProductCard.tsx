import { useEffect, useMemo, useRef, useState } from "react";
import { Bookmark, Check, Plus, X } from "lucide-react";
import { Link } from "wouter";
import {
  formatSizeLabel,
  useStore,
  type Product,
  type ProductSizeStock,
  type ProductVariantDisplay,
} from "@/store/Storefront";

export function formatReferencePrice(priceRupees: number): string {
  const formatted = priceRupees.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `RS. ${formatted}`;
}

interface HomeProductCardProps {
  product: Product;
  mode?: "compact" | "quick-add";
}

export function HomeProductCard({
  product,
  mode = "compact",
}: HomeProductCardProps) {
  const { addToBag, favorites, toggleFavorite, toast } = useStore();
  const isSaved = favorites.includes(product.id);

  const variants = useMemo<ProductVariantDisplay[]>(() => {
    if (product.variants && product.variants.length > 0) {
      return product.variants;
    }
    const fallbackSizes: ProductSizeStock[] =
      product.sizeStocks ??
      product.sizes.map((size) => ({
        size,
        stock: 1,
        status: "in_stock" as const,
      }));
    return [
      {
        id: 0,
        color: product.color,
        colorHex: product.colorHex ?? null,
        sizes: fallbackSizes,
        anyInStock: fallbackSizes.some((row) => row.status !== "sold_out"),
      },
    ];
  }, [product]);

  const firstInStockVariant =
    variants.find((v) => v.anyInStock) ?? variants[0] ?? null;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    () => firstInStockVariant?.id ?? null
  );
  const [justAdded, setJustAdded] = useState(false);
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedVariantId((prev) => {
      if (prev !== null && variants.some((v) => v.id === prev)) {
        return prev;
      }
      return (variants.find((v) => v.anyInStock) ?? variants[0])?.id ?? null;
    });
  }, [variants]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) ?? firstInStockVariant;
  const activeSizes = activeVariant?.sizes ?? [];
  const inStockSizes = activeSizes.filter((row) => row.status !== "sold_out");
  const isSoldOut =
    variants.length === 0 || variants.every((v) => !v.anyInStock);

  const hasDiscount = Boolean(
    product.compareAtPrice && product.compareAtPrice > product.price
  );
  const secondaryImage =
    product.images && product.images.length > 1 ? product.images[1] : undefined;
  const dotCount = Math.min(product.images?.length ?? 0, 5);

  const triggerAddedFeedback = () => {
    setJustAdded(true);
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = window.setTimeout(() => {
      setJustAdded(false);
      addedTimerRef.current = null;
    }, 1200);
  };

  const handleQuickAddTrigger = () => {
    if (isSoldOut || !activeVariant) return;

    const multipleVariants = variants.filter((v) => v.anyInStock).length > 1;
    if (!multipleVariants && inStockSizes.length === 1) {
      addToBag(product.id, inStockSizes[0].size, 1, activeVariant.color, {
        openDrawer: true,
      });
      triggerAddedFeedback();
      return;
    }

    setPickerOpen((open) => !open);
  };

  const handlePickSize = (sizeCode: string) => {
    if (!activeVariant) return;
    addToBag(product.id, sizeCode, 1, activeVariant.color, {
      openDrawer: true,
    });
    setPickerOpen(false);
    triggerAddedFeedback();
  };

  return (
    <article className="home-card group">
      <div className="home-card__media">
        <Link
          href={`/product/${product.id}`}
          className="block w-full h-full relative focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--blue)]"
          aria-label={`View ${product.name}`}
        >
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className={`w-full h-full object-cover object-center transition-all duration-300 group-hover:scale-[1.03] ${
                secondaryImage ? "group-hover:opacity-0" : ""
              }`}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[var(--muted)]">
              No photo
            </div>
          )}
          {secondaryImage && (
            <img
              src={secondaryImage.url}
              alt={secondaryImage.alt || product.name}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
          )}
        </Link>

        {/* Bookmark Wishlist Button */}
        <button
          type="button"
          className={`home-card__bookmark${isSaved ? " is-saved" : ""} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]`}
          aria-pressed={isSaved}
          aria-label={
            isSaved
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(product.id);
            toast(
              isSaved ? "Removed from wishlist" : "Saved to wishlist",
              "info"
            );
          }}
        >
          <Bookmark
            size={15}
            strokeWidth={1.9}
            fill={isSaved ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>

        {/* Multi-image dots (matching reference card indicator) */}
        {dotCount > 1 && !pickerOpen && (
          <div className="home-card__dots" aria-hidden="true">
            {Array.from({ length: dotCount }).map((_, idx) => (
              <span key={idx} />
            ))}
          </div>
        )}

        {/* Inline Quick-Size & Colour Selector Overlay */}
        {pickerOpen && !isSoldOut && (
          <div
            className="home-card__picker"
            role="dialog"
            aria-label={`Select size for ${product.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-semibold text-[var(--text)]">
                Select size
              </span>
              <button
                type="button"
                aria-label="Close size picker"
                onClick={() => setPickerOpen(false)}
                className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[var(--muted)] hover:text-[var(--text)] cursor-pointer bg-transparent border-0"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>

            {variants.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-1 mb-2"
                role="group"
                aria-label="Choose colour"
              >
                {variants.map((variant) => {
                  const isSelected = activeVariant?.id === variant.id;
                  const disabled = !variant.anyInStock;
                  return (
                    <button
                      key={variant.id || variant.color}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                        disabled
                          ? "opacity-40 line-through border-[var(--line)] cursor-not-allowed"
                          : isSelected
                            ? "border-[var(--blue)] bg-[#0057ff]/10 text-[var(--text)] cursor-pointer"
                            : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--blue)] cursor-pointer"
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                        style={{
                          backgroundColor: variant.colorHex || "#0057ff",
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate max-w-[70px]">
                        {variant.color}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              {activeSizes.map((row) => {
                const disabled = row.status === "sold_out";
                return (
                  <button
                    key={row.size}
                    type="button"
                    disabled={disabled}
                    onClick={() => handlePickSize(row.size)}
                    className={`min-w-[32px] h-7 px-2 rounded-md border text-[11px] font-semibold transition-colors ${
                      disabled
                        ? "border-[var(--line)] text-[var(--muted)] opacity-40 line-through cursor-not-allowed"
                        : "border-[var(--line)] bg-[var(--page)] text-[var(--text)] hover:border-[var(--blue)] hover:bg-[var(--blue)] hover:text-white cursor-pointer"
                    }`}
                  >
                    {formatSizeLabel(row.size)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Title & Price Metadata */}
      <div className="home-card__meta">
        <div className="min-w-0 flex-1">
          <Link href={`/product/${product.id}`} className="home-card__title">
            {product.name}
          </Link>
          <div className="home-card__price-row">
            <span className="home-card__price">
              {formatReferencePrice(product.price)}
            </span>
            {hasDiscount && (
              <span className="home-card__compare">
                {formatReferencePrice(product.compareAtPrice!)}
              </span>
            )}
          </div>
        </div>

        {mode === "compact" && (
          <button
            type="button"
            disabled={isSoldOut}
            onClick={handleQuickAddTrigger}
            aria-label={
              isSoldOut
                ? `${product.name} is sold out`
                : `Quick add ${product.name}`
            }
            aria-expanded={pickerOpen}
            className="home-card__plus-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            {justAdded ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Plus size={15} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {mode === "quick-add" && (
        <button
          type="button"
          disabled={isSoldOut}
          onClick={handleQuickAddTrigger}
          aria-expanded={pickerOpen}
          className="home-card__quick-add focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
        >
          {isSoldOut ? (
            <span>SOLD OUT</span>
          ) : justAdded ? (
            <>
              <Check size={14} aria-hidden="true" />
              <span>ADDED</span>
            </>
          ) : (
            <>
              <Plus size={14} strokeWidth={2.4} aria-hidden="true" />
              <span>QUICK ADD</span>
            </>
          )}
        </button>
      )}
    </article>
  );
}

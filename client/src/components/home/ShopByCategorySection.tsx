import { useMemo, useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import {
  CATEGORY_LABELS,
  ORDERED_ACTIVE_CATEGORIES,
  type ActiveCategoryKey,
} from "@shared/product-config";
import type { Product } from "@/store/Storefront";

interface ShopByCategorySectionProps {
  products: Product[];
  isLoading: boolean;
}

interface CategorySlideItem {
  key: string;
  label: string;
  count: number;
  image: string;
  imageAlt: string;
  href: string;
}

/**
 * Fallback cover images from the project's existing public/images assets used ONLY
 * when a database category currently has 0 published products with uploaded images.
 * As soon as a product is published in that category via admin, its live DB image takes over.
 */
const CATEGORY_FALLBACK_IMAGES: Record<ActiveCategoryKey, string> = {
  jeans: "/images/denim.jpg",
  "other-bottoms": "/images/denim.jpg",
  shirt: "/images/main-character-2.webp",
  "t-shirt": "/images/main-character-3.webp",
  jacket: "/images/main-character-4.webp",
  shacket: "/images/jacket.jpg",
  knitwear: "/images/knit.jpg",
  accessories: "/images/cap.jpg",
};

function formatItemCount(count: number): string {
  return count === 1 ? "1 item" : `${count} items`;
}

export function ShopByCategorySection({
  products,
  isLoading,
}: ShopByCategorySectionProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const categoryCards = useMemo<CategorySlideItem[]>(() => {
    const cards: CategorySlideItem[] = [];
    const firstWithImage = products.find((p) => Boolean(p.image)) ?? products[0];

    cards.push({
      key: "all",
      label: "All Products",
      count: products.length,
      image: firstWithImage?.image || "/images/main-character-2.webp",
      imageAlt: firstWithImage?.name || "All Main Character Cultr products",
      href: "/collections",
    });

    const grouped = new Map<ActiveCategoryKey, Product[]>();
    for (const product of products) {
      const slug = product.categorySlug;
      if (!slug) continue;
      const list = grouped.get(slug) ?? [];
      list.push(product);
      grouped.set(slug, list);
    }

    for (const categoryKey of ORDERED_ACTIVE_CATEGORIES) {
      const matches = grouped.get(categoryKey) ?? [];
      const cover = matches.find((p) => Boolean(p.image)) ?? matches[0];
      const label = CATEGORY_LABELS[categoryKey];
      cards.push({
        key: categoryKey,
        label,
        count: matches.length,
        image: cover?.image || CATEGORY_FALLBACK_IMAGES[categoryKey],
        imageAlt: cover?.name ? `${label} — ${cover.name}` : label,
        href: `/shop/${categoryKey}`,
      });
    }

    return cards;
  }, [products]);

  const scrollTrack = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const firstCard = track.querySelector<HTMLElement>(".category-slide-card");
    const step = firstCard ? firstCard.offsetWidth + 12 : 180;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  return (
    <section
      id="shop-by-category"
      aria-labelledby="shop-by-category-heading"
      className="home-section"
    >
      <div className="home-section-head">
        <div className="min-w-0">
          <h2 id="shop-by-category-heading" className="home-section-title">
            Shop by Category
          </h2>
          <p className="home-section-subtitle">
            Browse our curated collections.
          </p>
        </div>
        <Link href="/collections" className="home-discover-link">
          Discover More
        </Link>
      </div>

      <div className="category-slider-wrap">
        {categoryCards.length > 3 && (
          <>
            <button
              type="button"
              onClick={() => scrollTrack(-1)}
              aria-label="Scroll categories left"
              className="category-nav-arrow category-nav-arrow--prev hidden md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack(1)}
              aria-label="Scroll categories right"
              className="category-nav-arrow category-nav-arrow--next hidden md:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </>
        )}

        <div
          ref={trackRef}
          className="category-slider-track"
          role="list"
          aria-label="Product categories"
        >
          {isLoading
            ? Array.from({ length: 5 }).map((_, idx) => (
                <div
                  key={idx}
                  role="listitem"
                  className="category-slide-card animate-pulse"
                >
                  <div className="w-full h-full bg-[var(--surface-2)]" />
                </div>
              ))
            : categoryCards.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  role="listitem"
                  aria-label={`${item.label}, ${formatItemCount(item.count)}`}
                  className="category-slide-card group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.imageAlt}
                      loading="lazy"
                      decoding="async"
                      className="category-slide-card__img"
                    />
                  ) : (
                    <div className="w-full h-full bg-[var(--surface-2)]" />
                  )}

                  <div className="category-slide-card__overlay">
                    <div className="min-w-0">
                      <span className="category-slide-card__title">
                        {item.label}
                      </span>
                      <span className="category-slide-card__count">
                        {formatItemCount(item.count)}
                      </span>
                    </div>
                    <span
                      className="category-slide-card__arrow"
                      aria-hidden="true"
                    >
                      <ArrowUpRight size={13} strokeWidth={2.2} />
                    </span>
                  </div>
                </Link>
              ))}
        </div>
      </div>
    </section>
  );
}

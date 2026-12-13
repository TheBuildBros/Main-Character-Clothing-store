import { Link } from "wouter";
import type { Product } from "@/store/Storefront";
import { HomeProductCard } from "./HomeProductCard";

interface HomeProductSectionProps {
  id: string;
  title: string;
  subtitle: string;
  discoverHref: string;
  items: Product[];
  isLoading: boolean;
  maxItems?: number;
  surface?: "plain" | "tinted";
  cardMode?: "compact" | "quick-add";
}

export function HomeProductSection({
  id,
  title,
  subtitle,
  discoverHref,
  items,
  isLoading,
  maxItems = 12,
  surface = "plain",
  cardMode = "compact",
}: HomeProductSectionProps) {
  const visibleItems = items.slice(0, maxItems);

  if (!isLoading && visibleItems.length === 0) {
    return null;
  }

  const content = (
    <>
      <div className="home-section-head">
        <div className="min-w-0">
          <h2 id={`${id}-heading`} className="home-section-title">
            {title}
          </h2>
          <p className="home-section-subtitle">{subtitle}</p>
        </div>
        <Link href={discoverHref} className="home-discover-link">
          Discover More
        </Link>
      </div>

      {isLoading ? (
        <div className="home-product-grid" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="animate-pulse">
              <div className="aspect-[3/4] rounded-[10px] bg-[var(--surface-2)]" />
              <div className="h-3.5 w-3/4 rounded bg-[var(--surface-2)] mt-2.5" />
              <div className="h-3 w-1/2 rounded bg-[var(--surface-2)] mt-1.5" />
            </div>
          ))}
        </div>
      ) : (
        <div className="home-product-grid">
          {visibleItems.map((product) => (
            <HomeProductCard key={product.id} product={product} mode={cardMode} />
          ))}
        </div>
      )}
    </>
  );

  if (surface === "tinted") {
    return (
      <section
        id={id}
        aria-labelledby={`${id}-heading`}
        className="home-surface-band"
      >
        <div className="home-surface-card">{content}</div>
      </section>
    );
  }

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="home-section"
    >
      {content}
    </section>
  );
}

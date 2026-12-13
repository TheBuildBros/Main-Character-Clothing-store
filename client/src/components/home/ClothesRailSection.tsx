import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import type { Product } from "@/store/Storefront";
import { HomeProductCard } from "./HomeProductCard";

interface ClothesRailSectionProps {
  items: Product[];
  isLoading: boolean;
}

export function ClothesRailSection({
  items,
  isLoading,
}: ClothesRailSectionProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [statusMessage, setStatusMessage] = useState("");

  if (!isLoading && items.length === 0) {
    return null;
  }

  const scrollBySlot = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;
    const firstSlot = track.querySelector<HTMLElement>(".rail-slot");
    const step = firstSlot ? firstSlot.offsetWidth + 20 : 240;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({
      left: direction * step,
      behavior: prefersReduced ? "auto" : "smooth",
    });
    setStatusMessage(
      direction > 0 ? "Scrolled forward on Limited Edition rail" : "Scrolled back on Limited Edition rail"
    );
  };

  return (
    <section
      id="limited-editions"
      aria-roledescription="carousel"
      aria-labelledby="limited-rail-heading"
      className="home-section"
    >
      <div className="home-section-head">
        <div>
          <h2 id="limited-rail-heading" className="home-section-title">
            Limited Edition
          </h2>
          <p className="home-section-subtitle">
            Exclusive small-batch silhouettes on the rail.
          </p>
        </div>
        <Link href="/limited/limited-edition" className="home-discover-link">
          Discover More
        </Link>
      </div>

      <div className="rail-stage">
        {/* Boutique horizontal metal rail & ceiling mounts */}
        <span className="rail-post rail-post--left" aria-hidden="true" />
        <span className="rail-post rail-post--right" aria-hidden="true" />
        <div className="rail-mount-bar" aria-hidden="true" />

        {items.length > 2 && (
          <>
            <button
              type="button"
              onClick={() => scrollBySlot(-1)}
              aria-label="Scroll limited edition rail left"
              className="rail-nav-btn rail-nav-btn--prev focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollBySlot(1)}
              aria-label="Scroll limited edition rail right"
              className="rail-nav-btn rail-nav-btn--next focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </>
        )}

        <div
          ref={trackRef}
          className="rail-track"
          role="group"
          aria-label="Limited edition pieces on the rail"
        >
          {isLoading
            ? Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="rail-slot">
                  <div className="rail-hanger" aria-hidden="true" />
                  <div className="rail-card-shell animate-pulse">
                    <div className="aspect-[3/4] rounded-lg bg-[var(--surface-2)]" />
                    <div className="h-3.5 w-3/4 rounded bg-[var(--surface-2)] mt-3" />
                    <div className="h-3 w-1/2 rounded bg-[var(--surface-2)] mt-2" />
                  </div>
                </div>
              ))
            : items.map((product, index) => (
                <div
                  key={product.id}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${index + 1} of ${items.length}: ${product.name}`}
                  className="rail-slot"
                >
                  {/* Minimalist hanger hook aligned directly onto the horizontal rail */}
                  <div className="rail-hanger" aria-hidden="true">
                    <svg
                      width="112"
                      height="40"
                      viewBox="0 0 112 40"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="text-[#8f96a3] dark:text-[#66738c]"
                    >
                      {/* Hook wrapping cleanly over the horizontal rail bar */}
                      <path
                        d="M51.5 11.5C51.5 6.4 53.6 3 56 3C58.8 3 60.6 5.5 60.6 8.5C60.6 11.8 56 13.4 56 17V19"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      {/* Clean triangular hanger shoulders meeting the top of the card */}
                      <path
                        d="M56 19L10 39H102L56 19Z"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinejoin="round"
                        fill="var(--surface)"
                        fillOpacity="0.45"
                      />
                    </svg>
                  </div>

                  <div className="rail-card-shell">
                    <HomeProductCard product={product} mode="compact" />
                  </div>
                </div>
              ))}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {statusMessage}
        </p>
      </div>
    </section>
  );
}

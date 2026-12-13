import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import { mapCatalogListItemToProduct, useStore } from "@/store/Storefront";
import { FlashHeroCarousel } from "@/components/FlashHeroCarousel";
import { ShopByCategorySection } from "@/components/home/ShopByCategorySection";
import { ClothesRailSection } from "@/components/home/ClothesRailSection";
import { HomeProductSection } from "@/components/home/HomeProductSection";
import { TestimonialsMarquee } from "@/components/home/TestimonialsMarquee";
import { StoreFeaturesStrip } from "@/components/home/StoreFeaturesStrip";

const ModelViewer = "model-viewer" as any;

const EASE_CURVE = [0.22, 1, 0.36, 1] as const;

const DEFAULT_COIN_IMAGE_URL = "/images/main-character-1.webp";
const DEFAULT_COIN_IMAGE_WIDTH = 3840;
const DEFAULT_COIN_IMAGE_HEIGHT = 2160;
const COIN_SLIDE_INTERVAL_MS = 5000;
const HOME_SECTION_LIMIT = 12;

const storeGalleryPhotos = [
  {
    src: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1200&h=900&q=80",
    width: 1200,
    height: 900,
    alt: "Minimalist clothing store interior with hanging apparel racks, shelving, and open floor space",
    caption: "Main studio floor & seasonal racks",
    creditName: "Clark Street Mercantile (Unsplash)",
    creditUrl: "https://unsplash.com/@mercantile",
  },
  {
    src: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1200&h=900&q=80",
    width: 1200,
    height: 900,
    alt: "Neutral tailored garments hanging neatly on a minimalist boutique rack against a bright wall",
    caption: "Curated neutral essentials rail",
    creditName: "Alyssa Strohmann (Unsplash)",
    creditUrl: "https://unsplash.com/s/photos/clothing-rack",
  },
  {
    src: "https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?auto=format&fit=crop&w=1200&h=900&q=80",
    width: 1200,
    height: 900,
    alt: "Bright modern clothing boutique interior with spaced garment racks and clean lighting",
    caption: "Gallery lighting & open browsing",
    creditName: "Unsplash Boutique Collection",
    creditUrl: "https://unsplash.com/s/photos/clothing-store-interior",
  },
  {
    src: "https://images.pexels.com/photos/9558711/pexels-photo-9558711.jpeg?auto=compress&cs=tinysrgb&w=1200&h=900&fit=crop",
    width: 1200,
    height: 900,
    alt: "Minimal white clothing rack displaying pressed garments in a bright studio space",
    caption: "Minimal white studio rail",
    creditName: "MART PRODUCTION (Pexels)",
    creditUrl: "https://www.pexels.com/photo/9558711/",
  },
  {
    src: "https://images.pexels.com/photos/14534753/pexels-photo-14534753.jpeg?auto=compress&cs=tinysrgb&w=1200&h=900&fit=crop",
    width: 1200,
    height: 900,
    alt: "Clothing boutique window and interior display with neatly hung garments on hangers",
    caption: "Window edit & fitting lounge",
    creditName: "Noora (Pexels)",
    creditUrl: "https://www.pexels.com/photo/14534753/",
  },
  {
    src: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&h=900&q=80",
    width: 1200,
    height: 900,
    alt: "Row of outerwear and structured pieces hanging along a retail garment rack",
    caption: "Outerwear & heavy rotation rail",
    creditName: "freestocks (Unsplash)",
    creditUrl: "https://unsplash.com/@freestocks",
  },
] as const;

const CATALOG_QUERY_OPTIONS = {
  retry: false,
  refetchOnWindowFocus: false,
} as const;

export default function Home() {
  useMeta({
    title: "main character cultr | Clothing store in Coimbatore",
    description:
      "Denim, trousers, shirts, drop shoulders, jackets, shackets, hoodies and accessories, made for the way you show up. Shop online or visit us in Saravanampatti, Coimbatore.",
  });

  const heroRef = useRef<HTMLElement>(null);
  const shouldReduceMotion = useReducedMotion();

  // Admin-managed Coin Carousel (auto-sliding backdrop behind the 3D coin)
  const coinSlidesQuery = trpc.adminCoinCarousel.getActive.useQuery(
    undefined,
    CATALOG_QUERY_OPTIONS
  );
  const [failedCoinSlideIds, setFailedCoinSlideIds] = useState<Set<number>>(
    () => new Set()
  );
  const [coinSlideIndex, setCoinSlideIndex] = useState(0);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false
  );

  const { catalogProducts, catalogLoading, catalogError, refetchCatalog } = useStore();
  // StoreProvider already fetches up to 100 published products from Supabase (`catalog.listProducts({ limit: 100 })`).
  // Reuse that live database list directly when it holds the full catalog, and only run per-section overflow queries
  // if the catalog grows to 100+ published items so homepage loads never stampede the DB pool.
  const needsOverflowQueries = !catalogLoading && catalogProducts.length >= 100;

  const limitedEditionQuery = trpc.catalog.listProducts.useQuery(
    { tag: "limited-edition", limit: HOME_SECTION_LIMIT },
    { ...CATALOG_QUERY_OPTIONS, enabled: needsOverflowQueries }
  );
  const newArrivalsQuery = trpc.catalog.listProducts.useQuery(
    { tag: "new-drop", limit: HOME_SECTION_LIMIT },
    { ...CATALOG_QUERY_OPTIONS, enabled: needsOverflowQueries }
  );
  const flashSaleQuery = trpc.catalog.listProducts.useQuery(
    { tag: "flash-sale", limit: HOME_SECTION_LIMIT },
    { ...CATALOG_QUERY_OPTIONS, enabled: needsOverflowQueries }
  );
  const denimQuery = trpc.catalog.listProducts.useQuery(
    { category: "jeans", limit: HOME_SECTION_LIMIT },
    { ...CATALOG_QUERY_OPTIONS, enabled: needsOverflowQueries }
  );
  const shirtsQuery = trpc.catalog.listProducts.useQuery(
    { category: "shirt", limit: HOME_SECTION_LIMIT },
    { ...CATALOG_QUERY_OPTIONS, enabled: needsOverflowQueries }
  );
  const trousersQuery = trpc.catalog.listProducts.useQuery(
    { category: "other-bottoms", limit: HOME_SECTION_LIMIT },
    { ...CATALOG_QUERY_OPTIONS, enabled: needsOverflowQueries }
  );

  const limitedEditionItems = useMemo(
    () =>
      needsOverflowQueries
        ? (limitedEditionQuery.data ?? []).map(mapCatalogListItemToProduct)
        : catalogProducts
            .filter((p) => p.tags?.includes("limited-edition"))
            .slice(0, HOME_SECTION_LIMIT),
    [catalogProducts, limitedEditionQuery.data, needsOverflowQueries]
  );
  const newArrivalsItems = useMemo(
    () =>
      needsOverflowQueries
        ? (newArrivalsQuery.data ?? []).map(mapCatalogListItemToProduct)
        : catalogProducts
            .filter((p) => p.tags?.includes("new-drop"))
            .slice(0, HOME_SECTION_LIMIT),
    [catalogProducts, needsOverflowQueries, newArrivalsQuery.data]
  );
  const flashSaleItems = useMemo(
    () =>
      needsOverflowQueries
        ? (flashSaleQuery.data ?? []).map(mapCatalogListItemToProduct)
        : catalogProducts
            .filter((p) => p.tags?.includes("flash-sale"))
            .slice(0, HOME_SECTION_LIMIT),
    [catalogProducts, flashSaleQuery.data, needsOverflowQueries]
  );
  const denimItems = useMemo(
    () =>
      needsOverflowQueries
        ? (denimQuery.data ?? []).map(mapCatalogListItemToProduct)
        : catalogProducts
            .filter((p) => p.categorySlug === "jeans")
            .slice(0, HOME_SECTION_LIMIT),
    [catalogProducts, denimQuery.data, needsOverflowQueries]
  );
  const shirtsItems = useMemo(
    () =>
      needsOverflowQueries
        ? (shirtsQuery.data ?? []).map(mapCatalogListItemToProduct)
        : catalogProducts
            .filter((p) => p.categorySlug === "shirt")
            .slice(0, HOME_SECTION_LIMIT),
    [catalogProducts, needsOverflowQueries, shirtsQuery.data]
  );
  const trousersItems = useMemo(
    () =>
      needsOverflowQueries
        ? (trousersQuery.data ?? []).map(mapCatalogListItemToProduct)
        : catalogProducts
            .filter((p) => p.categorySlug === "other-bottoms")
            .slice(0, HOME_SECTION_LIMIT),
    [catalogProducts, needsOverflowQueries, trousersQuery.data]
  );

  const limitedEditionLoading = needsOverflowQueries
    ? limitedEditionQuery.isPending
    : catalogLoading;
  const newArrivalsLoading = needsOverflowQueries
    ? newArrivalsQuery.isPending
    : catalogLoading;
  const flashSaleLoading = needsOverflowQueries
    ? flashSaleQuery.isPending
    : catalogLoading;
  const denimLoading = needsOverflowQueries
    ? denimQuery.isPending
    : catalogLoading;
  const shirtsLoading = needsOverflowQueries
    ? shirtsQuery.isPending
    : catalogLoading;
  const trousersLoading = needsOverflowQueries
    ? trousersQuery.isPending
    : catalogLoading;

  const activeCoinSlides = useMemo(() => {
    const rows = coinSlidesQuery.data ?? [];
    return rows.filter(
      (slide) =>
        typeof slide.url === "string" &&
        slide.url.trim().length > 0 &&
        !failedCoinSlideIds.has(slide.id)
    );
  }, [coinSlidesQuery.data, failedCoinSlideIds]);

  const currentCoinSlideIndex =
    shouldReduceMotion || activeCoinSlides.length <= 1
      ? 0
      : coinSlideIndex % activeCoinSlides.length;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (activeCoinSlides.length <= 1) {
      setCoinSlideIndex(0);
      return;
    }
    setCoinSlideIndex((prev) => prev % activeCoinSlides.length);
  }, [activeCoinSlides.length]);

  useEffect(() => {
    if (shouldReduceMotion || isTabHidden || activeCoinSlides.length <= 1) {
      return;
    }
    const timer = window.setInterval(() => {
      setCoinSlideIndex((prev) => (prev + 1) % activeCoinSlides.length);
    }, COIN_SLIDE_INTERVAL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [activeCoinSlides.length, isTabHidden, shouldReduceMotion]);

  useEffect(() => {
    if (shouldReduceMotion || activeCoinSlides.length <= 1) return;
    const nextIndex = (currentCoinSlideIndex + 1) % activeCoinSlides.length;
    const nextUrl = activeCoinSlides[nextIndex]?.url;
    if (!nextUrl || typeof window === "undefined") return;
    const preloader = new Image();
    preloader.decoding = "async";
    preloader.src = nextUrl;
  }, [activeCoinSlides, currentCoinSlideIndex, shouldReduceMotion]);

  const handleCoinSlideError = (slideId: number) => {
    setFailedCoinSlideIds((prev) => {
      if (prev.has(slideId)) return prev;
      const next = new Set(prev);
      next.add(slideId);
      return next;
    });
  };

  useEffect(() => {
    void import("@google/model-viewer");
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const imageScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.1]);

  return (
    <div className="home-redesign">
      {/* 2. Coin Section — Preserved 3D Coin + Admin-Managed Auto-Sliding Backdrop */}
      <section
        ref={heroRef}
        className="relative w-full min-h-[calc(100svh-56px)] sm:min-h-[calc(100svh-64px)] overflow-hidden flex items-center justify-center bg-[#00298f] text-white"
        aria-label="主人公 文化"
      >
        <motion.div
          style={shouldReduceMotion ? undefined : { y: imageY, scale: imageScale }}
          className="absolute inset-0 w-full h-full will-change-transform"
        >
          {activeCoinSlides.length === 0 ? (
            <img
              src={DEFAULT_COIN_IMAGE_URL}
              alt="主人公 文化 — Wear the point of view"
              width={DEFAULT_COIN_IMAGE_WIDTH}
              height={DEFAULT_COIN_IMAGE_HEIGHT}
              decoding="async"
              className="w-full h-full object-cover object-[56%_22%] sm:object-[50%_28%]"
            />
          ) : (
            activeCoinSlides.map((slide, idx) => {
              const isActive = idx === currentCoinSlideIndex;
              return (
                <img
                  key={slide.id}
                  src={slide.url}
                  alt={slide.alt.trim() || "主人公 文化 — Wear the point of view"}
                  width={DEFAULT_COIN_IMAGE_WIDTH}
                  height={DEFAULT_COIN_IMAGE_HEIGHT}
                  decoding="async"
                  loading={idx === 0 ? "eager" : "lazy"}
                  aria-hidden={!isActive}
                  onError={() => handleCoinSlideError(slide.id)}
                  className={`coin-carousel-slide object-cover object-[56%_22%] sm:object-[50%_28%]${
                    isActive ? " coin-carousel-slide--active" : ""
                  }`}
                />
              );
            })
          )}
        </motion.div>

        {/* Subtle Electric Blue Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#06183d]/25 via-[#0057ff]/12 to-[#06183d]/45"
        />

        {/* Hero Foreground Content */}
        <div className="relative z-10 w-full px-5 sm:px-8 md:px-10 lg:px-12 py-10 flex items-center justify-center">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE_CURVE }}
            className="flex flex-col items-center justify-center text-center"
          >
            <div className="w-40 h-40 sm:w-48 sm:h-48 md:w-56 md:h-56 lg:w-64 lg:h-64 mb-5 sm:mb-7 md:mb-8 cursor-grab active:cursor-grabbing drop-shadow-[0_20px_36px_rgba(0,40,140,0.45)]">
              <ModelViewer
                className="w-full h-full bg-transparent"
                src="/models/maincharacter_coin_final.glb"
                alt="Interactive 3D 主人公 Coin"
                loading="eager"
                reveal="auto"
                camera-controls
                disable-zoom
                disable-pan
                touch-action="pan-y"
                auto-rotate
                auto-rotate-delay="0"
                rotation-per-second="18deg"
                interpolation-decay="25"
                interaction-prompt="none"
                camera-orbit="0deg 90deg 105%"
                min-camera-orbit="auto 90deg auto"
                max-camera-orbit="auto 90deg auto"
                shadow-intensity="0"
                exposure="1.05"
              >
                <div
                  slot="poster"
                  className="w-full h-full flex items-center justify-center"
                  aria-hidden="true"
                >
                  <div className="w-[74%] h-[74%] rounded-full border border-white/30 bg-gradient-to-br from-white/25 via-white/10 to-white/5 backdrop-blur-sm" />
                </div>
              </ModelViewer>
            </div>

            <div className="flex flex-col items-center gap-2.5 sm:gap-4">
              <h1 lang="ja" className="hero-wordmark brand-ja m-0 leading-[0.92]">
                主人公 文化<span>。</span>
              </h1>
              <p className="hero-subtitle shop-name-en font-semibold leading-[1.5] uppercase text-white/95 drop-shadow-[0_2px_12px_rgba(6,24,61,0.45)]">
                main character cultr
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {catalogError && catalogProducts.length === 0 && (
        <section className="home-section" role="alert">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-2)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-[var(--text)] m-0">
                Could not load products right now
              </p>
              <p className="text-xs text-[var(--muted)] mt-1 mb-0">
                Please check your connection and try reloading the catalog.
              </p>
            </div>
            <button
              type="button"
              onClick={refetchCatalog}
              className="button-primary px-5 min-h-[38px] text-xs shrink-0"
            >
              Retry
            </button>
          </div>
        </section>
      )}

      {/* 2b. Shop by Category — Single-Row Horizontal Sliding Category Cards */}
      <ShopByCategorySection
        products={catalogProducts}
        isLoading={catalogLoading}
      />

      {/* 3. On the Rail → Limited Edition (`limited-edition` tag) */}
      <ClothesRailSection
        items={limitedEditionItems}
        isLoading={limitedEditionLoading}
      />

      {/* 4. New Arrivals (`new-drop` tag, max 12) */}
      <HomeProductSection
        id="new-arrivals"
        title="New Arrivals"
        subtitle="Engineered essentials and new-season cuts."
        discoverHref="/limited/new-drop"
        items={newArrivalsItems}
        isLoading={newArrivalsLoading}
        maxItems={HOME_SECTION_LIMIT}
        surface="plain"
        cardMode="compact"
      />

      {/* 5. Men's Fashion → Flash Sale (`flash-sale` tag, max 12, rounded grey card) */}
      <HomeProductSection
        id="flash-sale"
        title="Flash Sale"
        subtitle="Limited-time drops and seasonal offers."
        discoverHref="/limited/flash-sale"
        items={flashSaleItems}
        isLoading={flashSaleLoading}
        maxItems={HOME_SECTION_LIMIT}
        surface="tinted"
        cardMode="quick-add"
      />

      {/* 6. Find Your Fit → Fully Denim (`jeans` category) */}
      <HomeProductSection
        id="fully-denim"
        title="Fully Denim"
        subtitle="Signature washes and tailored fits, built for everyday wear."
        discoverHref="/shop/jeans"
        items={denimItems}
        isLoading={denimLoading}
        maxItems={HOME_SECTION_LIMIT}
        surface="plain"
        cardMode="compact"
      />

      {/* 7. Main Hero Section — Preserved Admin-Managed Hero Carousel */}
      <FlashHeroCarousel />

      {/* 8. Trending Now → Shirts (`shirt` category, max 12) */}
      <HomeProductSection
        id="shirts-edit"
        title="Shirts"
        subtitle="Crisp silhouettes and relaxed cuts built for daily rotation."
        discoverHref="/shop/shirt"
        items={shirtsItems}
        isLoading={shirtsLoading}
        maxItems={HOME_SECTION_LIMIT}
        surface="plain"
        cardMode="compact"
      />

      {/* 9. Shorts Edit → Trousers (`other-bottoms` category, max 12) */}
      <HomeProductSection
        id="trousers-edit"
        title="Trousers"
        subtitle="Relaxed tailoring and modern cuts for all-day movement."
        discoverHref="/shop/other-bottoms"
        items={trousersItems}
        isLoading={trousersLoading}
        maxItems={HOME_SECTION_LIMIT}
        surface="tinted"
        cardMode="quick-add"
      />

      {/* 10. Beyond Basics — Intentionally removed from landing page */}

      {/* 11. Our Store — Preserved existing layout, photos, and functionality */}
      <section
        id="our-store"
        className="home-section"
        aria-labelledby="visit-our-store-heading"
      >
        <div className="home-section-head">
          <div className="min-w-0">
            <h2 id="visit-our-store-heading" className="home-section-title">
              Visit Our Store
            </h2>
            <p className="home-section-subtitle max-w-xl">
              Step inside our studio to feel the fabric weights, explore the racks, and try silhouettes in person.
            </p>
          </div>
          <Link
            href="/contacts"
            className="home-discover-link inline-flex items-center gap-1"
          >
            <span>Find a Store</span>
            <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="store-gallery">
          {storeGalleryPhotos.map((photo, index) => (
            <figure
              key={photo.src}
              className={`store-gallery-item${
                index === 0 ? " store-gallery-item--featured" : ""
              }`}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                width={photo.width}
                height={photo.height}
                loading="lazy"
                decoding="async"
              />
              <figcaption className="store-gallery-caption">
                {photo.caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 12. Testimonials */}
      <TestimonialsMarquee />

      {/* 13. Four Electric-Blue Policy Icons Below Testimonials */}
      <StoreFeaturesStrip />
    </div>
  );
}

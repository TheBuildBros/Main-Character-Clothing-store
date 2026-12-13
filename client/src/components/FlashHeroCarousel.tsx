import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type TransitionEvent,
} from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link } from "wouter";
import { useReducedMotion } from "framer-motion";
import { trpc } from "@/lib/trpc";

export const HERO_CAROUSEL_CACHE_KEY = "mc-hero-carousel-v1";

type CarouselSlide = {
  id: number | string;
  url: string;
  alt: string;
};

const FALLBACK_SLIDES: CarouselSlide[] = [
  {
    id: "fallback-1",
    url: "/images/main-character-2.webp",
    alt: "Main Character — Blue Hour Shirt lookbook",
  },
  {
    id: "fallback-2",
    url: "/images/main-character-3.webp",
    alt: "Main Character — After Hours Tee lookbook",
  },
  {
    id: "fallback-3",
    url: "/images/main-character-4.webp",
    alt: "Main Character — Still Frame Bomber lookbook",
  },
  {
    id: "fallback-4",
    url: "/images/jacket.jpg",
    alt: "Main Character — City Lights Jacket lookbook",
  },
  {
    id: "fallback-5",
    url: "/images/denim.jpg",
    alt: "Main Character — Off Script Denim lookbook",
  },
];

function readCachedSlides(): CarouselSlide[] | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const raw = localStorage.getItem(HERO_CAROUSEL_CACHE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return undefined;
    const valid = parsed.every(
      (item) =>
        item &&
        (typeof item.id === "number" || typeof item.id === "string") &&
        typeof item.url === "string" &&
        item.url.length > 0 &&
        typeof item.alt === "string"
    );
    return valid ? (parsed as CarouselSlide[]) : undefined;
  } catch {
    return undefined;
  }
}

function writeCachedSlides(slides: CarouselSlide[]): void {
  if (typeof window === "undefined") return;
  try {
    if (slides.length === 0) {
      localStorage.removeItem(HERO_CAROUSEL_CACHE_KEY);
      return;
    }
    const compact = slides.map((s) => ({ id: s.id, url: s.url, alt: s.alt }));
    localStorage.setItem(HERO_CAROUSEL_CACHE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function FlashHeroCarousel() {
  const shouldReduceMotion = useReducedMotion();
  const cachedInitial = useMemo(() => readCachedSlides(), []);

  const slidesQuery = trpc.catalog.listHeroCarousel.useQuery(undefined, {
    initialData: cachedInitial as any,
    initialDataUpdatedAt: cachedInitial ? 0 : undefined,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (!slidesQuery.isFetched || !slidesQuery.data) return;
    writeCachedSlides(slidesQuery.data);
  }, [slidesQuery.isFetched, slidesQuery.data]);

  const isLoadingList = slidesQuery.isPending && !slidesQuery.data;
  const slides: CarouselSlide[] = useMemo(() => {
    if (isLoadingList) return [];
    return slidesQuery.data && slidesQuery.data.length > 0
      ? slidesQuery.data
      : FALLBACK_SLIDES;
  }, [isLoadingList, slidesQuery.data]);

  const hasMultiple = slides.length > 1;
  const firstSlideUrl = slides[0]?.url ?? "";

  const extendedSlides = useMemo(() => {
    if (!hasMultiple) return slides;
    return [slides[slides.length - 1], ...slides, slides[0]];
  }, [hasMultiple, slides]);

  const [trackIndex, setTrackIndex] = useState(hasMultiple ? 1 : 0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [firstSlideLoaded, setFirstSlideLoaded] = useState(false);
  const [preloadedUrls, setPreloadedUrls] = useState<Set<string>>(
    () => new Set()
  );
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false
  );
  const [isPaused, setIsPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstImgRef = useRef<HTMLImageElement | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Sync firstSlideLoaded ONLY when the primary hero URL changes (so background additions never flash Slide 1)
  useEffect(() => {
    setIsTransitioning(false);
    setTrackIndex(hasMultiple ? 1 : 0);
    const img = firstImgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setFirstSlideLoaded(true);
    } else {
      setFirstSlideLoaded(false);
    }
  }, [firstSlideUrl, hasMultiple]);

  // Keep trackIndex in valid bounds if background query updates slide count
  useEffect(() => {
    if (!hasMultiple) {
      setTrackIndex(0);
      return;
    }
    setTrackIndex((prev) => (prev > slides.length + 1 ? 1 : prev));
  }, [hasMultiple, slides.length]);

  // Preload Slide 1 URL at highest fetch priority
  useEffect(() => {
    if (!firstSlideUrl || typeof document === "undefined") return;
    const selector = 'link[data-hero-carousel-preload="true"]';
    const existing = document.head.querySelector<HTMLLinkElement>(selector);
    if (existing) {
      existing.href = firstSlideUrl;
      return () => {
        existing.remove();
      };
    }
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.setAttribute("fetchpriority", "high");
    link.setAttribute("data-hero-carousel-preload", "true");
    link.href = firstSlideUrl;
    document.head.appendChild(link);
    return () => {
      link.remove();
    };
  }, [firstSlideUrl]);

  // Sequentially preload off-screen slides AFTER Slide 1 has painted so large lists never compete for bandwidth
  useEffect(() => {
    if (!firstSlideLoaded || slides.length <= 1) return;

    const orderedUrls: string[] = [];
    if (slides[1]?.url) orderedUrls.push(slides[1].url);
    if (slides.length > 2 && slides[slides.length - 1]?.url) {
      orderedUrls.push(slides[slides.length - 1].url);
    }
    for (let i = 2; i < slides.length - 1; i++) {
      if (slides[i]?.url) orderedUrls.push(slides[i].url);
    }
    const uniqueQueue = Array.from(new Set(orderedUrls));
    if (uniqueQueue.length === 0) return;

    let cancelled = false;
    let queueIndex = 0;

    const preloadNext = () => {
      if (cancelled || queueIndex >= uniqueQueue.length) return;
      const targetUrl = uniqueQueue[queueIndex++];
      const markReady = () => {
        if (cancelled) return;
        setPreloadedUrls((prev) => {
          if (prev.has(targetUrl)) return prev;
          const next = new Set(prev);
          next.add(targetUrl);
          return next;
        });
        preloadNext();
      };
      const loader = new Image();
      loader.decoding = "async";
      loader.onload = markReady;
      loader.onerror = markReady;
      loader.src = targetUrl;
    };

    preloadNext();
    return () => {
      cancelled = true;
    };
  }, [firstSlideLoaded, slides]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibilityChange = () => {
      setIsTabHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const goNext = useCallback(() => {
    if (!hasMultiple) return;
    setTrackIndex((prev) => {
      if (prev <= 0 || prev >= slides.length + 1) return prev;
      setIsTransitioning(true);
      return prev + 1;
    });
  }, [hasMultiple, slides.length]);

  const goPrev = useCallback(() => {
    if (!hasMultiple) return;
    setTrackIndex((prev) => {
      if (prev <= 0 || prev >= slides.length + 1) return prev;
      setIsTransitioning(true);
      return prev - 1;
    });
  }, [hasMultiple, slides.length]);

  const goToSlide = useCallback(
    (slideIdx: number) => {
      if (!hasMultiple) return;
      const clamped = Math.max(0, Math.min(slides.length - 1, slideIdx));
      setIsTransitioning(true);
      setTrackIndex(clamped + 1);
    },
    [hasMultiple, slides.length]
  );

  useEffect(() => {
    if (shouldReduceMotion || !hasMultiple || isTabHidden || isPaused) return;
    const timer = window.setTimeout(() => {
      goNext();
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [shouldReduceMotion, hasMultiple, isTabHidden, isPaused, trackIndex, goNext]);

  useEffect(() => {
    if (!hasMultiple || !shouldReduceMotion) return;
    if (trackIndex === slides.length + 1) {
      setIsTransitioning(false);
      setTrackIndex(1);
    } else if (trackIndex === 0) {
      setIsTransitioning(false);
      setTrackIndex(slides.length);
    }
  }, [shouldReduceMotion, hasMultiple, trackIndex, slides.length]);

  const handleTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.target !== trackRef.current || event.propertyName !== "transform") {
      return;
    }
    if (!hasMultiple) return;
    if (trackIndex === slides.length + 1) {
      setIsTransitioning(false);
      setTrackIndex(1);
    } else if (trackIndex === 0) {
      setIsTransitioning(false);
      setTrackIndex(slides.length);
    }
  };

  if (isLoadingList) {
    return (
      <section aria-label="Featured lookbook" className="home-hero-section">
        <div className="home-hero-frame animate-pulse" />
      </section>
    );
  }

  if (slides.length === 0) return null;

  const firstVisibleIdx = hasMultiple ? 1 : 0;
  const activeLogicalIndex = !hasMultiple
    ? 0
    : trackIndex <= 0
      ? slides.length - 1
      : trackIndex >= slides.length + 1
        ? 0
        : trackIndex - 1;

  const formatSlideNum = (n: number) => String(n + 1).padStart(2, "0");

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured lookbook"
      className="home-hero-section"
      onKeyDown={(e) => {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "A" || tag === "BUTTON" || tag === "INPUT") return;
        if (e.key === "ArrowLeft") goPrev();
        if (e.key === "ArrowRight") goNext();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null || !hasMultiple) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 40) {
          if (delta > 0) goPrev();
          else goNext();
        }
      }}
    >
      <div className="home-hero-frame">
        {!firstSlideLoaded && (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[var(--surface-2)] animate-pulse z-0"
          />
        )}
        <div
          ref={trackRef}
          onTransitionEnd={handleTransitionEnd}
          className="relative z-[1] flex h-full w-full will-change-transform"
          style={{
            transform: `translate3d(-${trackIndex * 100}%, 0, 0)`,
            transition:
              isTransitioning && !shouldReduceMotion
                ? "transform 750ms cubic-bezier(0.22, 1, 0.36, 1)"
                : "none",
          }}
        >
          {extendedSlides.map((slide, idx) => {
            const isInitialSlide = idx === firstVisibleIdx;
            const isImmediateNeighbor = Math.abs(idx - trackIndex) <= 1;
            const shouldLoadSrc =
              isInitialSlide ||
              (firstSlideLoaded &&
                (isImmediateNeighbor || preloadedUrls.has(slide.url)));

            return (
              <div
                key={`${slide.id}-${idx}`}
                role="group"
                aria-roledescription="slide"
                aria-label={
                  hasMultiple
                    ? `${(((idx - 1) % slides.length) + slides.length) % slides.length + 1} of ${slides.length}`
                    : "1 of 1"
                }
                aria-hidden={idx !== trackIndex}
                className="relative h-full w-full shrink-0 grow-0 basis-full"
              >
                {shouldLoadSrc ? (
                  <img
                    ref={isInitialSlide ? firstImgRef : undefined}
                    src={slide.url}
                    alt={slide.alt}
                    loading={
                      isInitialSlide || isImmediateNeighbor ? "eager" : "lazy"
                    }
                    decoding="async"
                    fetchPriority={
                      isInitialSlide
                        ? "high"
                        : isImmediateNeighbor
                          ? "auto"
                          : "low"
                    }
                    draggable={false}
                    onLoad={() => {
                      if (isInitialSlide) setFirstSlideLoaded(true);
                    }}
                    onError={() => {
                      if (isInitialSlide) setFirstSlideLoaded(true);
                    }}
                    className="w-full h-full object-cover object-center select-none"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-full h-full bg-[var(--surface-2)]"
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Scrim & Reference-Style Shop Now CTA */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/55 via-black/20 to-transparent z-[2]"
        />

        <div className="absolute inset-x-0 bottom-4 sm:bottom-6 z-[3] px-4 sm:px-6 flex flex-col items-center gap-3">
          <Link
            href="/collections"
            className="home-hero-cta focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0057ff]"
          >
            SHOP NOW
          </Link>

          {hasMultiple && (
            <div className="w-full max-w-md flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5" role="group" aria-label="Choose slide">
                {slides.map((slide, idx) => {
                  const isActive = idx === activeLogicalIndex;
                  return (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => goToSlide(idx)}
                      aria-label={`Go to slide ${idx + 1} of ${slides.length}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`home-hero-dot${isActive ? " is-active" : ""}`}
                    />
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-white">
                <span className="text-[11px] font-semibold tracking-wider tabular-nums text-white/90">
                  {formatSlideNum(activeLogicalIndex)} — {formatSlideNum(slides.length - 1)}
                </span>
                {!shouldReduceMotion && (
                  <button
                    type="button"
                    onClick={() => setIsPaused((p) => !p)}
                    aria-label={isPaused ? "Play slideshow" : "Pause slideshow"}
                    className="home-hero-ctrl-btn"
                  >
                    {isPaused ? (
                      <Play size={13} aria-hidden="true" />
                    ) : (
                      <Pause size={13} aria-hidden="true" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photograph"
                  className="home-hero-ctrl-btn"
                >
                  <ChevronLeft size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photograph"
                  className="home-hero-ctrl-btn"
                >
                  <ChevronRight size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>

        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photograph"
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-[3] w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#111111] shadow-md items-center justify-center transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <ChevronLeft size={19} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photograph"
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-[3] w-10 h-10 rounded-full bg-white/85 hover:bg-white text-[#111111] shadow-md items-center justify-center transition-transform hover:scale-105 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <ChevronRight size={19} aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}

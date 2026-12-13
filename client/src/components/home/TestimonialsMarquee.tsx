import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react";
import { TESTIMONIALS, type TestimonialItem } from "@/data/testimonials";

const AUTO_SLIDE_INTERVAL_MS = 3500;
const TOUCH_RESUME_DELAY_MS = 1800;
const CARD_GAP_PX = 14;

function TestimonialCard({
  item,
  isClone = false,
}: {
  item: TestimonialItem;
  isClone?: boolean;
}) {
  const starCount = Math.max(1, Math.min(5, Math.round(item.rating)));

  return (
    <article
      className="testimonial-slide-card"
      role={isClone ? undefined : "group"}
      aria-roledescription={isClone ? undefined : "slide"}
      aria-label={
        isClone ? undefined : `Review by ${item.author}, ${starCount} out of 5 stars`
      }
      aria-hidden={isClone || undefined}
    >
      <div>
        <div
          className="flex items-center gap-0.5 text-[#0057ff] dark:text-[#6cb8ff] mb-3.5"
          aria-label={isClone ? undefined : `${starCount} out of 5 stars`}
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <Star
              key={idx}
              size={14}
              fill={idx < starCount ? "currentColor" : "none"}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          ))}
        </div>
        <p className="text-[13.5px] sm:text-sm leading-relaxed text-[var(--text)] m-0 font-normal">
          “{item.quote}”
        </p>
      </div>

      <div className="flex items-center gap-2.5 pt-3.5 border-t border-[var(--line)]">
        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/10 text-[var(--text)] text-[11px] font-semibold inline-flex items-center justify-center shrink-0"
        >
          {item.initials}
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--text)] m-0 truncate leading-tight">
            {item.author}
          </p>
          {item.role && (
            <p className="text-[11px] text-[var(--muted)] m-0 mt-0.5 truncate leading-tight">
              {item.role}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export function TestimonialsMarquee() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const resumeTimerRef = useRef<number | null>(null);
  const scrollWrapTimerRef = useRef<number | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [isMouseHovered, setIsMouseHovered] = useState(false);
  const [isFocusWithin, setIsFocusWithin] = useState(false);
  const [isTouchActive, setIsTouchActive] = useState(false);
  const [cadenceTick, setCadenceTick] = useState(0);
  const [isTabHidden, setIsTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const hasMultiple = TESTIMONIALS.length > 1;
  const shouldAutoSlide =
    hasMultiple &&
    !prefersReducedMotion &&
    !isPaused &&
    !isMouseHovered &&
    !isFocusWithin &&
    !isTouchActive &&
    !isTabHidden;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibilityChange = () => setIsTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
      if (scrollWrapTimerRef.current !== null) {
        window.clearTimeout(scrollWrapTimerRef.current);
      }
    };
  }, []);

  const getStepAndLoopWidth = useCallback(() => {
    const track = trackRef.current;
    if (!track) return null;
    const firstCard = track.querySelector<HTMLElement>(".testimonial-slide-card");
    const step = firstCard ? firstCard.offsetWidth + CARD_GAP_PX : 300;
    const loopWidth = step * TESTIMONIALS.length;
    return { track, step, loopWidth };
  }, []);

  const instantJump = useCallback((track: HTMLDivElement, targetLeft: number) => {
    const prevBehavior = track.style.scrollBehavior;
    const prevSnap = track.style.scrollSnapType;
    track.style.scrollSnapType = "none";
    track.style.scrollBehavior = "auto";
    track.scrollLeft = targetLeft;
    void track.offsetWidth;
    track.style.scrollBehavior = prevBehavior;
    track.style.scrollSnapType = prevSnap;
  }, []);

  const advanceByCard = useCallback(
    (direction: -1 | 1, resetCadence = false) => {
      const metrics = getStepAndLoopWidth();
      if (!metrics) return;
      const { track, step, loopWidth } = metrics;
      if (loopWidth <= 0 || step <= 0) return;

      const count = TESTIMONIALS.length;
      let currentSlot = Math.round(track.scrollLeft / step);

      // Seamlessly normalize into the primary card range before sliding so
      // advancing past the last card continues forward with zero jump or blank space.
      if (direction > 0 && currentSlot >= count) {
        currentSlot = currentSlot % count;
        instantJump(track, currentSlot * step);
      } else if (direction < 0 && currentSlot <= 0) {
        currentSlot = count;
        instantJump(track, currentSlot * step);
      }

      const targetLeft = (currentSlot + direction) * step;
      const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";
      track.scrollTo({ left: targetLeft, behavior });

      if (resetCadence) {
        setCadenceTick((tick) => tick + 1);
      }
    },
    [getStepAndLoopWidth, instantJump, prefersReducedMotion]
  );

  // Normalize scroll position silently after a scroll settles into the duplicated sequence
  const handleTrackScroll = useCallback(() => {
    if (!hasMultiple) return;
    if (scrollWrapTimerRef.current !== null) {
      window.clearTimeout(scrollWrapTimerRef.current);
    }
    scrollWrapTimerRef.current = window.setTimeout(() => {
      scrollWrapTimerRef.current = null;
      const metrics = getStepAndLoopWidth();
      if (!metrics) return;
      const { track, step, loopWidth } = metrics;
      if (loopWidth > 0 && step > 0 && track.scrollLeft >= loopWidth - 2) {
        const normalizedSlot = Math.round(track.scrollLeft / step) % TESTIMONIALS.length;
        instantJump(track, normalizedSlot * step);
      }
    }, 450);
  }, [getStepAndLoopWidth, hasMultiple, instantJump]);

  // Continuous 3.5-second auto-slide while not paused or interacted with
  useEffect(() => {
    if (!shouldAutoSlide) return;
    const timer = window.setInterval(() => {
      advanceByCard(1, false);
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [advanceByCard, cadenceTick, shouldAutoSlide]);

  const handleTouchStart = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
    setIsTouchActive(true);
  };

  const handleTouchEnd = () => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      resumeTimerRef.current = null;
      setIsTouchActive(false);
      setCadenceTick((tick) => tick + 1);
    }, TOUCH_RESUME_DELAY_MS);
  };

  if (TESTIMONIALS.length === 0) {
    return null;
  }

  return (
    <section
      id="testimonials"
      aria-roledescription="carousel"
      aria-labelledby="testimonials-heading"
      className="home-section"
    >
      <div className="home-section-head">
        <div className="min-w-0">
          <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--muted)] mb-1">
            COMMUNITY VOICES
          </span>
          <h2 id="testimonials-heading" className="home-section-title">
            Why They Wear Us
          </h2>
          <p className="home-section-subtitle">
            Real feedback on our premium fits, heavyweight cottons, and daily styles.
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!prefersReducedMotion && (
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={
                isPaused ? "Play testimonial carousel" : "Pause testimonial carousel"
              }
              className="w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--blue)] hover:text-[var(--blue)] inline-flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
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
            onClick={() => advanceByCard(-1, true)}
            aria-label="Previous testimonial"
            className="hidden sm:inline-flex w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--blue)] hover:text-[var(--blue)] items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => advanceByCard(1, true)}
            aria-label="Next testimonial"
            className="hidden sm:inline-flex w-8 h-8 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--blue)] hover:text-[var(--blue)] items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="testimonials-slider-wrap"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") setIsMouseHovered(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === "mouse") setIsMouseHovered(false);
        }}
        onFocusCapture={() => setIsFocusWithin(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsFocusWithin(false);
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
      >
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="testimonials-slider-track"
          role="group"
          aria-label="Customer testimonials"
        >
          {TESTIMONIALS.map((item) => (
            <TestimonialCard key={item.id} item={item} />
          ))}
          {hasMultiple &&
            !prefersReducedMotion &&
            TESTIMONIALS.map((item) => (
              <TestimonialCard key={`loop-${item.id}`} item={item} isClone />
            ))}
        </div>
      </div>
    </section>
  );
}

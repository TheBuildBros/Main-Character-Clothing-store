export type HeroCarouselSlideRow = {
  id: number;
  url: string;
  alt: string;
  position: number;
};

const HERO_CAROUSEL_TTL_MS = 5 * 60 * 1000;

let cachedEntry: {
  rows: HeroCarouselSlideRow[];
  expiresAt: number;
} | null = null;

/**
 * Returns active hero carousel slides from the in-memory cache while fresh.
 */
export function getCachedHeroCarousel(): HeroCarouselSlideRow[] | null {
  if (!cachedEntry) return null;
  if (Date.now() >= cachedEntry.expiresAt) {
    cachedEntry = null;
    return null;
  }
  return cachedEntry.rows;
}

/**
 * Stores active hero carousel slides in memory for fast public reads.
 */
export function setCachedHeroCarousel(rows: HeroCarouselSlideRow[]): void {
  cachedEntry = {
    rows,
    expiresAt: Date.now() + HERO_CAROUSEL_TTL_MS,
  };
}

/**
 * Clears the cached hero carousel list immediately after any admin change.
 */
export function invalidateHeroCarouselCache(): void {
  cachedEntry = null;
}

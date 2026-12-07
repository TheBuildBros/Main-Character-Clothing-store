const CATALOG_CACHE_TTL_MS = 2 * 60 * 1000;

type CacheRecord<T> = {
  value: T;
  expiresAt: number;
};

const listCache = new Map<string, CacheRecord<unknown[]>>();
const productCache = new Map<string, CacheRecord<unknown>>();

/**
 * Returns cached product list results for a given query key while fresh.
 */
export function getCachedCatalogList<T>(key: string): T[] | null {
  const entry = listCache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    listCache.delete(key);
    return null;
  }
  return entry.value as T[];
}

/**
 * Stores product list results in the short-lived server memory cache.
 */
export function setCachedCatalogList<T>(key: string, data: T[]): void {
  listCache.set(key, {
    value: data,
    expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
  });
}

/**
 * Returns a cached product detail payload by slug while fresh.
 */
export function getCachedCatalogProduct<T>(slug: string): T | null {
  const entry = productCache.get(slug);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    productCache.delete(slug);
    return null;
  }
  return entry.value as T;
}

/**
 * Stores a product detail payload by slug in memory.
 */
export function setCachedCatalogProduct<T>(slug: string, data: T): void {
  productCache.set(slug, {
    value: data,
    expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
  });
}

/**
 * Clears all cached product list and detail entries after any admin catalog or inventory write.
 */
export function invalidateCatalogCache(): void {
  listCache.clear();
  productCache.clear();
}

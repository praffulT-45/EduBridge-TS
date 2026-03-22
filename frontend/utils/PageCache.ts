/**
 * PageCache — in-memory TTL cache for page fetch responses.
 *
 * Mirrors the PageCacheMap concept from sm-karza-ui, adapted for EduBridge
 * (no WatermelonDB / AsyncStorage persistence layer).
 *
 * TTL tiers:
 *   softTtl  — age at which data is considered stale; show stale + background refetch
 *   hardTtl  — age at which data must not be shown; clear and block until fresh
 */

export const DEFAULT_SOFT_TTL_MS = 60_000;   // 1 minute
export const DEFAULT_HARD_TTL_MS = 300_000;  // 5 minutes

export interface CacheEntry {
  /** The raw page data returned by the server. */
  data: unknown;
  /** Epoch ms when this entry was written. */
  updatedAt: number;
  /**
   * Soft TTL in ms. When age > softTtl the cached data is returned immediately
   * but a background refetch is kicked off.
   */
  softTtl: number;
  /**
   * Hard TTL in ms. When age > hardTtl the entry is evicted and a blocking
   * fetch must complete before data is shown.
   */
  hardTtl: number;
}

class PageCacheImpl {
  private readonly store = new Map<string, CacheEntry>();

  /** Write (or overwrite) an entry. TTLs fall back to defaults if omitted. */
  write(
    uri: string,
    data: unknown,
    softTtl: number = DEFAULT_SOFT_TTL_MS,
    hardTtl: number = DEFAULT_HARD_TTL_MS,
  ): void {
    this.store.set(uri, {
      data,
      updatedAt: Date.now(),
      softTtl,
      hardTtl,
    });
  }

  /** Read an entry. Returns undefined when no entry exists. */
  read(uri: string): CacheEntry | undefined {
    return this.store.get(uri);
  }

  /** Remove a single entry (e.g. on HARD_REFRESH). */
  delete(uri: string): void {
    this.store.delete(uri);
  }

  /** Wipe the entire cache (e.g. on logout). */
  clear(): void {
    this.store.clear();
  }

  /**
   * Returns the "freshness" state of a cached entry without reading data.
   *
   * - 'fresh'   → within softTtl; safe to return with no refetch
   * - 'stale'   → beyond softTtl but within hardTtl; return + background refetch
   * - 'expired' → beyond hardTtl; must evict and block
   * - 'miss'    → no entry exists
   */
  freshness(uri: string): 'fresh' | 'stale' | 'expired' | 'miss' {
    const entry = this.store.get(uri);
    if (!entry) return 'miss';
    const age = Date.now() - entry.updatedAt;
    if (age > entry.hardTtl) return 'expired';
    if (age > entry.softTtl) return 'stale';
    return 'fresh';
  }
}

/** Singleton — shared across all hook instances in the process. */
const PageCache = new PageCacheImpl();
export default PageCache;

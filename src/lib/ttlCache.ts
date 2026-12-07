type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const globalCache = globalThis as unknown as {
  __ucTtlCache?: Map<string, CacheEntry<unknown>>;
  __ucInFlight?: Map<string, Promise<unknown>>;
};

function getCacheStore() {
  if (!globalCache.__ucTtlCache) {
    globalCache.__ucTtlCache = new Map();
  }
  return globalCache.__ucTtlCache;
}

function getInFlightStore() {
  if (!globalCache.__ucInFlight) {
    globalCache.__ucInFlight = new Map();
  }
  return globalCache.__ucInFlight;
}

/**
 * Lightweight in-memory TTL cache with in-flight request deduplication.
 * Bypassed during Vitest unit test runs so mocked DB tests remain isolated.
 */
export async function getOrComputeCached<T>(
  key: string,
  ttlMs: number,
  compute: () => Promise<T>
): Promise<T> {
  if (process.env.VITEST) {
    return compute();
  }

  const now = Date.now();
  const store = getCacheStore();
  const cached = store.get(key) as CacheEntry<T> | undefined;
  if (cached && cached.expiresAt > now) {
    return cached.value;
  }

  const inFlight = getInFlightStore();
  const existingPromise = inFlight.get(key) as Promise<T> | undefined;
  if (existingPromise) {
    return existingPromise;
  }

  const promise = compute()
    .then((result) => {
      store.set(key, { value: result, expiresAt: Date.now() + ttlMs });
      return result;
    })
    .finally(() => {
      inFlight.delete(key);
    });

  inFlight.set(key, promise);
  return promise;
}

export function invalidateCacheKey(key: string) {
  getCacheStore().delete(key);
}

export function invalidateCachePrefix(prefix: string) {
  const store = getCacheStore();
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
    }
  }
}

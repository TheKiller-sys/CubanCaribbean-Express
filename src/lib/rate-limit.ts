/**
 * Rate limiting en memoria con ventana deslizante.
 *
 * Suficiente para una instancia única. Si el despliegue escala horizontalmente,
 * sustituir por Redis (REDIS_URL ya está previsto en la configuración).
 * La interfaz pública (consume) se mantiene para no tocar los llamadores.
 */
type Bucket = { hits: number[]; blockedUntil?: number };

const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

function sweep(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, bucket] of buckets) {
    const alive = bucket.hits.some((ts) => now - ts < 3600_000);
    const blocked = (bucket.blockedUntil ?? 0) > now;
    if (!alive && !blocked) buckets.delete(key);
  }
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function consume(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const bucket = buckets.get(key) ?? { hits: [] };
  if (bucket.blockedUntil && bucket.blockedUntil > now) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((bucket.blockedUntil - now) / 1000),
    };
  }

  bucket.hits = bucket.hits.filter((ts) => now - ts < windowMs);
  if (bucket.hits.length >= limit) {
    bucket.blockedUntil = now + windowMs;
    buckets.set(key, bucket);
    return { ok: false, remaining: 0, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  bucket.hits.push(now);
  buckets.set(key, bucket);
  return { ok: true, remaining: limit - bucket.hits.length, retryAfterSeconds: 0 };
}

export function reset(key: string) {
  buckets.delete(key);
}

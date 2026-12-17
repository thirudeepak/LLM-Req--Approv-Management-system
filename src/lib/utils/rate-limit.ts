interface RateLimitEntry {
  timestamps: number[];
}

export class SlidingWindowRateLimiter {
  private readonly store = new Map<string, RateLimitEntry>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number
  ) {}

  check(key: string): { allowed: boolean; retryAfterSeconds: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const existing = this.store.get(key)?.timestamps ?? [];
    const validTimestamps = existing.filter((ts) => ts > cutoff);

    if (validTimestamps.length >= this.maxRequests) {
      const oldest = validTimestamps[0] ?? now;
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      this.store.set(key, { timestamps: validTimestamps });
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
      };
    }

    validTimestamps.push(now);
    this.store.set(key, { timestamps: validTimestamps });
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

export const aiExtractionRateLimiter = new SlidingWindowRateLimiter(15, 60_000);

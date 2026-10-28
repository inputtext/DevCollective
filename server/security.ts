import type { Request, Response, NextFunction } from 'express';

export function isValidEmail(value: string): boolean {
  if (value.length > 254 || /[\s<>"\x00-\x1f]/.test(value)) return false;
  const parts = value.split('@');
  if (parts.length !== 2 || !parts[0] || parts[0].length > 64) return false;
  const labels = parts[1].split('.');
  return labels.length > 1 && labels.every(label => label.length > 0 && label.length <= 63 && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label));
}
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// Process-local limits; all routes share a budget. Bound both memory and concurrency.
// Deploy a shared gateway quota before scaling to multiple replicas.
export function createResourceLimiter(limit = 10, windowMs = 60_000, maxConcurrent = 2, maxGlobal = 20) {
  const buckets = new Map<string, { start: number; count: number; active: number }>();
  let active = 0;
  return (req: Request, res: Response, next: NextFunction) => {
    const key = (req as Request & { authUserId?: string }).authUserId;
    if (!key) return res.status(401).json({ error: 'Not authenticated.' });
    const now = Date.now();
    for (const [id, bucket] of buckets) if (!bucket.active && now - bucket.start >= windowMs) buckets.delete(id);
    let bucket = buckets.get(key);
    if (!bucket) {
      if (buckets.size >= 10_000) return res.status(503).json({ error: 'Service busy. Try again later.' });
      bucket = { start: now, count: 0, active: 0 }; buckets.set(key, bucket);
    }
    if (now - bucket.start >= windowMs) { bucket.start = now; bucket.count = 0; }
    if (bucket.count >= limit || bucket.active >= maxConcurrent || active >= maxGlobal) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((windowMs - (now - bucket.start)) / 1000))));
      return res.status(429).json({ error: 'Request limit reached. Please try again shortly.' });
    }
    bucket.count++; bucket.active++; active++;
    // Hold the slot until response completion, even if the client disconnects early.
    let released = false;
    const release = () => { if (!released) { released = true; bucket!.active--; active--; } };
    res.once('finish', release);
    // A bounded fallback also covers aborted responses without an unbounded slot leak.
    const timer = setTimeout(release, 180_000); timer.unref();
    res.once('finish', () => clearTimeout(timer));
    next();
  };
}

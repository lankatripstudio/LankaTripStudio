import type { Request, Response, NextFunction } from "express";
import { clientIp } from "./session";

/** Small in-memory limiter (per IP, per route group). IPs are only kept in memory for the window, never stored. */
export function rateLimit(limit: number, windowMs: number, message = "Too many requests. Please wait a moment and try again.") {
  const hits = new Map<string, { count: number; resetAt: number }>();
  setInterval(() => { const now = Date.now(); for (const [key, value] of hits) if (value.resetAt <= now) hits.delete(key); }, windowMs).unref();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = clientIp(req);
    const now = Date.now();
    const entry = hits.get(key);
    if (!entry || entry.resetAt <= now) { hits.set(key, { count: 1, resetAt: now + windowMs }); next(); return; }
    entry.count++;
    if (entry.count > limit) {
      res.set("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ message });
      return;
    }
    next();
  };
}

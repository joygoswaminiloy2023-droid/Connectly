// Per server instance. Use a shared store if you run many instances.
const hits = new Map();
export function rateLimit(key, max, windowMs) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (recent.length >= max) throw Object.assign(new Error('Too many requests. Wait a moment and try again.'), { status: 429 });
  recent.push(now);
  hits.set(key, recent);
}

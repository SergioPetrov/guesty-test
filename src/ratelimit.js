const LIMIT = 30;
const WINDOW_MS = 60 * 60 * 1000;

// One Durable Object per IP, holding the timestamps of the last hour.
export class RateLimiter {
  constructor(state) {
    this.state = state;
  }

  async fetch() {
    const now = Date.now();
    const hits = ((await this.state.storage.get("hits")) ?? []).filter((t) => now - t < WINDOW_MS);
    if (hits.length >= LIMIT) return new Response(null, { status: 429 });
    hits.push(now);
    await this.state.storage.put("hits", hits);
    return new Response(null, { status: 204 });
  }
}

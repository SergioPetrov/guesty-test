import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM, SCHEMA } from "./prompt.js";
import { isValid } from "./validate.js";

export { RateLimiter } from "./ratelimit.js";

const MODEL = "claude-opus-5-6";
const MAX_CHARS = 2000;

const fail = (status, error) => Response.json({ error }, { status });
const NO_ANSWER = "Could not get a reliable answer. Try again. If it is urgent, call a professional now.";

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname !== "/api/triage") return new Response("Not found", { status: 404 });
    if (request.method !== "POST") return fail(405, "POST only");

    const body = await request.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    if (!message) return fail(400, "Paste the tenant's message first.");
    if (message.length > MAX_CHARS) return fail(400, `The message is over ${MAX_CHARS} characters.`);
    const happenedBefore = body.happenedBefore === true;

    const ip = request.headers.get("CF-Connecting-IP") ?? "local";
    const limiter = env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(ip));
    if ((await limiter.fetch("https://limiter/")).status === 429) {
      return fail(429, "Limit of 30 checks per hour reached. Try again later.");
    }

    const now = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jerusalem", weekday: "long", hour: "2-digit", minute: "2-digit",
    }).format(new Date());

    try {
      const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 45_000, maxRetries: 1 });
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 8000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: SYSTEM,
        output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
        messages: [{
          role: "user",
          content: `Time now in Israel: ${now}\nhappened_before: ${happenedBefore}\n<tenant_message>\n${message}\n</tenant_message>`,
        }],
      });
      if (response.stop_reason !== "end_turn") throw new Error(`stop_reason ${response.stop_reason}`);
      const result = JSON.parse(response.content.findLast((b) => b.type === "text")?.text);
      if (result?.is_repair === false) return fail(422, "This does not look like a repair message.");
      if (!isValid(result, happenedBefore)) throw new Error("validation failed");
      return Response.json(result);
    } catch (err) {
      console.error("triage failed:", err.status ?? "", err.message);
      return fail(502, NO_ANSWER);
    }
  },
};

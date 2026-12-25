import Anthropic from "@anthropic-ai/sdk";
import { SYSTEM, SCHEMA } from "./prompt.js";
import { isValid } from "./validate.js";
import { findPros } from "./pros.js";
import { CITIES, ISSUES, WHEN } from "./options.js";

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
    const pick = (list, key) => (typeof key === "string" && Object.hasOwn(list, key) ? key : null);
    const city = pick(CITIES, body?.city);
    const issue = pick(ISSUES, body?.issue);
    const when = pick(WHEN, body?.when);
    if (!message && !issue) return fail(400, "Choose the type of issue or paste the tenant's message.");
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
          content: [
            `Time now in Israel: ${now}`,
            `happened_before: ${happenedBefore}`,
            issue && `issue type: ${ISSUES[issue]}`,
            when && `it happened: ${WHEN[when]}`,
            city && `city: ${city}`,
            message ? `<tenant_message>\n${message}\n</tenant_message>` : "No tenant message was given.",
          ].filter(Boolean).join("\n"),
        }],
      });
      if (response.stop_reason !== "end_turn") throw new Error(`stop_reason ${response.stop_reason}`);
      const result = JSON.parse(response.content.findLast((b) => b.type === "text")?.text);
      if (result?.is_repair === false) return fail(422, "This does not look like a repair message.");
      if (!isValid(result, happenedBefore)) throw new Error("validation failed");
      const pros = result.pro.needed ? await findPros(result.pro.category, city, result.pro.search_he) : null;
      return Response.json({ ...result, pros });
    } catch (err) {
      console.error("triage failed:", err.status ?? "", err.message);
      return fail(502, NO_ANSWER);
    }
  },
};

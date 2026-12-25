import { CATEGORIES } from "./pros.js";

const filled = (v) => typeof v === "string" && v.trim().length > 0;

// Returns true only for an answer that is complete enough to show a landlord.
export function isValid(r, happenedBefore) {
  return (
    !!r &&
    typeof r.is_repair === "boolean" &&
    ["emergency", "24h", "can_wait"].includes(r.urgency) &&
    ["landlord", "tenant", "building_committee"].includes(r.payer) &&
    [r.tenant_action, r.payer_reason, r.reply_he, r.price_note].every(filled) &&
    /[\u0590-\u05FF]/.test(r.reply_he) &&
    typeof r.pro?.needed === "boolean" &&
    filled(r.pro.type) &&
    CATEGORIES.includes(r.pro.category) &&
    filled(r.pro.search_he) &&
    Array.isArray(r.pro.bring) &&
    r.pro.bring.every(filled) &&
    Number.isInteger(r.price_low) &&
    Number.isInteger(r.price_high) &&
    r.price_low >= 0 &&
    r.price_high >= r.price_low &&
    r.price_high <= 50000 &&
    typeof r.root_cause === "string" &&
    (!happenedBefore || filled(r.root_cause))
  );
}

import { CITIES } from "./options.js";

// Trade -> category page on the pro.co.il directory. Trades without a page get a map search only.
const DIRECTORY = {
  plumber: "plumbers", electrician: "electricians", locksmith: "locksmiths",
  boiler: "boiler-technicians", handyman: "handymen", painter: "house-painters",
  gas: "lpg-technicians", washing_machine: "washing-machine-technicians",
  refrigerator: "refrigerator-technicians", air_conditioning: "hvac-businesses", sealing: "sealing",
};
export const CATEGORIES = [...Object.keys(DIRECTORY), "other"];
const MIN_REVIEWS = 20;

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, "&").trim();

const DAYS = { ראשון: "Sunday", שני: "Monday", שלישי: "Tuesday", רביעי: "Wednesday", חמישי: "Thursday", שישי: "Friday", שבת: "Saturday", מחר: "tomorrow", היום: "today" };

// "יחזור לזמינות בראשון ב-07:00" -> "Sunday 07:00". Empty when the directory gives no time.
function backAt(card) {
  const m = card.match(/יחזור לזמינות\s+(?:ביום\s+|ב)?([א-ת]+)\s+ב-?\s*(\d{1,2}:\d{2})/);
  return m && DAYS[m[1]] ? `${DAYS[m[1]]} ${m[2]}` : "";
}

// Reads name, rating, review count and phone exactly as the directory publishes them.
export function parseListing(page) {
  return page.split('class="pro-card__headline"').slice(1).flatMap((card) => {
    const name = card.match(/pro-card__business-name[^>]*>\s*([^<]+?)\s*</)?.[1];
    const url = card.match(/href="(https:\/\/www\.pro\.co\.il\/[^"]+)"/)?.[1];
    const rating = Number(card.match(/pro-card__votes-total[^>]*>\s*([\d.]+)/)?.[1]);
    const reviews = Number(card.match(/pro-card__reviews-count[^>]*>\s*([\d,]+)/)?.[1]?.replace(/,/g, ""));
    const phone = card.match(/itemprop="telephone"[^>]*content="([\d\- ]{9,15})"/)?.[1];
    return name && url && phone && rating > 0 && rating <= 5 && reviews > 0
      ? [{ name: decode(name), url, rating, reviews, phone, available: !/pro-card--inactive|ClickToCallInactive|אינו זמין לשיחה/.test(card), backAt: backAt(card) }]
      : [];
  });
}

const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; repair-triage)" };
const read = async (url) => {
  const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(5000), cf: { cacheTtl: 300, cacheEverything: true } });
  if (!res.ok) throw new Error(`directory ${res.status}`);
  return res.text();
};

// The listing and the profile page can disagree, so a pro counts as available only if both say so.
async function confirm(pro) {
  if (!pro.available) return pro;
  try {
    const page = await read(pro.url);
    return { ...pro, available: !/class="[^"]*inactive-business/.test(page), backAt: backAt(page) };
  } catch {
    return { ...pro, available: false };
  }
}

export async function findPros(category, city, searchHe) {
  const area = CITIES[city];
  const maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${searchHe} ${area ?? ""}`.trim());
  const slug = DIRECTORY[category];
  if (!slug || !area) return { list: [], maps, directory: null };
  const directory = `https://www.pro.co.il/${slug}/${city}`;
  try {
    const ranked = parseListing(await read(directory)).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    // Check the best candidates: well-reviewed ones first, then any with a decent rating.
    const good = ranked.filter((p) => p.rating >= 4.5);
    const candidates = [...good.filter((p) => p.reviews >= MIN_REVIEWS), ...good.filter((p) => p.reviews < MIN_REVIEWS)];
    const checked = await Promise.all(candidates.filter((p) => p.available).slice(0, 8).map(confirm));
    let list = checked.filter((p) => p.available);
    // Nobody is taking calls: still name the best ones, marked as unavailable.
    if (!list.length) list = checked.length ? checked : candidates;
    list = list.slice(0, 3);
    return { list, maps, directory };
  } catch (err) {
    console.error("directory lookup failed:", err.message);
    return { list: [], maps, directory };
  }
}

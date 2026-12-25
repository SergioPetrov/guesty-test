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

// Reads name, rating, review count and phone exactly as the directory publishes them.
export function parseListing(page) {
  return page.split('class="pro-card__headline"').slice(1).flatMap((card) => {
    const name = card.match(/pro-card__business-name[^>]*>\s*([^<]+?)\s*</)?.[1];
    const url = card.match(/href="(https:\/\/www\.pro\.co\.il\/[^"]+)"/)?.[1];
    const rating = Number(card.match(/pro-card__votes-total[^>]*>\s*([\d.]+)/)?.[1]);
    const reviews = Number(card.match(/pro-card__reviews-count[^>]*>\s*([\d,]+)/)?.[1]?.replace(/,/g, ""));
    const phone = card.match(/itemprop="telephone"[^>]*content="([\d\- ]{9,15})"/)?.[1];
    return name && url && phone && rating > 0 && rating <= 5 && reviews > 0
      ? [{ name: decode(name), url, rating, reviews, phone }]
      : [];
  });
}

export async function findPros(category, city, searchHe) {
  const area = CITIES[city];
  const maps = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${searchHe} ${area ?? ""}`.trim());
  const slug = DIRECTORY[category];
  if (!slug || !area) return { list: [], maps, directory: null };
  const directory = `https://www.pro.co.il/${slug}/${city}`;
  try {
    const res = await fetch(directory, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; repair-triage)" },
      signal: AbortSignal.timeout(5000),
      cf: { cacheTtl: 43200, cacheEverything: true },
    });
    if (!res.ok) throw new Error(`directory ${res.status}`);
    const list = parseListing(await res.text())
      .filter((p) => p.reviews >= MIN_REVIEWS)
      .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews)
      .slice(0, 3);
    return { list, maps, directory };
  } catch (err) {
    console.error("directory lookup failed:", err.message);
    return { list: [], maps, directory };
  }
}

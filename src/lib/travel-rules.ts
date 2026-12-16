export const TRAVEL_TEXT_LIMIT = 1000;
export const TRAVEL_TOWNS = ["မြစ်ကြီးနား", "မိုးကောင်း", "ဖားကန့်", "ဟိုပင်", "မိုးညှင်း", "ဗန်းမော်"] as const;
export const OTHER_TOWN = "အခြား";
export const townOf = (post: { town?: string | null }) => (TRAVEL_TOWNS as readonly string[]).includes(post.town ?? "") ? post.town as string : OTHER_TOWN;
export type TravelDraft = { town: string; name: string; category: string; description: string; phone: string; viber: string; facebook_url: string };
export const EMPTY_TRAVEL_DRAFT: TravelDraft = { town: "", name: "", category: "", description: "", phone: "", viber: "", facebook_url: "" };
export const textLength = (value: string) => Array.from(value).length;

export function facebookLink(value: string): string | null {
  if (!value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password && /^(?:[a-z0-9-]+\.)?(facebook\.com|fb\.com|fb\.me)$/i.test(url.hostname) ? url.href : null;
  } catch { return null; }
}

export function phoneLink(value: string, viber = false) {
  const number = value.replace(/[^+0-9]/g, "");
  return viber ? `viber://chat?number=${encodeURIComponent(number)}` : `tel:${number}`;
}

/** Auto-fills required DB fields from the first line of description so the User only needs Town + Description. */
export function normalizeTravelDraft(draft: TravelDraft): TravelDraft {
  const description = draft.description.trim();
  const firstLine = description.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? draft.town;
  const autoTitle = Array.from(firstLine).slice(0, 80).join("");
  return {
    town: draft.town.trim(),
    name: draft.name.trim() || autoTitle,
    category: draft.category.trim() || "-",
    description,
    phone: draft.phone.trim() || "00000",
    viber: draft.viber.trim(),
    facebook_url: draft.facebook_url.trim(),
  };
}

export function validateTravel(draft: TravelDraft): string | null {
  if (!(TRAVEL_TOWNS as readonly string[]).includes(draft.town)) return "မြို့အမည် ရွေးပါ။";
  if (!draft.description.trim() || textLength(draft.description.trim()) > TRAVEL_TEXT_LIMIT) return "ကြော်ငြာစာသား ထည့်ပါ (စာလုံး ၁၀၀၀ အထိ)။";
  return null;
}

export function validTravelComment(name: string, body: string) {
  return !!name.trim() && textLength(name.trim()) <= 100 && !!body.trim() && textLength(body.trim()) <= 1000;
}

export function mergeTravelCache<T extends { id: string }>(old: T[], fresh: T[]): T[] {
  return [...new Map([...old, ...fresh].map(row => [row.id, row])).values()];
}

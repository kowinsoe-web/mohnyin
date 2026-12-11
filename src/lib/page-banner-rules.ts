/** Shared rules for the Admin message bar + MP3 list shown on the guest pages. */
export const MAX_BANNER_TEXT = 500;
export const MAX_BANNER_AUDIOS = 5;

export type BannerStyle = "marquee" | "plain";
export type BannerAudio = { name: string; url: string };
export type PageBannerData = { text: string; style: BannerStyle; is_visible: boolean; audios: BannerAudio[] };

export const EMPTY_BANNER: PageBannerData = { text: "", style: "marquee", is_visible: true, audios: [] };

/** Turns whatever is stored (or cached) into a safe list: at most 5 files, each with a link. */
export function parseBannerAudios(value: unknown): BannerAudio[] {
  if (!Array.isArray(value)) return [];
  const out: BannerAudio[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const url = (item as { url?: unknown }).url;
    const name = (item as { name?: unknown }).name;
    if (typeof url !== "string" || !/^https?:\/\//.test(url)) continue;
    out.push({ url, name: typeof name === "string" && name.trim() ? name.trim().slice(0, 80) : `MP3 ${out.length + 1}` });
    if (out.length >= MAX_BANNER_AUDIOS) break;
  }
  return out;
}

export function normalizeBanner(row: Partial<Record<keyof PageBannerData, unknown>> | null | undefined): PageBannerData {
  if (!row) return EMPTY_BANNER;
  return {
    text: typeof row.text === "string" ? row.text.slice(0, MAX_BANNER_TEXT) : "",
    style: row.style === "plain" ? "plain" : "marquee",
    is_visible: row.is_visible !== false,
    audios: parseBannerAudios(row.audios),
  };
}

/** What the pages should show, or null when Admin hid it or left it empty. */
export function bannerToShow(b: PageBannerData): PageBannerData | null {
  if (!b.is_visible) return null;
  if (!b.text.trim() && b.audios.length === 0) return null;
  return b;
}

/** Checks Admin's draft before saving; returns the reason in Myanmar when it cannot be saved. */
export function validateBanner(d: PageBannerData): string | null {
  if (d.text.length > MAX_BANNER_TEXT) return `စာတန်းကို စာလုံး ${MAX_BANNER_TEXT} အထိသာ ထည့်နိုင်ပါသည်။`;
  if (d.audios.length > MAX_BANNER_AUDIOS) return `MP3 ဖိုင် ${MAX_BANNER_AUDIOS} ခုအထိသာ ထည့်နိုင်ပါသည်။`;
  return null;
}

const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|amr|3gp|flac|mpeg|mpga)$/i;

/** Any sound file: phones often label MP3s oddly (or not at all), so the name ending also counts. */
export function isAudioFile(file: { name: string; type: string }) {
  return file.type.startsWith("audio/") || AUDIO_EXT.test(file.name);
}

/** Display name for an uploaded sound: the file name without its ending. */
export function audioDisplayName(fileName: string) {
  return fileName.replace(AUDIO_EXT, "").trim().slice(0, 80) || "MP3";
}

/** Slower scroll for longer text so it stays readable. */
export function marqueeSeconds(text: string) {
  return Math.min(120, Math.max(12, Math.round(text.length * 0.3)));
}

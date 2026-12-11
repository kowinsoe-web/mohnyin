const GROUP_PREFIX = "[";
const GROUP_SUFFIX = "] ";

export const DEFAULT_GROUP_NAME = "အခြား";

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";

/**
 * Turns what the user typed (Myanmar or English digits, spaces, dashes) into a
 * dialable number, so tap-to-call always opens the dialer with real digits.
 */
export function normalizePhone(raw: string): string {
  const latin = Array.from(raw.trim(), (ch) => {
    const i = MM_DIGITS.indexOf(ch);
    return i >= 0 ? String(i) : ch;
  }).join("");
  const plus = latin.startsWith("+") ? "+" : "";
  return plus + latin.replace(/[^0-9]/g, "");
}

export function telHref(phone: string): string {
  return `tel:${normalizePhone(phone)}`;
}

/** Splits stored `name` (e.g. "[ဆေးရုံ] ဒေါ်လှ") into `{ group, cleanName }`. */
export function splitContactGroup(rawName: string): { group: string; cleanName: string } {
  const trimmed = rawName.trim();
  if (trimmed.startsWith(GROUP_PREFIX)) {
    const endIdx = trimmed.indexOf(GROUP_SUFFIX);
    if (endIdx > 1) {
      return {
        group: trimmed.slice(1, endIdx).trim(),
        cleanName: trimmed.slice(endIdx + GROUP_SUFFIX.length).trim(),
      };
    }
  }
  return { group: "", cleanName: trimmed };
}

/** Combines `group` and `cleanName` into a single string for database storage. */
export function joinContactGroup(group: string, cleanName: string): string {
  const g = group.trim();
  const n = cleanName.trim();
  if (!g || g === DEFAULT_GROUP_NAME) return n;
  return `${GROUP_PREFIX}${g}${GROUP_SUFFIX}${n}`;
}

/** Extracts all unique group names currently assigned by Admin. */
export function extractGroupNames<T extends { name: string }>(rows: T[]): string[] {
  const groups: string[] = [];
  for (const r of rows) {
    const { group } = splitContactGroup(r.name);
    if (group && !groups.includes(group)) {
      groups.push(group);
    }
  }
  return groups;
}

export function validatePhoneContact(input: { name: string; phone: string }): { name: string; phone: string } {
  const name = input.name.trim();
  const phone = normalizePhone(input.phone);
  if (!name) throw new Error("နာမည် ထည့်ပါ။");
  if (Array.from(name).length > 150) throw new Error("နာမည် စာလုံးရေ များလွန်းပါသည်။");
  if (!phone) throw new Error("ဖုန်းနံပတ် ထည့်ပါ။");
  if (!/^\+?[0-9]{5,15}$/.test(phone)) throw new Error("ဖုန်းနံပတ် မှန်ကန်စွာ ထည့်ပါ (ဂဏန်း ၅ လုံးမှ ၁၅ လုံး)။");
  return { name, phone };
}

export function sortContacts<T extends { name: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const ga = splitContactGroup(a.name);
    const gb = splitContactGroup(b.name);
    if (ga.group !== gb.group) {
      if (!ga.group) return 1;
      if (!gb.group) return -1;
      return ga.group.localeCompare(gb.group, "my");
    }
    return ga.cleanName.localeCompare(gb.cleanName, "my");
  });
}

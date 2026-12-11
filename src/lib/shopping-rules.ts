import { z } from "zod";

export const SHOPPING_DESCRIPTION_LIMIT = 500;
export const shoppingLength = (value: string) => Array.from(value).length;

const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
export const toLatinDigits = (s: string) => s.replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)));

/** Extracts the first price amount mentioned in description (e.g. "၂၀၀၀ကျပ်", "၉၅၀၀", "89000") while ignoring phone numbers. */
export function extractPriceFromText(text: string): number {
  const withoutUrls = text.replace(/https?:\/\/[^\s]+/gi, " ");
  const regex = /(?:^|[\s:：\-–—(（])([0-9၀-၉][0-9၀-၉,，.]*(?:\s*(?:ကျပ်|ks|kyats?|mmk))?)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(withoutUrls)) !== null) {
    const raw = match[1].trim();
    const digits = toLatinDigits(raw).replace(/[^0-9]/g, "");
    // Skip phone numbers starting with 09 / 959 or overly long numbers
    if (!digits || digits.startsWith("09") || digits.startsWith("959") || digits.length > 9) continue;
    const num = Number(digits);
    if (Number.isFinite(num) && num > 0) return num;
  }
  return 0;
}

export const shoppingSchema = z.object({
  price: z.coerce.number().finite().min(0).max(999999999999),
  phone: z.string().trim(),
  viber: z.string().trim(),
  description: z.string().trim().min(1, "အကြောင်းအရာ ထည့်ပါ။").refine((v) => shoppingLength(v) <= SHOPPING_DESCRIPTION_LIMIT, "အကြောင်းအရာ စာလုံး ၅၀၀ ထက်မကျော်ရပါ။"),
});

export type ShoppingDraft = { price: string; phone: string; viber: string; description: string };
export const EMPTY_SHOPPING_DRAFT: ShoppingDraft = { price: "", phone: "", viber: "", description: "" };
export const shoppingCommentSchema = z.object({ name: z.string().trim().min(1).max(100), body: z.string().trim().min(1).refine((v) => shoppingLength(v) <= 500) });

export function shoppingValues(draft: ShoppingDraft) {
  const description = draft.description.trim();
  if (!description) throw new Error("အကြောင်းအရာ ထည့်ပါ။");
  const parsedPrice = draft.price.trim() ? Number(toLatinDigits(draft.price.trim())) : extractPriceFromText(description);
  return shoppingSchema.parse({
    price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
    phone: draft.phone.trim() || "00000",
    viber: draft.viber.trim(),
    description,
  });
}

export function validateShoppingPhoto(file: Pick<File, "type" | "size">) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("JPG၊ PNG သို့မဟုတ် WebP ပုံ ထည့်ပါ။");
  if (file.size > 5 * 1024 * 1024 || file.size === 0) throw new Error("ပုံဖိုင် 5 MB ထက်မကြီးရပါ။");
}

import { describe, it, expect } from "vitest";
import { shoppingValues, shoppingCommentSchema, validateShoppingPhoto } from "./shopping-rules";
const draft = { price: "15000", phone: "09123456789", viber: "09987654321", description: "က".repeat(500) };
describe("Shopping rules", () => {
  it("accepts exactly 500 description characters", () => { expect(shoppingValues(draft).description.length).toBe(500); });
  it("rejects 501 description characters", () => { expect(() => shoppingValues({ ...draft, description: "က".repeat(501) })).toThrow(); });
  it("stores price, phone and Viber without retired fields", () => { expect(shoppingValues({ ...draft, legacy: "ignored" } as typeof draft)).toEqual({ price: 15000, phone: "09123456789", viber: "09987654321", description: draft.description }); });
  it("requires a price", () => { expect(() => shoppingValues({ ...draft, price: "" })).toThrow(); });
  it("accepts comments and rejects empty ones", () => { expect(shoppingCommentSchema.safeParse({ name: "ဝယ်သူ", body: "ရနိုင်သေးလား" }).success).toBe(true); expect(shoppingCommentSchema.safeParse({ name: "ဝယ်သူ", body: "" }).success).toBe(false); });
  it("rejects non-image uploads", () => { expect(() => validateShoppingPhoto({ type: "text/html", size: 100 })).toThrow(); });
});
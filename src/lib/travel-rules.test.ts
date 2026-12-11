import { describe, it, expect } from "vitest";
import { validateTravel, validTravelComment, phoneLink, facebookLink, mergeTravelCache } from "./travel-rules";
const draft = { town: "မြစ်ကြီးနား", name: "Hotel", category: "ကိုယ်ပိုင် အမျိုးအစား", description: "x".repeat(1000), phone: "09123456789", viber: "", facebook_url: "" };
describe("travel guide rules", () => {
  it("permits exactly 1000 description characters and rejects 1001", () => { expect(validateTravel(draft)).toBeNull(); expect(validateTravel({ ...draft, description: "x".repeat(1001) })).not.toBeNull(); });
  it("requires one of the five towns", () => { expect(validateTravel({ ...draft, town: "ဗန်းမော်" })).not.toBeNull(); expect(validateTravel({ ...draft, town: "ဖားကန့်" })).toBeNull(); });
  it("accepts user-defined categories", () => { expect(validateTravel({ ...draft, category: "boat guide / စိတ်ကြိုက်" })).toBeNull(); });
  it("creates tappable phone and Viber addresses", () => { expect(phoneLink("+95 9123456789")).toBe("tel:+959123456789"); expect(phoneLink("+95 9123456789", true)).toBe("viber://chat?number=%2B959123456789"); });
  it("accepts Facebook but rejects unsafe or unrelated URLs", () => { expect(facebookLink("https://www.facebook.com/hotel")).toBe("https://www.facebook.com/hotel"); expect(facebookLink("javascript:alert(1)")).toBeNull(); expect(facebookLink("https://facebook.com.evil.com")).toBeNull(); });
  it("allows guest comments without account fields", () => { expect(validTravelComment("Guest", "မေးချင်ပါတယ်")).toBe(true); expect(validTravelComment("", "hello")).toBe(false); });
  it("retains previously viewed records while updating cached rows", () => { expect(mergeTravelCache([{ id: "old", name: "old" }, { id: "same", name: "before" }], [{ id: "same", name: "after" }])).toEqual([{ id: "old", name: "old" }, { id: "same", name: "after" }]); });
});
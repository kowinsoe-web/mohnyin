import { describe, expect, it } from "vitest";
import { normalizePhone, sortContacts, telHref, validatePhoneContact } from "./phone-contacts-rules";

describe("phone number list", () => {
  it("accepts Myanmar digits and saves them as a dialable number", () => {
    expect(validatePhoneContact({ name: " ဦးမောင် ", phone: "၀၉ ၄၅၀ ၁၂၃ ၄၅၆" })).toEqual({ name: "ဦးမောင်", phone: "09450123456" });
  });
  it("keeps a leading + for country codes", () => {
    expect(normalizePhone("+95 9-450-123456")).toBe("+959450123456");
  });
  it("requires a name", () => {
    expect(() => validatePhoneContact({ name: "  ", phone: "09450123456" })).toThrow();
  });
  it("rejects a phone number that is too short", () => {
    expect(() => validatePhoneContact({ name: "Ko Ko", phone: "123" })).toThrow();
  });
  it("tapping a number opens the dialer", () => {
    expect(telHref("09 450 123456")).toBe("tel:09450123456");
  });
  it("lists numbers by their group, with ungrouped numbers last", () => {
    const rows = [{ name: "ဦးမောင်" }, { name: "[ဆေးရုံ] ဒေါ်လှ" }];
    expect(sortContacts(rows).map((r) => r.name)).toEqual(["[ဆေးရုံ] ဒေါ်လှ", "ဦးမောင်"]);
  });
});

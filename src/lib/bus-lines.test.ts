import { describe, expect, it } from "vitest";
import { validateBus } from "./bus-lines";

const base = { station: "မိုးညှင်း ကားဂိတ်", depart_time: "မနက် ၆ နာရီ", phone: "09123456789", viber: "", body: "x" };

describe("bus line post rules", () => {
  it("accepts a 500-character text", () => {
    expect(validateBus({ ...base, body: "a".repeat(500) }).body.length).toBe(500);
  });
  it("rejects a 501-character text", () => {
    expect(() => validateBus({ ...base, body: "a".repeat(501) })).toThrow();
  });
  it("requires the bus station name", () => {
    expect(() => validateBus({ ...base, station: " " })).toThrow();
  });
  it("requires the departure time", () => {
    expect(() => validateBus({ ...base, depart_time: "" })).toThrow();
  });
  it("requires a valid phone number and turns Myanmar digits into dialable ones", () => {
    expect(() => validateBus({ ...base, phone: "abc" })).toThrow();
    expect(validateBus({ ...base, phone: "၀၉၁၂၃၄၅၆၇၈၉" }).phone).toBe("09123456789");
  });
  it("allows an empty Viber number but rejects an invalid one", () => {
    expect(validateBus(base).viber).toBe("");
    expect(() => validateBus({ ...base, viber: "x1" })).toThrow();
  });
});

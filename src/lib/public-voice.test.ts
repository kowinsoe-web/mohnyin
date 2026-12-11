import { describe, expect, it } from "vitest";
import { validateVoice } from "./public-voice";

describe("public voice rules", () => {
  it("accepts a 1000-character post", () => {
    expect(validateVoice({ title: "t", name: "n", body: "a".repeat(1000) }).body.length).toBe(1000);
  });
  it("rejects a 1001-character post", () => {
    expect(() => validateVoice({ title: "t", name: "n", body: "a".repeat(1001) })).toThrow();
  });
  it("requires a name", () => {
    expect(() => validateVoice({ title: "t", name: " ", body: "x" })).toThrow();
  });
});

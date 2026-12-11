import { describe, expect, it } from "vitest";
import { claimBoardSound, inNoticeWindow, myanmarMinutes, releaseBoardSound } from "./live-board-rules";
describe("supplied daily announcement windows", () => {
  it("shows journey completion from 17:00 through 04:00 across midnight", () => {
    expect(inNoticeWindow("17:00", "04:00", 17 * 60)).toBe(true);
    expect(inNoticeWindow("17:00", "04:00", 3 * 60)).toBe(true);
    expect(inNoticeWindow("17:00", "04:00", 4 * 60 + 1)).toBe(false);
  });
  it.each([["07:10", "16:30", 430, 990], ["06:00", "06:58", 360, 418], ["06:43", "06:58", 403, 418], ["06:30", "06:45", 390, 405]])("shows %s–%s only inside its supplied window", (start, end, from, to) => {
    expect(inNoticeWindow(start, end, from)).toBe(true);
    expect(inNoticeWindow(start, end, to)).toBe(true);
    expect(inNoticeWindow(start, end, from - 1)).toBe(false);
    expect(inNoticeWindow(start, end, to + 1)).toBe(false);
  });
  it("uses Myanmar time regardless of the phone timezone", () => {
    expect(myanmarMinutes(new Date("2026-11-08T00:00:00Z"))).toBe(390);
    expect(myanmarMinutes(new Date("2026-11-08T20:00:00Z"))).toBe(150);
  });
});
describe("live board sound once per app launch", () => {
  function memory() {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
  }
  it("plays only the first time; page changes in the same launch stay silent", () => {
    const s = memory();
    expect(claimBoardSound(s)).toBe(true);
    expect(claimBoardSound(s)).toBe(false);
    expect(claimBoardSound(s)).toBe(false);
  });
  it("a fresh launch (new session storage) plays again", () => {
    const first = memory();
    claimBoardSound(first);
    expect(claimBoardSound(memory())).toBe(true);
  });
  it("a blocked play is released so the sound can still play once later", () => {
    const s = memory();
    expect(claimBoardSound(s)).toBe(true);
    releaseBoardSound(s);
    expect(claimBoardSound(s)).toBe(true);
    expect(claimBoardSound(s)).toBe(false);
  });
});

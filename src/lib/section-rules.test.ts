import { describe, expect, it } from "vitest";
import { canReorderSection, isAppSection, moveSection, orderedSections } from "./section-rules";

describe("app section removals", () => {
  it("removes news/posts", () => expect(isAppSection("news")).toBe(false));
  it("removes arrival reports", () => expect(isAppSection("reports")).toBe(false));
  it("keeps notifications out of the app section list", () => expect(isAppSection("notifications")).toBe(false));
  it("retains route news", () => expect(isAppSection("route_news")).toBe(true));
});

const rows = [
  { id: "news", key: "news", sort_order: 1 },
  { id: "schedule", key: "schedule", sort_order: 2 },
  { id: "estate", key: "estate", sort_order: 6 },
  { id: "travel", key: "travel", sort_order: 7 },
  { id: "route_news", key: "route_news", sort_order: 8 },
  { id: "voice", key: "voice", sort_order: 9 },
  { id: "shopping", key: "shopping", sort_order: 10 },
  { id: "ask_ai", key: "ask_ai", sort_order: 200 },
];

function apply(updates: { id: string; sort_order: number }[]) {
  const map = new Map(updates.map((u) => [u.id, u.sort_order]));
  return orderedSections(rows.map((r) => ({ ...r, sort_order: map.get(r.id) ?? r.sort_order }))).map((r) => r.key);
}

describe("heading up/down order", () => {
  it("moves Shopping up above Public Voice", () => {
    expect(apply(moveSection(rows, "shopping", -1))).toEqual(["schedule", "estate", "travel", "route_news", "shopping", "voice", "ask_ai"]);
  });
  it("moves Real estate down below Travel guide", () => {
    expect(apply(moveSection(rows, "estate", 1))).toEqual(["schedule", "travel", "estate", "route_news", "voice", "shopping", "ask_ai"]);
  });
  it("skips removed headings, so the first visible heading cannot move up", () => {
    expect(moveSection(rows, "schedule", -1)).toEqual([]);
  });
  it("last heading cannot move down", () => {
    expect(moveSection(rows, "ask_ai", 1)).toEqual([]);
  });
  it("Phone numbers heading can be moved up/down", () => {
    expect(canReorderSection("phones")).toBe(true);
  });
  it("Lottery heading can be moved up/down", () => {
    expect(canReorderSection("lottery")).toBe(true);
  });
  it("AI heading moves up among home headings", () => {
    expect(canReorderSection("ask_ai")).toBe(true);
    expect(apply(moveSection(rows, "ask_ai", -1))).toEqual(["schedule", "estate", "travel", "route_news", "voice", "ask_ai", "shopping"]);
  });
  it("DEMU heading is shown in the app and moves up/down", () => {
    const withDemu = [...rows, { id: "demu", key: "demu", sort_order: 5 }];
    expect(isAppSection("demu")).toBe(true);
    const moved = moveSection(withDemu, "demu", 1);
    const map = new Map(moved.map((u) => [u.id, u.sort_order]));
    expect(orderedSections(withDemu.map((r) => ({ ...r, sort_order: map.get(r.id) ?? r.sort_order }))).map((r) => r.key).slice(0, 3)).toEqual(["schedule", "estate", "demu"]);
  });
});

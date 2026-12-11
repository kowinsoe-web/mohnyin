import { describe, expect, it } from "vitest";
import { notificationShowingKey, scheduleFromMyanmar, toMyanmarParts, unreadBellNotifications } from "./notification-rules";

const now = Date.parse("2026-11-07T16:25:00Z");
const row = { id: "bell-news", is_visible: true, send_at: "2026-11-07T16:00:00Z" };
// 7:00–8:00 Myanmar time daily from 11 Nov 2026
const daily = { id: "morning", is_visible: true, repeat_daily: true, ...scheduleFromMyanmar("2026-11-11", "07:00", "08:00")! };
const mm = (s: string) => Date.parse(`${s}+06:30`);

describe("bell notifications", () => {
  it("shows an unread notification", () => expect(unreadBellNotifications([row], [], now).map((r) => r.id)).toEqual(["bell-news"]));
  it("removes a notification after viewing", () => expect(unreadBellNotifications([row], ["bell-news"], now)).toEqual([]));
  it("does not show hidden or future notifications", () => expect(unreadBellNotifications([{ ...row, is_visible: false }, { ...row, send_at: "2026-11-08T16:00:00Z" }], [], now)).toEqual([]));
  it("stops a one-time notification after its end time", () => {
    const r = { ...row, end_at: "2026-11-07T16:20:00Z" };
    expect(notificationShowingKey(r, now)).toBeNull();
  });
});

describe("daily 7–8 AM notification", () => {
  it("stores the Myanmar times", () => {
    expect(daily.send_at).toBe("2026-11-11T00:30:00.000Z");
    expect(daily.end_at).toBe("2026-11-11T01:30:00.000Z");
    expect(toMyanmarParts(daily.send_at)).toEqual({ date: "2026-11-11", time: "07:00" });
  });
  it("shows at 7:30 AM", () => expect(notificationShowingKey(daily, mm("2026-11-11T07:30:00"))).not.toBeNull());
  it("does not show at 6:59 AM or 8:01 AM", () => {
    expect(notificationShowingKey(daily, mm("2026-11-11T06:59:00"))).toBeNull();
    expect(notificationShowingKey(daily, mm("2026-11-11T08:01:00"))).toBeNull();
  });
  it("comes back the next morning even after it was viewed today", () => {
    const today = notificationShowingKey(daily, mm("2026-11-11T07:30:00"))!;
    expect(unreadBellNotifications([daily], [today], mm("2026-11-11T07:45:00"))).toEqual([]);
    expect(unreadBellNotifications([daily], [today], mm("2026-11-12T07:10:00")).map((r) => r.id)).toEqual(["morning"]);
  });
  it("does not show before its first day", () => expect(notificationShowingKey(daily, mm("2026-11-10T07:30:00"))).toBeNull());
  it("handles an overnight window (10 PM – 2 AM)", () => {
    const night = { id: "night", is_visible: true, repeat_daily: true, ...scheduleFromMyanmar("2026-11-11", "22:00", "02:00")! };
    const lateKey = notificationShowingKey(night, mm("2026-11-11T23:00:00"));
    expect(lateKey).not.toBeNull();
    expect(notificationShowingKey(night, mm("2026-11-12T01:30:00"))).toBe(lateKey);
    expect(notificationShowingKey(night, mm("2026-11-12T12:00:00"))).toBeNull();
  });
});

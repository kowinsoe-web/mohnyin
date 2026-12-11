import { describe, it, expect } from "vitest";
import { answerFromPhone, NO_LOCAL_ANSWER } from "./local-answer";
import type { AppBundle } from "./data";

const bundle: AppBundle = { stations: [], trains: [], posts: [], reports: [], notifications: [], audios: [], marquees: [], splash: [], sections: [], liveNotices: [], liveSettings: null, demu: [], noticeLetters: [], noticeVideos: [], fetchedAt: "2026-11-10T00:00:00Z", aiInfo: [
  { id: "1", category: "electricity", title: "မီးသတင်း", content: "ဟိုပင် မီးလာချိန် ၁၀ နာရီ", is_visible: true, updated_at: "2026-11-10" },
  { id: "2", category: "electricity", title: "မီးသတင်း", content: "ဖျောက်ထားသောသတင်း", is_visible: false, updated_at: "2026-11-10" },
] };

describe("phone-only answers", () => {
  it("answers from saved records without internet or keys", () => {
    expect(answerFromPhone("မီးသတင်း ဘာရှိလဲ", bundle)).toContain("ဟိုပင် မီးလာချိန် ၁၀ နာရီ");
  });
  it("does not answer from hidden Admin records", () => {
    expect(answerFromPhone("မီးသတင်း", bundle)).not.toContain("ဖျောက်ထားသောသတင်း");
  });
  it("never invents an answer with an empty phone cache", () => {
    expect(answerFromPhone("မီးသတင်း", null)).toBe(NO_LOCAL_ANSWER);
  });
  it("uses current edited/deleted cached knowledge", () => {
    expect(answerFromPhone("မီးသတင်း", { ...bundle, aiInfo: [] })).toBe(NO_LOCAL_ANSWER);
    expect(answerFromPhone("မီးသတင်း", { ...bundle, aiInfo: [{ ...bundle.aiInfo?.[0], id: "1", category: "electricity", title: "မီးသတင်း", is_visible: true, updated_at: "2026-11-10", content: "၁၂ နာရီ" }] })).toContain("၁၂ နာရီ");
  });
});
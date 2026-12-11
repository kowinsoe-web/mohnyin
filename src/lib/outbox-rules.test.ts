import { describe, expect, it } from "vitest";
import { classifySendError, runOutbox, type OutboxItem } from "./outbox-rules";

const item = (id: string, createdAt: string): OutboxItem => ({ id, kind: "voice_post", payload: {}, createdAt });

describe("offline upload queue", () => {
  it("keeps items when there is no internet", () => {
    expect(classifySendError(new TypeError("Failed to fetch"))).toBe("retry");
    expect(classifySendError({ message: "TypeError: Failed to fetch", code: "" })).toBe("retry");
  });
  it("treats an already-uploaded copy as done, not a duplicate", () => {
    expect(classifySendError({ code: "23505", message: "duplicate key value" })).toBe("done");
  });
  it("drops content the server rejects", () => {
    expect(classifySendError({ code: "23514", message: "check constraint" })).toBe("drop");
  });

  it("uploads oldest first and removes what was sent", async () => {
    const sent: string[] = [];
    const r = await runOutbox([item("b", "2026-01-02"), item("a", "2026-01-01")], async (i) => { sent.push(i.id); });
    expect(sent).toEqual(["a", "b"]);
    expect(r.removed).toEqual(["a", "b"]);
  });

  it("stops at the first connection failure and keeps the rest waiting", async () => {
    const r = await runOutbox([item("a", "1"), item("b", "2"), item("c", "3")], async (i) => {
      if (i.id === "b") throw new TypeError("Failed to fetch");
    });
    expect(r.removed).toEqual(["a"]);
    expect(r.stoppedEarly).toBe(true);
  });
});

/** Pure rules for the offline "waiting to upload" queue (Public Voice, Shopping, phone numbers, travel guide, real estate). */

export type OutboxKind =
  | "voice_post"
  | "voice_comment"
  | "voice_chat"
  | "voice_message"
  | "shopping_post"
  | "shopping_comment"
  | "shopping_chat"
  | "shopping_message"
  | "phone_contact"
  | "travel_post"
  | "travel_comment"
  | "estate_listing"
  | "estate_inquiry"
  | "bus_post"
  | "bus_comment"
  | "bus_chat"
  | "bus_message";

export type OutboxItem = {
  id: string;
  kind: OutboxKind;
  payload: Record<string, string | number | null>;
  file?: Blob;
  createdAt: string;
};

export type SendOutcome = "done" | "retry" | "drop";

/**
 * Decides what to do after an upload attempt failed:
 * - "done": the server already has it (a repeat of an earlier upload) → remove from queue
 * - "retry": no connection / server busy → keep it and try again later
 * - "drop": the server rejected the content → remove and tell the user
 */
export function classifySendError(err: unknown): SendOutcome {
  const e = (err ?? {}) as { code?: unknown; message?: unknown; status?: unknown; statusCode?: unknown; name?: unknown };
  const code = typeof e.code === "string" ? e.code : "";
  const message = typeof e.message === "string" ? e.message : String(err ?? "");
  const status = Number(e.status ?? e.statusCode ?? 0);
  if (code === "23505" || status === 409 || /duplicate key|already exists/i.test(message)) return "done";
  if (err instanceof TypeError || e.name === "TypeError") return "retry";
  if (/failed to fetch|network|load failed|timeout|offline|fetch failed|aborted/i.test(message)) return "retry";
  if (status === 429 || status >= 500) return "retry";
  if (code || (status >= 400 && status < 500)) return "drop";
  return "retry";
}

export type RunResult = { removed: string[]; dropped: { item: OutboxItem; reason: string }[]; stoppedEarly: boolean };

/**
 * Sends queued items oldest first. Stops at the first connection failure so
 * later items keep their order (a reply never arrives before its post).
 */
export async function runOutbox(
  items: OutboxItem[],
  send: (item: OutboxItem) => Promise<void>,
  classify: (err: unknown) => SendOutcome = classifySendError,
): Promise<RunResult> {
  const result: RunResult = { removed: [], dropped: [], stoppedEarly: false };
  const ordered = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const item of ordered) {
    try {
      await send(item);
      result.removed.push(item.id);
    } catch (err) {
      const outcome = classify(err);
      if (outcome === "done") result.removed.push(item.id);
      else if (outcome === "drop") {
        result.removed.push(item.id);
        result.dropped.push({ item, reason: err instanceof Error ? err.message : String((err as { message?: string })?.message ?? err) });
      } else {
        result.stoppedEarly = true;
        break;
      }
    }
  }
  return result;
}

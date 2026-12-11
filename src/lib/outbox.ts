/**
 * Offline "waiting to upload" queue for Public Voice and Shopping.
 * Items (and Shopping photos) are kept on the phone in IndexedDB and sent
 * automatically when the internet comes back.
 */
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { classifySendError, runOutbox, type OutboxItem, type OutboxKind } from "./outbox-rules";
import { commentVoice, publishVoice, sendVoiceMessage, startVoiceChat, validateVoice } from "./public-voice";
import {
  checkShoppingPhoto, commentShopping, publishShoppingBlob, sendShoppingMessage, shoppingPhotoPath, startShoppingChat,
} from "./shopping";
import { addPhoneContact } from "./phone-contacts";
import { validatePhoneContact } from "./phone-contacts-rules";
import { submitTravelComment, submitTravelPost } from "./travel";
import { EMPTY_TRAVEL_DRAFT, validateTravel, validTravelComment, type TravelDraft } from "./travel-rules";
import { submitEstateInquiry, submitEstateListing, type EstateDraft } from "./estate-mobile";
import { validateEstateInquiry, validateEstateSubmission } from "./estate-mobile-rules";
import { shoppingCommentSchema, shoppingValues, type ShoppingDraft } from "./shopping-rules";
import { commentBus, publishBus, sendBusMessage, startBusChat, validateBus, type BusDraft } from "./bus-lines";

export type { OutboxItem, OutboxKind };

const DB = "mohnyin-outbox";
const STORE = "items";
const CHANGE = "mohnyin-outbox-change";
const SENT = "mohnyin-outbox-sent";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}
export async function listOutbox(): Promise<OutboxItem[]> {
  if (typeof indexedDB === "undefined") return [];
  const rows = (await tx<OutboxItem[]>("readonly", (s) => s.getAll() as IDBRequest<OutboxItem[]>)) ?? [];
  return rows.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
async function putItem(item: OutboxItem) { await tx("readwrite", (s) => s.put(item)); }
async function removeItems(ids: string[]) {
  if (!ids.length) return;
  await tx("readwrite", (s) => { for (const id of ids) s.delete(id); });
}
function emit(name: string) { if (typeof window !== "undefined") window.dispatchEvent(new Event(name)); }

const s = (v: unknown) => (typeof v === "string" ? v : "");

async function send(item: OutboxItem) {
  const p = item.payload;
  switch (item.kind) {
    case "voice_post": await publishVoice({ title: s(p.title), name: s(p.name), body: s(p.body) }); return;
    case "voice_comment": await commentVoice(s(p.postId), s(p.name), s(p.body), p.parentId ? s(p.parentId) : null, item.id); return;
    case "voice_chat": await startVoiceChat(s(p.postId), s(p.name), s(p.body)); return;
    case "voice_message": await sendVoiceMessage(s(p.chatId), s(p.body)); return;
    case "shopping_post": {
      if (!item.file) throw Object.assign(new Error("ဓာတ်ပုံ မရှိပါ"), { code: "photo" });
      const draft: ShoppingDraft = { price: s(p.price), phone: s(p.phone), viber: s(p.viber), description: s(p.description) };
      await publishShoppingBlob(draft, item.file, s(p.type), s(p.path));
      return;
    }
    case "shopping_comment": await commentShopping(s(p.postId), s(p.name), s(p.body), p.parentId ? s(p.parentId) : null, item.id); return;
    case "shopping_chat": await startShoppingChat(s(p.postId), s(p.name), s(p.body)); return;
    case "shopping_message": await sendShoppingMessage(s(p.chatId), s(p.body)); return;
    case "phone_contact": await addPhoneContact({ name: s(p.name), phone: s(p.phone) }, item.id); return;
    case "travel_post": await submitTravelPost(travelDraft(p), item.id); return;
    case "travel_comment": await submitTravelComment(s(p.postId), s(p.name), s(p.body), p.parentId ? s(p.parentId) : null, item.id); return;
    case "estate_listing": await submitEstateListing(estateDraft(p), item.id); return;
    case "estate_inquiry": await submitEstateInquiry(s(p.listingId), s(p.body), s(p.name), item.id); return;
    case "bus_post": await publishBus(busDraft(p), item.id); return;
    case "bus_comment": await commentBus(s(p.postId), s(p.name), s(p.body), p.parentId ? s(p.parentId) : null, item.id); return;
    case "bus_chat": await startBusChat(s(p.postId), s(p.name), s(p.body)); return;
    case "bus_message": await sendBusMessage(s(p.chatId), s(p.body)); return;
  }
}

const travelDraft = (p: OutboxItem["payload"]): TravelDraft =>
  Object.fromEntries(Object.keys(EMPTY_TRAVEL_DRAFT).map((k) => [k, s(p[k])])) as TravelDraft;
const busDraft = (p: OutboxItem["payload"]): BusDraft =>
  ({ station: s(p.station), depart_time: s(p.depart_time), phone: s(p.phone), viber: s(p.viber), body: s(p.body) });
const estateDraft = (p: OutboxItem["payload"]): EstateDraft =>
  ({ property_type: s(p.property_type), phone: s(p.phone), viber: s(p.viber), location: s(p.location), description: s(p.description), guest_name: s(p.guest_name) });

function validate(kind: OutboxKind, p: OutboxItem["payload"]) {
  if (kind === "travel_post") {
    const d = travelDraft(p);
    const issue = validateTravel({ ...d, name: d.name.trim() || d.town });
    if (issue) throw new Error(issue);
    return;
  }
  if (kind === "travel_comment") { if (!validTravelComment(s(p.name), s(p.body))) throw new Error("အမည်နှင့် မှတ်ချက် စစ်ဆေးပါ။"); return; }
  if (kind === "estate_listing") { const issue = validateEstateSubmission(estateDraft(p)); if (issue) throw new Error(issue); return; }
  if (kind === "estate_inquiry") { if (!s(p.listingId) || !validateEstateInquiry(s(p.body))) throw new Error("မေးခွန်း ထည့်ပါ။"); return; }
  if (kind === "bus_post") { validateBus(busDraft(p)); return; }
  if (kind === "bus_comment" || kind === "bus_chat") { if (!s(p.name).trim() || !s(p.body).trim() || s(p.body).trim().length > 500) throw new Error("နာမည်နှင့် စာသား ထည့်ပါ။"); return; }
  if (kind === "voice_post") validateVoice({ title: s(p.title), name: s(p.name), body: s(p.body) });
  else if (kind === "shopping_post") shoppingValues({ price: s(p.price), phone: s(p.phone), viber: s(p.viber), description: s(p.description) });
  else if (kind === "phone_contact") validatePhoneContact({ name: s(p.name), phone: s(p.phone) });
  else if (kind === "shopping_comment" || kind === "shopping_chat") shoppingCommentSchema.parse({ name: s(p.name), body: s(p.body) });
  else if (!s(p.body).trim() || ((kind === "voice_comment" || kind === "voice_chat") && !s(p.name).trim())) throw new Error("စာသား ထည့်ပါ။");
}

/**
 * Sends now when online; otherwise (or when the connection drops mid-way)
 * keeps it on the phone and uploads later. Returns "queued" when waiting.
 */
export async function submitOrQueue(kind: OutboxKind, payload: OutboxItem["payload"], file?: File): Promise<"sent" | "queued"> {
  validate(kind, payload);
  const item: OutboxItem = { id: crypto.randomUUID(), kind, payload: { ...payload }, createdAt: new Date().toISOString() };
  if (kind === "shopping_post") {
    if (!file) throw new Error("ဓာတ်ပုံ ထည့်ပါ။");
    await checkShoppingPhoto(file);
    item.file = file;
    item.payload.type = file.type;
    item.payload.path = shoppingPhotoPath(file.type);
  }
  // Keep the order: if older items are still waiting, this one waits behind them.
  const waiting = await listOutbox().catch(() => []);
  if (navigator.onLine && !waiting.length) {
    try {
      await send(item);
      emit(SENT);
      return "sent";
    } catch (err) {
      const outcome = classifySendError(err);
      if (outcome === "done") { emit(SENT); return "sent"; }
      if (outcome === "drop") throw err;
    }
  }
  await putItem(item);
  emit(CHANGE);
  void flushOutbox();
  return "queued";
}

let flushing: Promise<void> | null = null;
export function flushOutbox(): Promise<void> {
  if (typeof window === "undefined" || !navigator.onLine) return Promise.resolve();
  if (flushing) return flushing;
  const run = async () => {
    const items = await listOutbox();
    if (!items.length) return;
    const result = await runOutbox(items, send);
    await removeItems(result.removed);
    if (result.removed.length) { emit(CHANGE); emit(SENT); }
    const sentCount = result.removed.length - result.dropped.length;
    if (sentCount > 0) toast.success(`အင်တာနက်ရလို့ စောင့်ထားတဲ့ ${sentCount} ခု တင်ပြီးပါပြီ။`);
    for (const d of result.dropped) toast.error(`တင်မရသော စာ ၁ ခု ရှိပါသည် — ${d.reason}`);
  };
  const locks = (navigator as Navigator & { locks?: { request: (n: string, f: () => Promise<void>) => Promise<void> } }).locks;
  flushing = (locks ? locks.request("mohnyin-outbox", run) : run())
    .catch(() => undefined)
    .finally(() => { flushing = null; });
  return flushing;
}

/** Mounted once for the whole app: uploads waiting items whenever internet is available. */
export function useOutboxSync() {
  useEffect(() => {
    const tick = () => void flushOutbox();
    tick();
    const timer = window.setInterval(tick, 20_000);
    const onVisible = () => { if (document.visibilityState === "visible") tick(); };
    window.addEventListener("online", tick);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
}

/** Items of the given kinds still waiting to upload (for "waiting" badges). */
export function useOutbox(kinds: OutboxKind[]) {
  const key = kinds.join(",");
  const [items, setItems] = useState<OutboxItem[]>([]);
  const load = useCallback(() => {
    const wanted = new Set(key.split(","));
    listOutbox().then((rows) => setItems(rows.filter((r) => wanted.has(r.kind)))).catch(() => undefined);
  }, [key]);
  useEffect(() => {
    load();
    window.addEventListener(CHANGE, load);
    return () => window.removeEventListener(CHANGE, load);
  }, [load]);
  return items;
}

/** Calls `fn` after waiting items were uploaded, so lists show the server copy. */
export function useOnOutboxSent(fn: () => void) {
  useEffect(() => {
    window.addEventListener(SENT, fn);
    return () => window.removeEventListener(SENT, fn);
  }, [fn]);
}

export const QUEUED_MESSAGE = "အင်တာနက် မရှိပါ။ ဖုန်းထဲ သိမ်းထားပြီး အင်တာနက်ရရင် အလိုအလျောက် တင်ပါမည်။";

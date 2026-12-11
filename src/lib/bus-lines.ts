import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { readCache, writeCache } from "@/lib/offline";

export type BusPost = Database["public"]["Tables"]["bus_posts"]["Row"];
export type BusComment = Database["public"]["Tables"]["bus_comments"]["Row"];
export type BusChat = { id: string; post_id: string; name: string; station: string; depart_time: string; role: "owner" | "guest" | "admin"; messages: { id: string; sender: string; body: string; created_at: string }[] };
export type BusHistory = { own_ids: string[]; chats: BusChat[] };
export type BusDraft = { station: string; depart_time: string; phone: string; viber: string; body: string };

export const BUS_MAX = 500;
export const EMPTY_BUS: BusDraft = { station: "", depart_time: "", phone: "", viber: "", body: "" };
export const busLength = (s: string) => Array.from(s).length;
const MM_DIGITS = "၀၁၂၃၄၅၆၇၈၉";
/** Myanmar digits → Latin so phone/Viber links always dial. */
export const latinDigits = (s: string) => s.replace(/[၀-၉]/g, (d) => String(MM_DIGITS.indexOf(d)));

/** Shared rules for a bus line post: accepts body-only freeform text while keeping DB fields valid. */
export function validateBus(d: BusDraft): BusDraft {
  const body = d.body.trim();
  if (!body || busLength(body) > BUS_MAX) {
    throw new Error("စာသား ထည့်ပါ (စာလုံး ၅၀၀ အထိ)။");
  }

  // Use first line as title/station if station is not explicitly provided
  const firstLine = body.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? "ယာဉ်လိုင်း";
  const autoTitle = Array.from(firstLine).slice(0, 80).join("");

  const station = d.station.trim() || autoTitle;
  const depart_time = d.depart_time.trim() || "-";
  const phone = latinDigits(d.phone.trim()) || "00000";
  const viber = latinDigits(d.viber.trim());

  return { station, depart_time, phone, viber, body };
}

function receipt() {
  let token = readCache<string>("bus-private-receipt");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join("");
    writeCache("bus-private-receipt", token);
  }
  return token;
}

export async function fetchBusPosts(): Promise<BusPost[]> {
  const { data, error } = await supabase.from("bus_posts").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export async function publishBus(d: BusDraft, id?: string) {
  const v = validateBus(d);
  const { error } = await supabase.rpc("bus_publish", { p_token: receipt(), p_id: id ?? crypto.randomUUID(), p_station: v.station, p_depart_time: v.depart_time, p_phone: v.phone, p_viber: v.viber, p_body: v.body });
  if (error) throw error;
}
export async function updateBus(id: string, d: BusDraft) {
  const v = validateBus(d);
  const { error } = await supabase.from("bus_posts").update(v).eq("id", id);
  if (error) throw error;
}
export async function deleteBus(id: string) {
  const { error } = await supabase.from("bus_posts").delete().eq("id", id);
  if (error) throw error;
}
export async function fetchBusComments(postId: string): Promise<BusComment[]> {
  const { data, error } = await supabase.from("bus_comments").select("*").eq("post_id", postId).order("created_at");
  if (error) throw error;
  return data;
}
export async function commentBus(postId: string, name: string, body: string, parentId: string | null, id?: string) {
  const { error } = await supabase.from("bus_comments").insert({ post_id: postId, name: name.trim(), body: body.trim(), parent_id: parentId, ...(id ? { id } : {}) });
  if (error) throw error;
}
export async function deleteBusComment(id: string) {
  const { error } = await supabase.from("bus_comments").delete().eq("id", id);
  if (error) throw error;
}
export async function fetchBusHistory(): Promise<BusHistory> {
  const { data, error } = await supabase.rpc("bus_history", { p_token: receipt() });
  if (error) throw error;
  return data as unknown as BusHistory;
}
export async function startBusChat(postId: string, name: string, body: string) {
  const { error } = await supabase.rpc("bus_start_chat", { p_token: receipt(), p_post: postId, p_name: name.trim(), p_body: body.trim() });
  if (error) throw error;
}
export async function sendBusMessage(chatId: string, body: string) {
  const { error } = await supabase.rpc("bus_send_message", { p_token: receipt(), p_chat: chatId, p_body: body.trim() });
  if (error) throw error;
}

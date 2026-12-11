import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { readCache, writeCache } from "@/lib/offline";

export type VoicePost = Database["public"]["Tables"]["voice_posts"]["Row"];
export type VoiceComment = Database["public"]["Tables"]["voice_comments"]["Row"];
export type VoiceChat = { id: string; post_id: string; name: string; title: string; author: string; role: "author" | "guest" | "admin"; messages: { id: string; sender: string; body: string; created_at: string }[] };
export type VoiceHistory = { own_ids: string[]; chats: VoiceChat[] };

export const VOICE_MAX = 20000;
export const VOICE_SETTING_KEY = "public_voice_visible";
export const voiceLength = (s: string) => Array.from(s).length;

export function validateVoice(d: { title?: string; name?: string; body: string }) {
  const body = d.body.trim();
  if (!body || voiceLength(body) > VOICE_MAX) {
    throw new Error("စာသား ထည့်ပါ (စာလုံး ၂၀,၀၀၀ အထိ)။");
  }

  // Use first line as title if title is not explicitly provided
  const firstLine = body.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? "ပြည်သူ့အသံ";
  const autoTitle = Array.from(firstLine).slice(0, 80).join("");

  const title = (d.title ?? "").trim() || autoTitle;
  const name = (d.name ?? "").trim() || "ပြည်သူ";
  return { title, name, body };
}

function receipt() {
  let token = readCache<string>("voice-private-receipt");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) => n.toString(16).padStart(2, "0")).join("");
    writeCache("voice-private-receipt", token);
  }
  return token;
}

export async function fetchVoiceVisible(): Promise<boolean> {
  const { data, error } = await supabase.from("app_settings").select("value").eq("key", VOICE_SETTING_KEY).maybeSingle();
  if (error) throw error;
  return data ? data.value === true : true;
}
export async function setVoiceVisible(visible: boolean) {
  const { error } = await supabase.from("app_settings").upsert({ key: VOICE_SETTING_KEY, value: visible });
  if (error) throw error;
}
export async function fetchVoicePosts(): Promise<VoicePost[]> {
  const { data, error } = await supabase.from("voice_posts").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export async function publishVoice(d: { title?: string; name?: string; body: string }) {
  const v = validateVoice(d);
  const { error } = await supabase.rpc("voice_publish", { p_token: receipt(), p_title: v.title, p_name: v.name, p_body: v.body });
  if (error) throw error;
}
export async function updateVoice(id: string, d: { title?: string; name?: string; body: string }) {
  const v = validateVoice(d);
  const { error } = await supabase.from("voice_posts").update(v).eq("id", id);
  if (error) throw error;
}
export async function deleteVoice(id: string) {
  const { error } = await supabase.from("voice_posts").delete().eq("id", id);
  if (error) throw error;
}
export async function fetchVoiceComments(postId: string): Promise<VoiceComment[]> {
  const { data, error } = await supabase.from("voice_comments").select("*").eq("post_id", postId).order("created_at");
  if (error) throw error;
  return data;
}
export async function commentVoice(postId: string, name: string, body: string, parentId: string | null, id?: string) {
  const { error } = await supabase.from("voice_comments").insert({ post_id: postId, name: name.trim(), body: body.trim(), parent_id: parentId, ...(id ? { id } : {}) });
  if (error) throw error;
}
export async function fetchVoiceHistory(): Promise<VoiceHistory> {
  const { data, error } = await supabase.rpc("voice_history", { p_token: receipt() });
  if (error) throw error;
  return data as unknown as VoiceHistory;
}
export async function startVoiceChat(postId: string, name: string, body: string) {
  const { error } = await supabase.rpc("voice_start_chat", { p_token: receipt(), p_post: postId, p_name: name.trim(), p_body: body.trim() });
  if (error) throw error;
}
export async function sendVoiceMessage(chatId: string, body: string) {
  const { error } = await supabase.rpc("voice_send_message", { p_token: receipt(), p_chat: chatId, p_body: body.trim() });
  if (error) throw error;
}

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { readCache, writeCache } from "@/lib/offline";
import { shoppingValues, shoppingCommentSchema, validateShoppingPhoto, type ShoppingDraft } from "./shopping-rules";

export type ShoppingPost = Database["public"]["Tables"]["shopping_posts"]["Row"] & { image_url?: string };
export type ShoppingComment = Database["public"]["Tables"]["shopping_comments"]["Row"];
export type ShoppingChat = { id: string; post_id: string; name: string; description: string; role: "seller" | "buyer" | "admin"; messages: { id: string; sender: string; body: string; created_at: string }[] };
export type ShoppingHistory = { own_posts: ShoppingPost[]; chats: ShoppingChat[] };
function receipt() {
  let token = readCache<string>("shopping-private-receipt");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    token = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, "0")).join("");
    writeCache("shopping-private-receipt", token);
    if (readCache("shopping-private-receipt") !== token) throw new Error("ဖုန်းတွင် မှတ်တမ်းသိမ်းခွင့် လိုအပ်ပါသည်။");
  }
  return token;
}
export async function shoppingPhotos(rows: ShoppingPost[]): Promise<ShoppingPost[]> {
  if (!rows.length) return [];
  const { data, error } = await supabase.storage.from("shopping-photos").createSignedUrls(rows.map(r => r.image_path), 3600);
  if (error) throw error;
  return rows.map(r => ({ ...r, image_url: data?.find(url => url.path === r.image_path)?.signedUrl ?? undefined }));
}
export async function fetchShoppingPosts() {
  const { data, error } = await supabase.from("shopping_posts").select("*").order("created_at", { ascending: false });
  if (error) throw error;
  return shoppingPhotos(data ?? []);
}
export async function fetchShoppingHistory(): Promise<ShoppingHistory> {
  const { data, error } = await supabase.rpc("shopping_history", { p_token: receipt() });
  if (error) throw error;
  const history = data as unknown as ShoppingHistory;
  return { ...history, own_posts: await shoppingPhotos(history.own_posts) };
}
export function shoppingPhotoPath(type: string) {
  const extension = type === "image/jpeg" ? "jpg" : type === "image/png" ? "png" : "webp";
  return `${crypto.randomUUID()}.${extension}`;
}
/** Checks the photo can be opened (works without internet). */
export async function checkShoppingPhoto(file: Blob & { type: string; size: number }) {
  validateShoppingPhoto(file);
  // Decode the image before upload; reject files with an image MIME but invalid contents.
  const bitmap = await createImageBitmap(file); bitmap.close();
}
/** Uploads a photo + post. Safe to repeat: an already-uploaded photo is reused. */
export async function publishShoppingBlob(draft: ShoppingDraft, file: Blob, type: string, path: string) {
  const values = shoppingValues(draft);
  const token = receipt();
  const { error: uploadError } = await supabase.storage.from("shopping-photos").upload(path, file, { contentType: type, upsert: false });
  if (uploadError && !/exists|duplicate/i.test(uploadError.message)) throw uploadError;
  const { data, error } = await supabase.rpc("shopping_publish", { p_token: token, p_image_path: path, p_price: values.price, p_phone: values.phone, p_viber: values.viber, p_description: values.description });
  if (error) throw error;
  return data;
}
export async function publishShopping(draft: ShoppingDraft, file: File) {
  shoppingValues(draft); await checkShoppingPhoto(file);
  return publishShoppingBlob(draft, file, file.type, shoppingPhotoPath(file.type));
}
export async function updateShopping(id: string, draft: ShoppingDraft, file?: File | null) {
  const values = shoppingValues(draft);
  let image_path: string | undefined;
  if (file) {
    validateShoppingPhoto(file); const bitmap = await createImageBitmap(file); bitmap.close();
    image_path = `${crypto.randomUUID()}.${file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp"}`;
    const { error } = await supabase.storage.from("shopping-photos").upload(image_path, file, { contentType: file.type }); if (error) throw error;
  }
  const { data, error } = await supabase.from("shopping_posts").update({ ...values, ...(image_path ? { image_path } : {}) }).eq("id", id).select("id").single();
  if (error || !data) throw error ?? new Error("ပြင်ခွင့်မရှိပါ။");
}
export async function deleteShopping(post: ShoppingPost) {
  const { data, error } = await supabase.from("shopping_posts").delete().eq("id", post.id).select("id").single();
  if (error || !data) throw error ?? new Error("ဖျက်ခွင့်မရှိပါ။");
  await supabase.storage.from("shopping-photos").remove([post.image_path]);
}
export async function fetchShoppingComments(postId: string) {
  const { data, error } = await supabase.from("shopping_comments").select("*").eq("post_id", postId).order("created_at");
  if (error) throw error; return data ?? [];
}
export async function commentShopping(postId: string, name: string, body: string, parentId: string | null, id?: string) {
  const values = shoppingCommentSchema.parse({ name, body });
  const { error } = await supabase.from("shopping_comments").insert({ ...values, post_id: postId, parent_id: parentId, ...(id ? { id } : {}) }); if (error) throw error;
}
export async function startShoppingChat(postId: string, name: string, body: string) {
  const values = shoppingCommentSchema.parse({ name, body });
  const { data, error } = await supabase.rpc("shopping_start_chat", { p_token: receipt(), p_post: postId, p_name: values.name, p_body: values.body }); if (error) throw error; return data;
}
export async function sendShoppingMessage(chatId: string, body: string) {
  const values = shoppingCommentSchema.parse({ name: "message", body });
  const { error } = await supabase.rpc("shopping_send_message", { p_token: receipt(), p_chat: chatId, p_body: values.body }); if (error) throw error;
}
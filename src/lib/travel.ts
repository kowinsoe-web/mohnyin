import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { readCache, writeCache } from "@/lib/offline";
import { facebookLink, mergeTravelCache, normalizeTravelDraft, validateTravel, validTravelComment, type TravelDraft } from "@/lib/travel-rules";

export type TravelPost = Database["public"]["Tables"]["travel_posts"]["Row"];
export type TravelComment = Database["public"]["Tables"]["travel_comments"]["Row"];

export async function fetchTravelPosts(admin = false) {
  let query = supabase.from("travel_posts").select("*").order("created_at", { ascending: false });
  if (!admin) query = query.eq("is_visible", true);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function fetchTravelComments(postId: string) {
  const { data, error } = await supabase.from("travel_comments").select("*").eq("post_id", postId).order("created_at");
  if (error) throw error;
  writeCache(`travel-comments-history:${postId}`, mergeTravelCache(readCache<TravelComment[]>(`travel-comments-history:${postId}`) ?? [], data));
  return data;
}

export async function submitTravelPost(input: TravelDraft, id?: string) {
  const issue = validateTravel(input);
  if (issue) throw new Error(issue);
  const draft = normalizeTravelDraft(input);
  const fields = Object.fromEntries(Object.keys(EMPTY_FIELDS).map(key => [key, draft[key as keyof TravelDraft].trim()])) as TravelDraft;
  fields.facebook_url = facebookLink(draft.facebook_url) ?? "";
  const { data, error } = await supabase.from("travel_posts").insert({ ...fields, ...(id ? { id } : {}) } as Database["public"]["Tables"]["travel_posts"]["Insert"]).select().single();
  if (error) throw error;
  return data;
}

export async function updateTravelPost(id: string, input: TravelDraft) {
  const issue = validateTravel(input);
  if (issue) throw new Error(issue);
  const draft = normalizeTravelDraft(input);
  const fields = Object.fromEntries(Object.keys(EMPTY_FIELDS).map(key => [key, draft[key as keyof TravelDraft].trim()])) as TravelDraft;
  fields.facebook_url = facebookLink(draft.facebook_url) ?? "";
  const { data, error } = await supabase.from("travel_posts").update(fields).eq("id", id).select().single();
  if (error) throw error;
  return data;
}

const EMPTY_FIELDS = { town: "", name: "", category: "", description: "", phone: "", viber: "", facebook_url: "" };

export async function submitTravelComment(postId: string, name: string, body: string, parentId: string | null, id?: string) {
  if (!validTravelComment(name, body)) throw new Error("အမည်နှင့် မှတ်ချက် စစ်ဆေးပါ။");
  const { error } = await supabase.from("travel_comments").insert({ ...(id ? { id } : {}), post_id: postId, name: name.trim(), body: body.trim(), parent_id: parentId });
  if (error) throw error;
}

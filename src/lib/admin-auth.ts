import { supabase } from "@/integrations/supabase/client";

export const ADMIN_USERNAME = "Apk@com";
export const RESERVED_EMAILS = ["apk_at_com@mohnyin-express.app", "winsoebagan@gmail.com", "winsoebagan11@gmail.com"];

export function usernameToEmail(username: string): string {
  const raw = username.trim().toLowerCase();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(raw)) return raw;
  return `${username.trim().toLowerCase().replace(/@/g, "_at_")}@mohnyin-express.app`;
}

export async function adminSignIn(username: string, password: string): Promise<string | null> {
  const email = usernameToEmail(username);

  let result = await supabase.auth.signInWithPassword({ email, password });

  if (result.error && RESERVED_EMAILS.includes(email)) {
    // First ever sign-in: create the reserved admin account, then retry.
    const signUp = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/admin` },
    });
    if (!signUp.error && !signUp.data.session) {
      return "အတည်ပြုအီးမေးလ် ပို့ပြီးပါပြီ။ Gmail ထဲရှိ လင့်ခ်ကို နှိပ်ပြီးမှ ပြန်ဝင်ပါ။";
    }
    if (!signUp.error) {
      result = await supabase.auth.signInWithPassword({ email, password });
    }
  }

  if (result.error && /confirm/i.test(result.error.message)) {
    return "အီးမေးလ်ထဲရှိ အတည်ပြုလင့်ခ်ကို နှိပ်ပြီးမှ ပြန်ဝင်ပါ။";
  }
  if (result.error) return "အသုံးပြုသူအမည် သို့မဟုတ် စကားဝှက် မှားနေပါသည်။";

  const { data } = await supabase.from("user_roles").select("role").eq("role", "admin").maybeSingle();
  if (!data) {
    await supabase.auth.signOut();
    return "ဤအကောင့်တွင် Admin ခွင့်ပြုချက် မရှိပါ။";
  }
  return null;
}

export async function isAdminSession(): Promise<boolean> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;
  const { data } = await supabase.from("user_roles").select("role").eq("role", "admin").maybeSingle();
  return Boolean(data);
}

export async function adminSignOut() {
  await supabase.auth.signOut();
}

const MIME_BY_EXT: Record<string, string> = {
  mp3: "audio/mpeg", mpeg: "audio/mpeg", mpga: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", aac: "audio/aac",
  ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg", amr: "audio/amr", "3gp": "audio/3gpp", flac: "audio/flac",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4",
};

/** Uploads to the private media bucket and returns a long-lived signed URL. */
export async function uploadMedia(file: File, folder: string): Promise<string> {
  const ext = (file.name.includes(".") ? file.name.split(".").pop() : "")?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  // Some phones give no file type; label it from the name ending so it plays back correctly.
  const contentType = file.type || MIME_BY_EXT[ext] || "application/octet-stream";
  const { error } = await supabase.storage.from("media").upload(path, file, { upsert: true, contentType });
  if (error) throw new Error(error.message);
  const { data, error: signErr } = await supabase.storage
    .from("media")
    .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
  if (signErr || !data) throw new Error(signErr?.message ?? "URL မရရှိပါ");
  return data.signedUrl;
}

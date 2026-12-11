import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { sortContacts, validatePhoneContact } from "./phone-contacts-rules";

export type PhoneContact = Database["public"]["Tables"]["phone_contacts"]["Row"];

export async function fetchPhoneContacts(): Promise<PhoneContact[]> {
  const { data, error } = await supabase.from("phone_contacts").select("*").order("created_at");
  if (error) throw error;
  return sortContacts(data);
}

/** `id` is generated on the phone so an offline retry can never save the same number twice. */
export async function addPhoneContact(d: { name: string; phone: string }, id: string) {
  const v = validatePhoneContact(d);
  const { error } = await supabase.from("phone_contacts").insert({ id, ...v });
  if (error) throw error;
}

export async function updatePhoneContact(id: string, d: { name: string; phone: string }) {
  const v = validatePhoneContact(d);
  const { error } = await supabase.from("phone_contacts").update(v).eq("id", id);
  if (error) throw error;
}

export async function deletePhoneContact(id: string) {
  const { error } = await supabase.from("phone_contacts").delete().eq("id", id);
  if (error) throw error;
}

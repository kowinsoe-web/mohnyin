import { supabase } from "@/integrations/supabase/client";
import { validateLotteryText } from "./lottery-rules";

export type LotteryResult = { content: string; updated_at: string | null };

export async function fetchLottery(): Promise<LotteryResult> {
  const { data, error } = await supabase.from("lottery_results").select("content, updated_at").eq("id", "main").maybeSingle();
  if (error) throw error;
  return { content: data?.content ?? "", updated_at: data?.updated_at ?? null };
}

/** Admin only (enforced by the database). */
export async function saveLottery(content: string) {
  validateLotteryText(content);
  const { error } = await supabase
    .from("lottery_results")
    .upsert({ id: "main", content, updated_at: new Date().toISOString() });
  if (error) throw error;
}

/** Admin only (enforced by the database). */
export async function deleteLottery() {
  const { error } = await supabase.from("lottery_results").delete().eq("id", "main");
  if (error) throw error;
}

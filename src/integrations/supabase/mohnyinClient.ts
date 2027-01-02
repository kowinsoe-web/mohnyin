import { createClient } from "@supabase/supabase-js";

const MOHNYIN_SUPABASE_URL = "https://wpcmxmftnsweyrjiniow.supabase.co";
const MOHNYIN_SUPABASE_ANON_KEY = "sb_publishable_RfItiTHCvdzJJDCqNf5V1w_NNydASNj

";

export const mohnyinSupabase = createClient(
  MOHNYIN_SUPABASE_URL,
  MOHNYIN_SUPABASE_ANON_KEY,
  {
    auth: {
      storageKey: "mohnyin-supabase-auth",
      persistSession: true,
      autoRefreshToken: true,
    },
  },
);

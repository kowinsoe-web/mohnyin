import { createFileRoute } from "@tanstack/react-router";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// Retired remote AI endpoint: never reads a key, calls a provider or writes a question.
export const Route = createFileRoute("/api/public/auto-answer")({
  server: { handlers: {
    OPTIONS: async () => new Response(null, { status: 204, headers: CORS }),
    POST: async () => Response.json({ disabled: true, error: "AI key ဖြင့် ဖြေကြားခြင်း ရပ်ထားပါသည်။ AI မေးရန်တွင် ဖုန်းထဲသိမ်းထားသော အချက်အလက်များမှ အဖြေရှာနိုင်ပါသည်။" }, { status: 410, headers: CORS }),
  } },
});

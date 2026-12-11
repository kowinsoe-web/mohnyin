import { beforeEach, describe, expect, it, vi } from "vitest";

const { from, order } = vi.hoisted(() => ({ from: vi.fn(), order: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
import { fetchRouteNews } from "./data";

describe("route news reads", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    from.mockReturnValue({ select: () => ({ order: () => ({ order }) }) });
  });

  it("returns a published route-news record for the app", async () => {
    const row = { id: "route-news-test", body: "ရထားလမ်း ပြန်ဖွင့်ပါပြီ။", is_visible: true, sort_order: 0, style: "static" };
    order.mockResolvedValue({ data: [row], error: null });
    expect(await fetchRouteNews()).toEqual([row]);
    expect(from).toHaveBeenCalledWith("route_news");
  });

  it("does not disguise denied reads as no news", async () => {
    order.mockResolvedValue({ data: null, error: { message: "permission denied for table route_news" } });
    await expect(fetchRouteNews()).rejects.toThrow("permission denied for table route_news");
  });
});
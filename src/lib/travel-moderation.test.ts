import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ update: vi.fn(), eq: vi.fn(), select: vi.fn(), single: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: mocks.from } }));
import { updateTravelPost } from "./travel";
const draft = { town: "မြစ်ကြီးနား", name: " Guest Hotel ", category: " Hotel ", description: " New advertisement ", phone: "09123456789", viber: "", facebook_url: "" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockReturnValue({ update: mocks.update });
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.eq.mockReturnValue({ select: mocks.select });
  mocks.select.mockReturnValue({ single: mocks.single });
});
describe("Admin travel advertisement editing", () => {
  it("updates only the selected advertisement with validated fields, preserving visibility", async () => {
    mocks.single.mockResolvedValue({ data: { id: "guest-ad", ...draft }, error: null });
    await updateTravelPost("guest-ad", { ...draft, is_visible: true, id: "other" } as typeof draft);
    expect(mocks.eq).toHaveBeenCalledWith("id", "guest-ad");
    expect(mocks.update).toHaveBeenCalledWith({ town: "မြစ်ကြီးနား", name: "Guest Hotel", category: "Hotel", description: "New advertisement", phone: "09123456789", viber: "", facebook_url: "" });
  });
  it("does not report success when Admin editing is denied", async () => {
    mocks.single.mockResolvedValue({ data: null, error: new Error("denied") });
    await expect(updateTravelPost("guest-ad", draft)).rejects.toThrow("denied");
  });
});
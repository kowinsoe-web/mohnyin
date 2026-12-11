import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { RESERVED_EMAILS, usernameToEmail } from "./admin-auth";

describe("admin accounts", () => {
  it("lets Winsoebagan11@gmail.com create the Admin account on first sign-in", () => {
    expect(RESERVED_EMAILS).toContain(usernameToEmail("Winsoebagan11@gmail.com"));
  });
});

describe("admin sign-in names", () => {
  it("uses a real email address as typed", () => {
    expect(usernameToEmail("Winsoebagan@gmail.com")).toBe("winsoebagan@gmail.com");
  });
  it("keeps the old Apk@com username working", () => {
    expect(usernameToEmail("Apk@com")).toBe("apk_at_com@mohnyin-express.app");
  });
});

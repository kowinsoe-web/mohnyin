import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getStaticRouter } from "@/static-router";

const packageJson = JSON.parse(readFileSync("package.json", "utf8"));

describe("Capacitor build commands", () => {
  it("provides a static Vite build for the Android app", () => {
    expect(packageJson.scripts["build:static"]).toBe("vite build --config vite.static.config.ts");
  });

  it("retains a separate hosted TanStack build", () => {
    expect(packageJson.scripts["build:web"]).toBe("vite build --config vite.config.ts");
  });

  it("keeps all four app pages but excludes hosted API handlers", () => {
    const router = getStaticRouter();
    expect(router.matchRoutes("/").at(-1)?.routeId).toBe("/");
    expect(router.matchRoutes("/admin").at(-1)?.routeId).toBe("/admin");
    expect(router.matchRoutes("/shopping").at(-1)?.routeId).toBe("/shopping");
    expect(router.matchRoutes("/public-voice").at(-1)?.routeId).toBe("/public-voice");
    expect(router.matchRoutes("/phones").at(-1)?.routeId).toBe("/phones");
    expect(router.matchRoutes("/lottery").at(-1)?.routeId).toBe("/lottery");
    expect(Object.keys(router.routesById)).not.toContain("/api/public/ask");
    expect(Object.keys(router.routesById)).not.toContain("/api/public/auto-answer");
  });
});
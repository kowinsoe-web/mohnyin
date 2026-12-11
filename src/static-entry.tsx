/**
 * Pure client-side entry used only by the static Capacitor build
 * (`npm run build:static`). The SSR/dev app keeps using TanStack Start.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { HeadContent, RouterProvider } from "@tanstack/react-router";

import "./styles.css";
import { getStaticRouter } from "./static-router";

// Hash history so the bundle works from file:// inside Capacitor.
const router = getStaticRouter();
const root = document.getElementById("root");
if (!root) throw new Error("Static app root element is missing");

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} InnerWrap={({ children }) => <><HeadContent />{children}</>} />
  </StrictMode>,
);

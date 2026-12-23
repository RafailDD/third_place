import type { APIRoute } from "astro";
import { serviceWorkerSource } from "../lib/pwa";

const version = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const GET: APIRoute = () =>
  new Response(serviceWorkerSource(version), {
    headers: {
      "Content-Type": "text/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": import.meta.env.BASE_URL,
    },
  });

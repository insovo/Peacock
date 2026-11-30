import type { APIRoute } from "astro";

import { buildPeacockProjectFileJsonSchema } from "@peacock/shared/peacockProjectFile";

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(buildPeacockProjectFileJsonSchema(), null, 2)}\n`, {
    headers: { "Content-Type": "application/json" },
  });

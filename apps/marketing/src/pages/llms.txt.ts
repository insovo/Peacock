import type { APIRoute } from "astro";

import { absoluteUrl, SITE_TAGLINE } from "../lib/seo";
import { GITHUB_REPOSITORY_URL } from "../lib/site";

export const GET: APIRoute = () => {
  const body = `# Peacock

> ${SITE_TAGLINE}. Peacock runs Claude Code, Codex, Cursor, OpenCode, Grok, Antigravity, and other coding agents from one desktop, web, and mobile app.

Peacock is an independent project based on the MIT-licensed T3 Code source. It is not affiliated with or endorsed by T3 Tools, Inc.

- [Peacock](${absoluteUrl("/")})
${GITHUB_REPOSITORY_URL ? `- [Peacock source](${GITHUB_REPOSITORY_URL})\n` : ""}`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};

import { afterEach, expect, it, vi } from "vite-plus/test";

import { hasCloudPublicConfig, resolveCloudPublicConfig } from "./publicConfig";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it.each([
  { location: new URL("https://app.example.test") },
  { location: new URL("peacock://app"), desktopBridge: {} },
])("ignores injected Clerk and relay settings on $location", (window) => {
  vi.stubGlobal("window", window);
  vi.stubEnv("VITE_CLERK_PUBLISHABLE_KEY", `pk_live_${btoa("clerk.example.test$")}`);
  vi.stubEnv("VITE_CLERK_JWT_TEMPLATE", "t3-relay");
  vi.stubEnv("VITE_PEACOCK_RELAY_URL", "https://relay.example.test");

  expect(hasCloudPublicConfig()).toBe(false);
  expect(resolveCloudPublicConfig().relayUrl).toBeNull();
});

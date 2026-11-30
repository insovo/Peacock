import { afterEach, expect, it, vi } from "vite-plus/test";

// Keep config parsing independent of local env files and build credentials.
vi.mock("../../scripts/lib/public-config.ts", () => ({
  loadRepoEnv: () => ({
    APP_VARIANT: process.env.APP_VARIANT,
    EXPO_PUBLIC_HOSTED_APP_URL: process.env.EXPO_PUBLIC_HOSTED_APP_URL,
    PEACOCK_APPLE_TEAM_ID: process.env.PEACOCK_APPLE_TEAM_ID,
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
});

async function loadConfig(variant: string | undefined) {
  vi.resetModules();
  vi.stubEnv("APP_VARIANT", variant);
  return (await import("./app.config.ts")).default;
}

it.each(["prod", ""])("rejects APP_VARIANT=%j before selecting production IDs", async (value) => {
  await expect(loadConfig(value)).rejects.toThrow(
    "APP_VARIANT must be development, preview, or production.",
  );
});

it.each([
  [undefined, "com.peacock.app", "Peacock"],
  ["development", "com.peacock.app.dev", "Peacock Dev"],
  ["preview", "com.peacock.app.preview", "Peacock Preview"],
  ["production", "com.peacock.app", "Peacock"],
])(
  "uses Peacock identifiers and leaves hosted links unconfigured for APP_VARIANT=%j",
  async (value, identifier, name) => {
    vi.stubEnv("EXPO_PUBLIC_HOSTED_APP_URL", undefined);
    vi.stubEnv("PEACOCK_APPLE_TEAM_ID", undefined);
    const config = await loadConfig(value);
    expect(config.name).toBe(name);
    expect(config.slug).toBe("peacock");
    expect(config.updates?.enabled).toBe(false);
    expect(config.updates?.url).toBeUndefined();
    expect(config.extra?.eas).toBeUndefined();
    expect(config.ios?.bundleIdentifier).toBe(identifier);
    expect(config.android?.package).toBe(identifier);
    expect(config.ios?.appleTeamId).toBeUndefined();
    expect(config.ios?.associatedDomains).toBeUndefined();
    expect(config.android?.intentFilters).toBeUndefined();
  },
);

it("uses the configured host and Apple team for Peacock app links", async () => {
  vi.stubEnv("EXPO_PUBLIC_HOSTED_APP_URL", "https://peacock.example");
  vi.stubEnv("PEACOCK_APPLE_TEAM_ID", "EXAMPLE123");
  const config = await loadConfig("production");
  expect(config.ios?.appleTeamId).toBe("EXAMPLE123");
  expect(config.ios?.associatedDomains).toEqual(["applinks:peacock.example"]);
  expect(config.android?.intentFilters?.[0]?.data).toEqual([
    { scheme: "https", host: "peacock.example", pathPrefix: "/threads/" },
  ]);
});

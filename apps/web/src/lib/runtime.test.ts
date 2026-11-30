import { afterEach, expect, it, vi } from "@effect/vitest";
import { ManagedRelay } from "@peacock/client-runtime/relay";
import { withRelayClientTracing } from "@peacock/shared/relayTracing";
import * as Effect from "effect/Effect";

import "./runtime";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("does not use injected relay and trace endpoints", async () => {
  vi.resetModules();
  vi.stubEnv("VITE_PEACOCK_RELAY_URL", "https://relay.example.test");
  vi.stubEnv("VITE_RELAY_OTLP_TRACES_URL", "https://telemetry.example.test/v1/traces");
  vi.stubEnv("VITE_RELAY_OTLP_TRACES_DATASET", "relay-test");
  vi.stubEnv("VITE_RELAY_OTLP_TRACES_TOKEN", "test-token");
  const fetch = vi.fn<typeof globalThis.fetch>();
  vi.stubGlobal("fetch", fetch);
  const { runtime } = await import("./runtime");

  try {
    const result = await runtime.runPromise(
      Effect.gen(function* () {
        const relay = yield* ManagedRelay.ManagedRelayClient;
        return yield* relay.listEnvironments({ clerkToken: "test-token" }).pipe(Effect.result);
      }).pipe(Effect.withSpan("relay.test-operation"), withRelayClientTracing),
    );
    expect(result._tag).toBe("Failure");
  } finally {
    await runtime.dispose();
  }
  expect(fetch).not.toHaveBeenCalled();
});

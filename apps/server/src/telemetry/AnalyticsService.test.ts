import { assert, it } from "@effect/vitest";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";

import * as Analytics from "./AnalyticsService.ts";

it.effect("refuses to queue analytics even when enabled in the environment", () =>
  Effect.gen(function* () {
    const analytics = yield* Analytics.AnalyticsService;
    assert.isFalse(yield* analytics.record("server.boot.heartbeat", { threadCount: 1 }));
    assert.isFalse(yield* analytics.record("agent.feedback", {}, { anonymous: true }));
    yield* analytics.flush;
  }).pipe(
    Effect.provide(Analytics.layer),
    Effect.provideService(
      ConfigProvider.ConfigProvider,
      ConfigProvider.fromEnv({ env: { PEACOCK_TELEMETRY_ENABLED: "true" } }),
    ),
  ),
);

import { describe, expect, it } from "@effect/vitest";
import {
  AVAILABLE_CONNECTION_STATE,
  EnvironmentSupervisor,
  PrimaryConnectionTarget,
  type PreparedConnection,
} from "@peacock/client-runtime/connection";
import { ManagedRelay } from "@peacock/client-runtime/relay";
import type { RpcSession } from "@peacock/client-runtime/rpc";
import { EnvironmentId } from "@peacock/contracts";
import * as Effect from "effect/Effect";
import { HttpClient } from "effect/http";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as SubscriptionRef from "effect/SubscriptionRef";
import { vi } from "vite-plus/test";

import { MobileStorage } from "../../persistence/mobile-storage";
import {
  linkEnvironmentToCloudWithPreference,
  updateLinkedEnvironmentLiveActivityPreference,
} from "./linkEnvironment";

vi.mock("expo-secure-store", () => ({}));

const target = new PrimaryConnectionTarget({
  environmentId: EnvironmentId.make("env-1"),
  label: "Desktop",
  httpBaseUrl: "https://desktop.example.test/",
  wsBaseUrl: "wss://desktop.example.test/ws",
});

const makeSupervisor = Effect.fnUntraced(function* (prepared: Option.Option<PreparedConnection>) {
  return EnvironmentSupervisor.EnvironmentSupervisor.of({
    target,
    state: yield* SubscriptionRef.make(AVAILABLE_CONNECTION_STATE),
    session: yield* SubscriptionRef.make(Option.none<RpcSession>()),
    prepared: yield* SubscriptionRef.make(prepared),
    connect: Effect.void,
    disconnect: Effect.void,
    retryNow: Effect.void,
  });
});

const noNetwork = HttpClient.make(() => Effect.die("unexpected HTTP request"));

describe("mobile cloud link environment client", () => {
  it.effect("skips Live Activity updates when the environment has no prepared connection", () =>
    Effect.gen(function* () {
      const supervisor = yield* makeSupervisor(Option.none());
      const result = yield* updateLinkedEnvironmentLiveActivityPreference(true).pipe(
        Effect.provideService(EnvironmentSupervisor.EnvironmentSupervisor, supervisor),
        Effect.provideService(HttpClient.HttpClient, noNetwork),
      );
      expect(result).toBe("disconnected");
    }),
  );

  it.effect("rejects linking while Peacock Connect is disabled before making a request", () =>
    Effect.gen(function* () {
      const supervisor = yield* makeSupervisor(
        Option.some({
          target,
          environmentId: target.environmentId,
          label: target.label,
          httpBaseUrl: target.httpBaseUrl,
          socketUrl: target.wsBaseUrl,
          httpAuthorization: { _tag: "Bearer", token: "test-session" },
        }),
      );
      const error = yield* linkEnvironmentToCloudWithPreference({
        clerkToken: "test-account-token",
        liveActivitiesEnabled: true,
      }).pipe(
        Effect.provideService(EnvironmentSupervisor.EnvironmentSupervisor, supervisor),
        Effect.provideService(HttpClient.HttpClient, noNetwork),
        Effect.provide(Layer.merge(ManagedRelay.layerDisabled, Layer.mock(MobileStorage, {}))),
        Effect.flip,
      );
      expect(error).toMatchObject({
        _tag: "CloudEnvironmentLinkError",
        message: "Relay URL is not configured.",
      });
    }),
  );
});

import { expect, it } from "@effect/vitest";
import {
  AuthSessionId,
  type AuthEnvironmentScope,
  EnvironmentAuthenticatedAuth,
  EnvironmentAuthenticatedPrincipal,
  EnvironmentHttpApi,
} from "@peacock/contracts";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Etag from "effect/http/Etag";
import * as HttpPlatform from "effect/http/HttpPlatform";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";

import * as ConnectHttp from "./http.ts";

class ConnectTestApi extends HttpApi.make("environment").add(EnvironmentHttpApi.groups.connect) {}

const layerRoutes = HttpApiBuilder.layer(ConnectTestApi).pipe(
  Layer.provide(ConnectHttp.layer),
  Layer.provide(
    Layer.succeed(EnvironmentAuthenticatedAuth, (effect) =>
      effect.pipe(
        Effect.provideService(EnvironmentAuthenticatedPrincipal, {
          sessionId: AuthSessionId.make("test-session"),
          subject: "test-client",
          method: "bearer-access-token",
          scopes: new Set<AuthEnvironmentScope>(),
        }),
      ),
    ),
  ),
  Layer.provide(HttpPlatform.layer.pipe(Layer.provideMerge(Etag.layerWeak))),
  Layer.provide(NodeServices.layer),
);

it.effect("rejects relay health checks, credential mints, and environment link requests", () =>
  Effect.gen(function* () {
    const { handler } = yield* Effect.acquireRelease(
      Effect.sync(() => HttpRouter.toWebHandler(layerRoutes, { disableLogger: true })),
      (web) => Effect.promise(() => web.dispose()),
    );
    for (const [method, path] of [
      ["POST", "/api/t3-connect/health"],
      ["POST", "/api/t3-connect/mint-credential"],
      ["POST", "/api/connect/link-proof"],
      ["POST", "/api/connect/relay-config"],
      ["GET", "/api/connect/link-state"],
    ] as const) {
      const response = yield* Effect.promise(() =>
        handler(new Request(`https://environment.example.test${path}`, { method })),
      );
      expect(response.status, path).toBe(403);
    }
  }),
);
import * as NodeServices from "@effect/platform-node/NodeServices";

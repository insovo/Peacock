import { it, expect } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import { HttpClient, HttpClientResponse } from "effect/http";

import { fetchRemoteEnvironmentDescriptor } from "./descriptor.ts";

const descriptor = {
  environmentId: "existing-environment",
  label: "Peacock",
  platform: { os: "linux", arch: "x64" },
  serverVersion: "0.1.11",
  capabilities: { repositoryIdentity: true },
};

it.effect.each([200, 404, 403, 500])(
  "falls back to the legacy descriptor only on HTTP 404 (got %s)",
  (status) =>
    Effect.gen(function* () {
      const paths: string[] = [];
      const result = yield* fetchRemoteEnvironmentDescriptor({
        httpBaseUrl: "https://host.example",
      }).pipe(
        Effect.provideService(
          HttpClient.HttpClient,
          HttpClient.make((request) => {
            const pathname = new URL(request.url).pathname;
            paths.push(pathname);
            return Effect.succeed(
              HttpClientResponse.fromWeb(
                request,
                pathname === "/.well-known/t3/environment" || status === 200
                  ? Response.json(descriptor)
                  : new Response("", { status }),
              ),
            );
          }),
        ),
        Effect.result,
      );
      expect(paths).toEqual(
        status === 404
          ? ["/.well-known/peacock/environment", "/.well-known/t3/environment"]
          : ["/.well-known/peacock/environment"],
      );
      expect(Result.isSuccess(result)).toBe(status === 200 || status === 404);
      if (Result.isSuccess(result))
        expect(result.success.environmentId).toBe("existing-environment");
    }),
);

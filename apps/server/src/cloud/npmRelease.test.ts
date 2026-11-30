import { expect, it } from "@effect/vitest";
import { ServerNpmReleaseError } from "@peacock/contracts";
import * as HostProcess from "@peacock/shared/HostProcess";
import * as Effect from "effect/Effect";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import { HttpClient, HttpClientResponse } from "effect/http";

import * as NpmRelease from "./npmRelease.ts";

const version = "0.1.5-nightly.20261030.1";
const manifest = { version, peacock: { databaseMigration: 42 } };
const makeService = (
  respond: (url: string) => Response,
  environment: Record<string, string> = {},
) =>
  NpmRelease.make().pipe(
    Effect.provideService(HostProcess.Environment, environment),
    Effect.provideService(
      HttpClient.HttpClient,
      HttpClient.make((request) =>
        Effect.sync(() => HttpClientResponse.fromWeb(request, respond(request.url))),
      ),
    ),
  );

it.effect(
  "reads exact-version compatibility metadata from GitHub, caches it and refreshes after a minute",
  () =>
    Effect.gen(function* () {
      const urls: string[] = [];
      const service = yield* makeService((url) => {
        urls.push(url);
        return Response.json(manifest);
      });
      expect(yield* service.get({ spec: version })).toEqual({ version, databaseMigration: 42 });
      expect(yield* service.get({ spec: version })).toEqual({ version, databaseMigration: 42 });
      expect(urls).toEqual([
        `https://github.com/insovo/Peacock/releases/download/v${version}/release.json`,
      ]);
      yield* TestClock.adjust("1 minute");
      expect(yield* service.get({ spec: version })).toEqual({ version, databaseMigration: 42 });
      expect(urls).toHaveLength(2);
    }),
);

it.effect(
  "resolves the same stable release as the installer, ignoring newer release candidates",
  () =>
    Effect.gen(function* () {
      const urls: string[] = [];
      const service = yield* makeService((url) => {
        urls.push(url);
        if (url.endsWith("/releases/latest"))
          return Response.json({ tag_name: "v1.2.3", prerelease: false });
        if (url.includes("api.github.com"))
          return Response.json([
            { tag_name: "v2.0.0-rc.1", prerelease: true },
            { tag_name: "v1.2.3", prerelease: false },
          ]);
        return Response.json({
          ...manifest,
          version: url.includes("v1.2.3/") ? "1.2.3" : "2.0.0-rc.1",
        });
      });
      expect(yield* service.get({ spec: "latest" })).toEqual({
        version: "1.2.3",
        databaseMigration: 42,
      });
      expect(urls).toEqual([
        "https://api.github.com/repos/insovo/Peacock/releases/latest",
        "https://github.com/insovo/Peacock/releases/download/v1.2.3/release.json",
      ]);
    }),
);

it.effect("resolves nightly without drafts or other channels, including later pages", () =>
  Effect.gen(function* () {
    const urls: string[] = [];
    const service = yield* makeService((url) => {
      urls.push(url);
      if (new URL(url).searchParams.get("page") === "1")
        return Response.json(
          Array.from({ length: 100 }, () => ({ tag_name: "v9.9.9", draft: true })),
        );
      if (new URL(url).searchParams.get("page") === "2")
        return Response.json([
          { tag_name: "desktop-preview" },
          { tag_name: `v${version}` },
          { tag_name: "v1.2.3" },
        ]);
      return Response.json(manifest);
    });
    expect(yield* service.get({ spec: "nightly" })).toEqual({ version, databaseMigration: 42 });
    expect(urls).toHaveLength(3);
    expect(urls[2]).toBe(
      `https://github.com/insovo/Peacock/releases/download/v${version}/release.json`,
    );
  }),
);

it.effect("uses an explicit repository and download mirror without contacting npm", () =>
  Effect.gen(function* () {
    const urls: string[] = [];
    const service = yield* makeService(
      (url) => {
        urls.push(url);
        return url.includes("api.github.com")
          ? Response.json([{ tag_name: `v${version}` }])
          : Response.json(manifest);
      },
      {
        PEACOCK_RELEASE_REPOSITORY: "example/peacock",
        PEACOCK_RELEASE_BASE_URL: "https://downloads.example/releases",
      },
    );
    expect(yield* service.get({ spec: "nightly" })).toEqual({ version, databaseMigration: 42 });
    expect(urls).toEqual([
      "https://api.github.com/repos/example/peacock/releases?per_page=100&page=1",
      `https://downloads.example/releases/v${version}/release.json`,
    ]);
  }),
);

it.effect.each([version, "nightly", "latest"])(
  "returns null for an unpublished release: %s",
  (spec) =>
    Effect.gen(function* () {
      const service = yield* makeService(() => new Response("", { status: 404 }));
      expect(yield* service.get({ spec })).toBeNull();
    }),
);

it.effect.each([
  ["not json", 200],
  [JSON.stringify({ version: "9.9.9", peacock: { databaseMigration: 42 } }), 200],
  [JSON.stringify({ version }), 200],
  [JSON.stringify({ version, peacock: { databaseMigration: -1 } }), 200],
  ["sensitive error detail", 403],
  ["sensitive error detail", 500],
] as const)(
  "rejects invalid or unavailable metadata without exposing response bodies: %s (%s)",
  ([body, status]) =>
    Effect.gen(function* () {
      const service = yield* makeService(() => new Response(body, { status }));
      const result = yield* service.get({ spec: version }).pipe(Effect.result);
      expect(Result.isFailure(result)).toBe(true);
      if (Result.isFailure(result)) {
        expect(result.failure).toBeInstanceOf(ServerNpmReleaseError);
        expect(result.failure.message).not.toContain("sensitive");
      }
    }),
);

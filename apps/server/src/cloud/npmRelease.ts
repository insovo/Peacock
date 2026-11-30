import {
  ServerNpmReleaseError,
  ServerNpmReleaseInput,
  type ServerNpmRelease,
} from "@peacock/contracts";
import {
  cliReleaseAssetUrl,
  cliReleaseIndexPageUrl,
  newestCliReleaseVersion,
  peacockReleaseRepository,
} from "@peacock/shared/cliRelease";
import * as HostProcess from "@peacock/shared/HostProcess";
import * as Cache from "effect/Cache";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Semaphore from "effect/Semaphore";
import { FetchHttpClient, HttpClient } from "effect/http";

const Manifest = Schema.Struct({
  version: Schema.String,
  peacock: Schema.Struct({ databaseMigration: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)) }),
});
const Release = Schema.Struct({
  tag_name: Schema.String,
  draft: Schema.optionalKey(Schema.Boolean),
  prerelease: Schema.optionalKey(Schema.Boolean),
});
const decodeManifest = Schema.decodeUnknownEffect(Schema.fromJsonString(Manifest));
const decodeRelease = Schema.decodeUnknownEffect(Schema.fromJsonString(Release));
const decodeReleases = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Array(Release)));
const decodeInput = Schema.decodeUnknownEffect(ServerNpmReleaseInput);

// Keep the RPC service name for installed clients; release metadata now ships with GitHub assets.
export class NpmRelease extends Context.Service<
  NpmRelease,
  {
    readonly get: (
      input: ServerNpmReleaseInput,
    ) => Effect.Effect<ServerNpmRelease | null, ServerNpmReleaseError>;
  }
>()("@peacock/server/cloud/npmRelease") {}

export const make = Effect.fn("NpmRelease.make")(function* () {
  const http = yield* HttpClient.HttpClient;
  const environment = yield* HostProcess.Environment;
  const repository = peacockReleaseRepository(environment.PEACOCK_RELEASE_REPOSITORY);
  const permits = yield* Semaphore.make(2);
  const lookup = Effect.fn("NpmRelease.lookupGitHub")(function* (spec: string) {
    if (!repository)
      return yield* new ServerNpmReleaseError({ reason: "Invalid Peacock release repository." });
    let version = spec;
    if (spec === "latest") {
      const response = yield* http.get(
        `https://api.github.com/repos/${repository}/releases/latest`,
      );
      if (response.status === 404) return null;
      if (response.status !== 200)
        return yield* new ServerNpmReleaseError({
          reason: "GitHub could not read the latest Peacock release.",
        });
      const release = yield* decodeRelease(yield* response.text);
      const stable = /^v(\d+\.\d+\.\d+)$/.exec(release.tag_name)?.[1];
      if (!stable || release.draft || release.prerelease)
        return yield* new ServerNpmReleaseError({
          reason: "GitHub returned an invalid stable Peacock release.",
        });
      version = stable;
    } else if (spec === "nightly") {
      let found: string | undefined;
      for (let page = 1; page <= 10; page++) {
        const response = yield* http.get(cliReleaseIndexPageUrl(page, repository));
        if (response.status === 404) return null;
        if (response.status !== 200)
          return yield* new ServerNpmReleaseError({
            reason: "GitHub could not list Peacock releases.",
          });
        const releases = yield* decodeReleases(yield* response.text);
        found = newestCliReleaseVersion(releases, "nightly");
        if (found || releases.length < 100) break;
      }
      if (!found) return null;
      version = found;
    }
    const baseUrl =
      environment.PEACOCK_RELEASE_BASE_URL?.trim() ||
      `https://github.com/${repository}/releases/download`;
    const response = yield* http.get(cliReleaseAssetUrl(version, "release.json", baseUrl));
    if (response.status === 404) return null;
    if (response.status !== 200)
      return yield* new ServerNpmReleaseError({
        reason: "GitHub could not read Peacock release metadata.",
      });
    const manifest = yield* decodeManifest(yield* response.text);
    if (manifest.version !== version)
      return yield* new ServerNpmReleaseError({
        reason: "Peacock release metadata does not match the requested version.",
      });
    return { version, databaseMigration: manifest.peacock.databaseMigration };
  });
  const cache = yield* Cache.make({
    capacity: 32,
    timeToLive: Duration.minutes(1),
    lookup: (spec: string) =>
      permits
        .withPermits(1)(lookup(spec))
        .pipe(
          Effect.timeout(Duration.seconds(15)),
          Effect.mapError(
            () =>
              new ServerNpmReleaseError({
                reason: "Peacock release metadata could not be read from GitHub.",
              }),
          ),
        ),
  });
  return NpmRelease.of({
    get: Effect.fn("NpmRelease.get")(function* (input) {
      const { spec } = yield* decodeInput(input).pipe(
        Effect.mapError(
          () => new ServerNpmReleaseError({ reason: "Invalid release version or track." }),
        ),
      );
      return yield* Cache.get(cache, spec);
    }),
  });
});

export const layer = Layer.effect(NpmRelease, make()).pipe(Layer.provide(FetchHttpClient.layer));

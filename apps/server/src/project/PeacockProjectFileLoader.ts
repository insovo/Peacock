import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

import {
  PEACOCK_PROJECT_FILE_NAME,
  LEGACY_PROJECT_FILE_NAME,
  type PeacockProjectFile,
} from "@peacock/contracts";
import { PeacockProjectFileFromJson } from "@peacock/shared/peacockProjectFile";

const decodePeacockProjectFileJson = Schema.decodeEffect(PeacockProjectFileFromJson);

export class PeacockProjectFileLoadError extends Schema.TaggedError<PeacockProjectFileLoadError>()(
  "PeacockProjectFileLoadError",
  {
    operation: Schema.Literals(["read", "decode"]),
    workspaceRoot: Schema.String,
    filePath: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to ${this.operation} ${PEACOCK_PROJECT_FILE_NAME} at ${this.filePath}.`;
  }
}

export class PeacockProjectFileLoader extends Context.Service<
  PeacockProjectFileLoader,
  {
    /** Never fails; missing/unreadable/invalid files return none, with warnings for invalid files. */
    readonly load: (workspaceRoot: string) => Effect.Effect<Option.Option<PeacockProjectFile>>;
  }
>()("@peacock/server/project/PeacockProjectFileLoader") {}

const logPeacockProjectFileLoadError = (error: PeacockProjectFileLoadError) =>
  Effect.logWarning(error).pipe(
    Effect.annotateLogs({
      operation: error.operation,
      workspaceRoot: error.workspaceRoot,
      filePath: error.filePath,
      errorTag: error._tag,
    }),
  );

export const read = Effect.fn("PeacockProjectFileLoader.read")(function* (workspaceRoot: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  return yield* fileSystem.readFileString(`${workspaceRoot}/${PEACOCK_PROJECT_FILE_NAME}`).pipe(
    Effect.catchTags({
      PlatformError: (error) =>
        error.reason._tag === "NotFound"
          ? fileSystem.readFileString(`${workspaceRoot}/${LEGACY_PROJECT_FILE_NAME}`)
          : Effect.fail(error),
    }),
  );
});

/** @public */
export const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const load: PeacockProjectFileLoader["Service"]["load"] = Effect.fn(
    "PeacockProjectFileLoader.load",
  )(function* (workspaceRoot) {
    const filePath = path.join(workspaceRoot, PEACOCK_PROJECT_FILE_NAME);
    const raw = yield* read(workspaceRoot).pipe(
      Effect.provideService(FileSystem.FileSystem, fileSystem),
      Effect.asSome,
      Effect.catchTags({
        PlatformError: (error) =>
          error.reason._tag === "NotFound"
            ? Effect.succeed(Option.none<string>())
            : logPeacockProjectFileLoadError(
                new PeacockProjectFileLoadError({
                  operation: "read",
                  workspaceRoot,
                  filePath,
                  cause: error,
                }),
              ).pipe(Effect.as(Option.none<string>())),
      }),
    );
    if (Option.isNone(raw)) {
      return Option.none<PeacockProjectFile>();
    }
    return yield* decodePeacockProjectFileJson(raw.value).pipe(
      Effect.asSome,
      Effect.catchTags({
        SchemaError: (error) =>
          logPeacockProjectFileLoadError(
            new PeacockProjectFileLoadError({
              operation: "decode",
              workspaceRoot,
              filePath,
              cause: error,
            }),
          ).pipe(Effect.as(Option.none<PeacockProjectFile>())),
      }),
    );
  });

  return PeacockProjectFileLoader.of({ load });
});

export const layer = Layer.effect(PeacockProjectFileLoader, make);

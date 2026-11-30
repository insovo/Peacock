import * as NodeServices from "@effect/platform-node/NodeServices";
import { it, describe, expect } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";

import * as PeacockProjectFileLoader from "./PeacockProjectFileLoader.ts";

const layerTest = Layer.empty.pipe(
  Layer.provideMerge(PeacockProjectFileLoader.layer),
  Layer.provideMerge(NodeServices.layer),
);

const makeTempDir = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  return yield* fileSystem.makeTempDirectoryScoped({
    prefix: "t3code-project-file-",
  });
});

const writeProjectFile = Effect.fn("writeProjectFile")(function* (cwd: string, contents: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fileSystem.writeFileString(path.join(cwd, "peacock.json"), contents).pipe(Effect.orDie);
});

it.layer(layerTest)("PeacockProjectFileLoader", (it) => {
  describe("load", () => {
    it.effect("reads legacy configuration only when peacock.json is absent", () =>
      Effect.gen(function* () {
        const loader = yield* PeacockProjectFileLoader.PeacockProjectFileLoader;
        const fs = yield* FileSystem.FileSystem;
        const path = yield* Path.Path;
        const cwd = yield* makeTempDir;
        yield* fs.writeFileString(path.join(cwd, "t3.json"), '{"iconPath":"old.svg"}');
        expect(Option.getOrNull(yield* loader.load(cwd))?.iconPath).toBe("old.svg");
        yield* writeProjectFile(cwd, '{"iconPath":"peacock.svg"}');
        expect(Option.getOrNull(yield* loader.load(cwd))?.iconPath).toBe("peacock.svg");
        yield* writeProjectFile(cwd, "{invalid");
        expect(Option.isNone(yield* loader.load(cwd))).toBe(true);
      }),
    );
    it.effect("returns none for malformed JSON without failing", () =>
      Effect.gen(function* () {
        const loader = yield* PeacockProjectFileLoader.PeacockProjectFileLoader;
        const cwd = yield* makeTempDir;
        yield* writeProjectFile(cwd, "{ not json");

        const loaded = yield* loader.load(cwd);

        expect(Option.isNone(loaded)).toBe(true);
      }),
    );
  });
});

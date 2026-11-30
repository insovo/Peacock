#!/usr/bin/env node

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { PEACOCK_MARK_PATHS, PEACOCK_MARK_VIEW_BOX } from "@peacock/shared/peacockBrand";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import { Command, Flag } from "effect/cli";
import sharp from "sharp";

import { BRAND_ASSET_PATHS as paths, resolveWebIconOverrides } from "./lib/brand-assets.ts";
import { encodePngIco, readPngDimensions, WINDOWS_ICON_SIZES } from "./lib/icon-export.ts";

const variants = [
  {
    brand: "development",
    project: paths.developmentIconComposerProject,
    ios: paths.developmentIosIconPng,
    macos: paths.developmentDesktopIconPng,
    universal: paths.developmentUniversalIconPng,
    windows: paths.developmentWindowsIconIco,
    android: "dev",
  },
  {
    brand: "nightly",
    project: paths.nightlyIconComposerProject,
    ios: paths.nightlyIosIconPng,
    macos: paths.nightlyMacIconPng,
    universal: paths.nightlyLinuxIconPng,
    windows: paths.nightlyWindowsIconIco,
    android: "nightly",
  },
  {
    brand: "production",
    project: paths.productionIconComposerProject,
    ios: paths.productionIosIconPng,
    macos: paths.productionMacIconPng,
    universal: paths.productionLinuxIconPng,
    windows: paths.productionWindowsIconIco,
    android: "prod",
  },
] as const;

class IconRenderError extends Schema.TaggedError<IconRenderError>()("IconRenderError", {
  asset: Schema.String,
  cause: Schema.Defect(),
}) {}

class StaleIconsError extends Schema.TaggedError<StaleIconsError>()("StaleIconsError", {
  paths: Schema.Array(Schema.String),
}) {
  override get message() {
    return `Stale icons:\n${this.paths.join("\n")}`;
  }
}

const resize = (input: Buffer, size: number) =>
  sharp(input).resize(size, size, { fit: "contain", background: "#00000000" }).png().toBuffer();

const iconLayerDimensions = (input: Buffer) => {
  const { width, height } = readPngDimensions(input);
  if (width !== 1024 || height !== 1024) {
    throw new Error(`Expected a 1024×1024 icon layer, received ${width}×${height}.`);
  }
  return input;
};

const rounded = (input: Buffer, size: number) =>
  sharp(input)
    .ensureAlpha()
    .composite([
      {
        input: Buffer.from(
          `<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="white"/></svg>`,
        ),
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer();

const compose = async (background: Buffer, foreground: Buffer, size: number) => {
  const [base, mark] = await Promise.all([resize(background, size), resize(foreground, size)]);
  return sharp(base)
    .composite([{ input: mark }])
    .png()
    .toBuffer();
};

const androidSafeForeground = async (input: Buffer, size: number) => {
  const inset = Math.ceil(size * 0.115);
  const mark = await resize(input, size - 2 * inset);
  return sharp(mark)
    .extend({ top: inset, bottom: inset, left: inset, right: inset, background: "#00000000" })
    .png()
    .toBuffer();
};

const render = <A>(asset: string, operation: () => Promise<A>) =>
  Effect.tryPromise({
    try: operation,
    catch: (cause) => new IconRenderError({ asset, cause }),
  });

export const exportBrandIcons = Effect.fn("exportBrandIcons")(function* (
  check: boolean,
  android: boolean,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const root = path.resolve(import.meta.dirname, "..");
  const read = (relativePath: string) =>
    fs.readFile(path.join(root, relativePath)).pipe(Effect.map((bytes) => Buffer.from(bytes)));
  const assets = new Map<string, Buffer>();
  const mobile = "apps/mobile/assets";
  const androidForeground = yield* read("assets/peacock-android-foreground.png").pipe(
    Effect.map(iconLayerDimensions),
  );

  assets.set(
    `${mobile}/android-icon-foreground.png`,
    yield* render("Android foreground", () => androidSafeForeground(androidForeground, 432)),
  );

  const mark = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="${PEACOCK_MARK_VIEW_BOX}">${PEACOCK_MARK_PATHS.map((data) => `<path d="${data}" fill="white"/>`).join("")}</svg>`,
  );
  const iconMask = yield* render("Android monochrome icon", () => resize(mark, 256));
  const notification = yield* render("Android notification icon", () => resize(mark, 96));
  assets.set(
    `${mobile}/android-icon-mark.png`,
    yield* render("Android monochrome canvas", () =>
      sharp(iconMask)
        .extend({ top: 88, bottom: 88, left: 88, right: 88, background: "#00000000" })
        .png()
        .toBuffer(),
    ),
  );
  assets.set(`${mobile}/android-notification-icon.png`, notification);

  for (const variant of variants) {
    const background = yield* read(`${variant.project}/Assets/background.png`).pipe(
      Effect.map(iconLayerDimensions),
    );
    assets.set(
      `${mobile}/android-icon-background-${variant.android}.png`,
      yield* render(variant.brand, () => resize(background, 432)),
    );
    assets.set(
      `${mobile}/android-splash-icon-${variant.android}.png`,
      yield* render(variant.brand, async () =>
        compose(background, await androidSafeForeground(androidForeground, 1152), 1152),
      ),
    );

    if (android) continue;
    const foreground = yield* read(`${variant.project}/Assets/foreground.png`).pipe(
      Effect.map(iconLayerDimensions),
    );
    const small = yield* read("assets/peacock-small.png");
    const smallMark = yield* render("Small Peacock mark", () =>
      sharp(small)
        .resize(858, 858, { fit: "contain", background: "#00000000" })
        .extend({ top: 83, bottom: 83, left: 83, right: 83, background: "#00000000" })
        .png()
        .toBuffer(),
    );
    const ios = yield* render(variant.brand, () => compose(background, foreground, 1024));
    const smallComposite = yield* render(variant.brand, () => compose(background, smallMark, 1024));
    const rendition = (size: number) =>
      render(variant.brand, async () =>
        rounded(await resize(size <= 48 ? smallComposite : ios, size), size),
      );
    const macos = yield* render(variant.brand, async () =>
      sharp(await rounded(await resize(ios, 824), 824))
        .extend({ top: 100, bottom: 100, left: 100, right: 100, background: "#00000000" })
        .png()
        .toBuffer(),
    );
    const ico = encodePngIco(
      yield* Effect.forEach(WINDOWS_ICON_SIZES, (size) =>
        rendition(size).pipe(Effect.map((contents) => ({ size, contents }))),
      ),
    );
    assets.set(variant.ios, ios);
    assets.set(variant.macos, macos);
    assets.set(variant.universal, yield* rendition(1024));
    assets.set(variant.windows, ico);

    const webOverrides = resolveWebIconOverrides(variant.brand, "apps/web/public");
    for (const override of webOverrides) {
      const destination = path.basename(override.targetRelativePath);
      const size = Number(destination.match(/-(\d+)x\d+/)?.[1] ?? 180);
      const contents = destination.endsWith(".ico") ? ico : yield* rendition(size);
      assets.set(override.sourceRelativePath, contents);
      if (variant.brand === "development") assets.set(override.targetRelativePath, contents);
      if (variant.brand === "production" && size <= 180) {
        assets.set(`apps/marketing/public/${destination}`, contents);
      }
    }
  }

  const stale: Array<string> = [];
  for (const [relativePath, contents] of assets) {
    const target = path.join(root, relativePath);
    if (check) {
      if (!(yield* fs.exists(target)) || !(yield* read(relativePath)).equals(contents)) {
        stale.push(relativePath);
      }
    } else {
      yield* Effect.scoped(
        Effect.gen(function* () {
          const staging = yield* fs.makeTempFileScoped({
            directory: path.dirname(target),
            prefix: ".peacock-icon-",
          });
          yield* fs.writeFile(staging, contents);
          yield* fs.rename(staging, target);
        }),
      );
    }
  }
  if (stale.length > 0) return yield* new StaleIconsError({ paths: stale });
  yield* Console.log(`${check ? "Verified" : "Exported"} ${assets.size} Peacock icon files.`);
});

const command = Command.make(
  "export-brand-icons",
  {
    check: Flag.Boolean("check").pipe(
      Flag.withDescription("Verify generated assets without modifying files."),
      Flag.withDefault(false),
    ),
    android: Flag.Boolean("android").pipe(
      Flag.withDescription("Export only Android assets."),
      Flag.withDefault(false),
    ),
  },
  ({ check, android }) => exportBrandIcons(check, android),
);

if (import.meta.main) {
  Command.run(command, { version: "0.0.0" }).pipe(
    Effect.provide(NodeServices.layer),
    NodeRuntime.runMain,
  );
}

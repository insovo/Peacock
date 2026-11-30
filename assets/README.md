# Peacock brand assets

The [Peacock](../README.md) icon uses the supplied horizontal tail mark with three backgrounds. Production uses midnight blue, Dev uses dark purple, and Nightly uses burnt orange.

- `prod/app-icon.icon`, `dev/app-icon.icon`, and `nightly/app-icon.icon` contain the foreground and background layers for iOS Icon Composer. Each project contains its own copies so it can open independently.
- `peacock-android-foreground.png` uses the supplied Android safe-area composition. `peacock-small.png` uses the simplified tail for favicons and small ICO sizes. The matching monochrome paths used by the in-app mark and mobile notification exports live in `packages/shared/src/peacockBrand.ts`.
- The website uses `apps/marketing/src/assets/peacock-wordmark.webp` and `social-card.webp` for its navigation and share image.

Regenerate desktop, web, and mobile icons from the repository root:

```sh
vp run icons:export
vp run icons:check
```

`vp run icons:export:android` regenerates only Android outputs. The exporter uses the repository's `sharp` dependency. macOS PNGs use an 824×824 icon body on a transparent 1024×1024 canvas. The `app-icon.icon` projects are packaged separately for iOS.

Set `PEACOCK_SITE_URL` to the website origin when building the marketing site. The local build defaults to `http://localhost:4173`.

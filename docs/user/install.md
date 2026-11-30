# Install Peacock

Peacock is available as source. You need Node.js and [Vite+](https://viteplus.dev/guide/) on the machine running the server.

```sh
vp install
vp run dev
```

Open the pairing URL printed by the dev runner. Run `vp run dev:desktop` for Electron and see the [mobile development guide](../../apps/mobile/README.md) for iOS and Android.

## Build desktop packages

The [release guide](../operations/03_release.md) describes desktop and CLI artifacts. Before distributing an artifact, configure a Peacock repository, update feed, and signing credentials for the target platform.

## Install the standalone CLI

From a checkout, set `PEACOCK_RELEASE_REPOSITORY` to the GitHub repository that publishes your Peacock releases. On macOS and Linux run `sh scripts/install.sh`. On Windows run `.\scripts\install.ps1` in PowerShell. To install an exact build from a mirror, set `PEACOCK_RELEASE_BASE_URL` and `PEACOCK_VERSION` before running the installer. Intel Macs can run the server from source or use a desktop build.

After installation run `peacock --help`. The data directory defaults to `~/.peacock`. Use `--base-dir` to select a specific Peacock data directory.

## Mobile app

Build the iOS or Android client using the [mobile development guide](../../apps/mobile/README.md), then add a Peacock environment using its pairing link.

## Providers

Open **Settings → Providers** on the web or desktop, select the environment, and enable your provider. Install and sign in to the provider on the machine that hosts the environment. If Peacock cannot find its executable on that machine's `PATH`, set **Binary path** in the provider settings.

Follow the setup guide for [Codex](./providers-codex.md), [Claude](./providers-claude.md), [OpenCode](./providers-opencode.md), [Antigravity](./providers-antigravity.md), [Kiro](./providers-kiro.md), [Pi](./providers-pi.md), [Muse Code](./providers-muse.md), [fx](./providers-fx.md), or other [ACP agents](./providers-acp.md).

### Provider check timeouts

If a CLI works directly but Peacock times out during a provider check, set the corresponding timeout on the server. For example, to allow 60 seconds for the Codex and Claude checks:

```sh
PEACOCK_CODEX_PROBE_TIMEOUT_MS=60000 PEACOCK_CLAUDE_PROBE_TIMEOUT_MS=60000 peacock serve
```

For a background server, set these variables in its service configuration and restart it.

See [remote access](remote-access.md) to pair from another device.

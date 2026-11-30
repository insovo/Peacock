<p align="center">
  <img src="./apps/marketing/src/assets/social-card.webp" width="720" alt="Peacock" />
</p>

# Peacock

Peacock runs coding agents on your machine and gives them one interface for desktop, web and mobile. Work with the agent subscriptions you already use, review changes in Git, and connect to your environments over SSH or a private network.

## Run from source

Install [Vite+](https://viteplus.dev/guide/), then run the following from this checkout:

```sh
vp i
vp run dev
```

Open the pairing URL printed by the dev runner. Use `vp run dev:desktop` for Electron, or follow the [mobile development guide](./apps/mobile/README.md) for iOS and Android.

Peacock works with Claude Code, Codex, Cursor, OpenCode, Grok Build, Antigravity, Kiro, Pi, Muse Code, fx, and other [ACP agents](./docs/user/providers-acp.md).

Set `PEACOCK_SITE_URL` to your public site URL when building the marketing site or preparing desktop packages for distribution.

The standalone command is `peacock`. Its default data directory is `~/.peacock`. The desktop and mobile apps use `com.peacock.app` identifiers and the `peacock://` scheme. Deployment settings are listed in [.env.example](./.env.example).

## Documentation

- [Development and builds](./docs/operations/00_development.md)
- [Remote access](./docs/user/remote-access.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)
- [Brand assets](./assets/README.md)

## License and attribution

Peacock is an independent project based on the MIT-licensed source code of [T3 Code](https://github.com/pingdotgg/t3code). It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc.

The original copyright and license are in [LICENSE](./LICENSE). The upstream trademark terms are in [TRADEMARK.md](./TRADEMARK.md).

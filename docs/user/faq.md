# FAQ

## Is Peacock a harness?

No. A harness is what turns an LLM into an agent: it gives the model tools, a way to call them, runs them, and hands the results back. Claude Code is kind of a harness. It is an interface (the TUI, the Code tab in the desktop app) plus a harness underneath (the Anthropic Agent SDK). Codex is the same split: the app plus the Codex App Server. Peacock uses those harnesses. It is not a harness, and it does not work without one.

Bring your own: Claude Code, Codex, Cursor, Grok Build, OpenCode, Google Antigravity, Kiro, Pi, Muse Code, or fx. [Provider setup](./install.md#providers)

## Why use Peacock instead of Claude Code or the Codex app?

We were inspired by the Codex desktop app, Conductor, Claude Desktop, and Cursor Glass, but none met our bar. What you get:

- Bring your own sub. Claude, Codex, and whatever else you already have installed.
- Remote access. Run `peacock up` on the machine hosting your agents.
- Mobile app for managing a connected workspace.
- Truly 100% open source code (MIT). If we go the wrong direction, fork it under your own branding.

Every harness feels nearly identical in here, so you can stop worrying about harnesses and focus on building :) [Install](./install.md)

## Can I use Peacock with my Claude Code subscription?

Yes.

## How much does Peacock cost?

Peacock's source code is available under the [MIT License](../../LICENSE). Your coding provider handles subscription and usage charges. [Install](./install.md)

## Can I fork or redistribute Peacock?

See the [MIT License](../../LICENSE) for source code redistribution terms and the [upstream trademark notice](../../TRADEMARK.md) for the original project's marks.

## Can I connect more than 3 machines with Peacock Connect?

Managed tunnel limits depend on your Peacock Connect deployment. You can also pair over a direct connection. [Remote access](./remote-access.md)

## How do I use Peacock remotely?

Run `peacock up` on the machine that hosts your agents. Connect through LAN pairing, Tailscale, or your configured Peacock Connect deployment. [Remote access](./remote-access.md)

## How do I use Peacock on my phone?

Build the Peacock mobile client, then connect it to your computer using a pairing link or your Peacock Connect deployment. Keep the computer running while you work from your phone. [Mobile setup](./install.md#mobile-app) · [Remote access](./remote-access.md)

## Why does Peacock Connect keep disconnecting?

Open **Settings > Environments**, find the machine, and select **Details** to see where the connection failed. [Peacock Connect troubleshooting](./peacock-connect-troubleshooting.md)

## Can I add a bunch of accounts for one provider?

You can configure separate account instances for [Codex](./providers-codex.md#use-multiple-accounts) and [Claude](./providers-claude.md#separate-accounts-or-configurations).

## Can I use an API key or OpenRouter instead of a subscription?

Yes. Add another provider instance in Settings and give it its own keys and endpoint. Claude has a full OpenRouter recipe. Your subscription setup stays untouched. [OpenRouter](./providers-claude.md#openrouter) · [Provider instances](./install.md#providers)

## Does Peacock support local models?

No. Peacock is a serious developer tool. Locally runnable models are not capable of meaningful engineering work.

## Does my code go to Peacock servers?

No. Your code and prompts go from your machine to your provider (Anthropic, OpenAI, etc.), not to us. With Peacock Connect, traffic rides a Cloudflare tunnel (`cloudflared` on your machine). Our relay sets up the link. It does not proxy your HTTP or WebSocket sessions. Peacock does send basic product usage events (provider, model, token totals, that kind of thing). No prompts, no file contents. That is the same on Tailscale, LAN, or Peacock Connect. Set `PEACOCK_TELEMETRY_ENABLED=false` if you want it off. [Product usage data](./telemetry.md)

## Worktrees are eating my disk. How do I clean them up?

Open **Settings → Worktrees → Cleanup** and turn on automatic worktree cleanup. You can also run it now from there. Worktrees add up fast. One user cleared 500 GB. [Storage cleanup](./project-settings.md#storage-cleanup)

## Is there voice input?

Yes. On iPhone and Android, dictation uses on-device speech by default, with the option to use a paired environment. On macOS 26 or later, desktop users can choose Apple Speech directly under **On this Mac** or choose an environment. Web and other desktop users can enable dictation by choosing an environment. The transcript goes into your draft for review. See [Voice input](./voice-input.md).

## Does it work on Windows, Mac, and Linux?

Peacock can be built for all three. Use the desktop app on Intel Macs. On Windows, you can run agents inside WSL. [Install](./install.md)

## Why is my provider not showing up?

Almost always, the CLI is not installed or not on the `PATH` of the machine that runs the server. (Not your phone. The computer.) Log in on that machine first, like `codex login` or `claude auth login`. Still missing? Point **Binary path** at it in provider settings. Version managers love to cause this one. [Provider setup](./install.md#providers)

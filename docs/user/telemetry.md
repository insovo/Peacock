# Privacy and diagnostics

This build keeps Peacock diagnostics local. Product analytics, Peacock agent feedback,
relay diagnostics, mobile crash uploads, and OpenTelemetry export are disabled.
Existing telemetry environment variables and saved collector settings do not
enable export. You can still view local diagnostics under **Settings → Maintenance
→ Diagnostics**.

Local state can contain conversations, attachments, terminal output, and diagnostic
logs. Treat backups and exported copies as sensitive. The app can also read
supported providers' local history to calculate usage.

When you use a hosted AI model, the provider receives the content it needs to
answer. Cloud speech transcription sends audio to your chosen provider.
Markdown can load images from third-party hosts when you view it. Desktop
browser cookie imports copy credentials into the selected browser session when
you request the import.

Use [direct pairing or SSH](./remote-access.md) to connect your devices.

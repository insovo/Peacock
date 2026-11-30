import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import * as NetService from "@peacock/shared/Net";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as TestConsole from "effect/testing/TestConsole";
import { Command } from "effect/cli";

import { makeCli } from "../binCli.ts";

it.effect("keeps Connect unlisted and refuses its legacy CLI commands", () =>
  Effect.gen(function* () {
    const cli = makeCli();
    const connect = cli.subcommands
      .flatMap((group) => group.commands)
      .find((command) => command.name === "connect");
    expect(connect?.unlisted).toBe(true);
    const run = Command.runWith(cli, { version: "0.0.0" });
    for (const args of [["connect"], ["connect", "login"], ["up", "--connect"]]) {
      expect((yield* run(args).pipe(Effect.exit))._tag).toBe("Failure");
    }
    expect((yield* TestConsole.errorLines).join("\n")).toContain(
      "Peacock Connect has been removed",
    );
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        NodeServices.layer,
        NodeCrypto.layer,
        NetService.layer,
        TestConsole.layer,
        ConfigProvider.layer(
          ConfigProvider.fromEnv({
            env: {
              PEACOCK_RELAY_URL: "https://relay.example.test",
              PEACOCK_CLERK_PUBLISHABLE_KEY: "pk_test_placeholder",
              PEACOCK_CLERK_CLI_OAUTH_CLIENT_ID: "placeholder-client",
            },
          }),
        ),
      ),
    ),
  ),
);

import { assert, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Ref from "effect/Ref";

import * as CodexClient from "./client.ts";
import * as Replay from "./replay.ts";

it.effect("replays the historical client name while enforcing initialization capabilities", () =>
  Effect.gen(function* () {
    const params = {
      clientInfo: { name: "T3 Code", title: "T3 Code", version: "0.0.44" },
      capabilities: { experimentalApi: true },
    };
    const driver = yield* Replay.makeReplayDriver({
      provider: "codex",
      protocol: "codex.app-server",
      version: "test",
      scenario: "historical-client-info",
      entries: [
        { type: "expect_outbound", frame: { id: 1, method: "initialize", params } },
        { type: "emit_inbound", frame: { id: 1, result: { userAgent: "replay" } } },
        { type: "expect_outbound", frame: { id: 2, method: "initialize", params } },
      ],
    });
    yield* Effect.gen(function* () {
      const client = yield* CodexClient.CodexAppServerClient;
      const current = {
        ...params,
        clientInfo: { name: "Peacock", title: "Peacock", version: "1" },
      };
      assert.deepEqual(yield* client.raw.request("initialize", current), { userAgent: "replay" });
      assert.isNull((yield* Ref.get(driver.state)).failure);
      yield* client.raw
        .request("initialize", { ...current, capabilities: { experimentalApi: false } })
        .pipe(Effect.result);
      assert.instanceOf(
        (yield* Ref.get(driver.state)).failure,
        Replay.CodexAppServerReplayFrameMismatchError,
      );
    }).pipe(Effect.provide(Replay.layerReplayWithDriver(driver)));
  }),
);

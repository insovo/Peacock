import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it } from "@effect/vitest";
import { ProviderDriverKind } from "@peacock/contracts";
import * as Effect from "effect/Effect";

import { buildRuntimeInstructions } from "@peacock/provider-core/server/runtimeInstructions";
import { readProviderReplayTranscript } from "@peacock/provider-testing/replayTranscript";
import { materializeReplayTranscriptRuntimeInstructions } from "./ReplayRuntimeInstructions.ts";

it.effect("refreshes recorded runtime notes for each model without changing the user prompts", () =>
  Effect.gen(function* () {
    const transcript = yield* readProviderReplayTranscript(
      new URL("./fixtures/kiro_model_switch/kiro_transcript.ndjson", import.meta.url),
    );
    const result = materializeReplayTranscriptRuntimeInstructions(transcript, {
      driver: ProviderDriverKind.make("kiro"),
      model: "claude-haiku-4.5",
    });
    const prompts = result.entries.flatMap((entry) => {
      if (entry.type !== "expect_outbound") return [];
      const frame = entry.frame;
      if (
        typeof frame !== "object" ||
        frame === null ||
        !("method" in frame) ||
        frame.method !== "session/prompt" ||
        !("params" in frame) ||
        typeof frame.params !== "object" ||
        frame.params === null ||
        !("prompt" in frame.params)
      )
        return [];
      return [frame.params.prompt];
    });
    assert.deepEqual(prompts, [
      [
        {
          type: "text",
          text: "<t3_code_instructions>\n<any>\n</t3_code_instructions>\n\n<user_request>\nRespond with exactly: kiro model switch first\n</user_request>",
        },
        {
          type: "text",
          text: buildRuntimeInstructions({ harness: "Kiro", model: "claude-haiku-4.5" }),
        },
      ],
      [
        { type: "text", text: "Respond with exactly: kiro model switch second" },
        {
          type: "text",
          text: buildRuntimeInstructions({ harness: "Kiro", model: "claude-sonnet-4.5" }),
        },
      ],
    ]);
    assert.deepEqual(
      materializeReplayTranscriptRuntimeInstructions(result, {
        driver: ProviderDriverKind.make("kiro"),
        model: "claude-haiku-4.5",
      }),
      result,
    );
  }).pipe(Effect.provide(NodeServices.layer)),
);

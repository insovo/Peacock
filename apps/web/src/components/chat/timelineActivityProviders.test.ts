import {
  ProviderDriverKind,
  ProviderInstanceId,
  ProviderThreadId,
  ProviderTurnId,
  RunAttemptId,
  RunId,
} from "@peacock/contracts";
import { expect, it } from "vite-plus/test";

import { resolveProviderServiceIcon } from "./providerServiceIcons";
import { createTimelineActivityProviders } from "./timelineActivityProviders";

it("keeps the original service when an OpenCode thread changes its model route", () => {
  const driver = ProviderDriverKind.make("opencode");
  const instanceId = ProviderInstanceId.make("opencode-work");
  const providerThreadId = ProviderThreadId.make("opencode-thread");
  const providerTurnId = ProviderTurnId.make("historical-turn");
  const attemptId = RunAttemptId.make("historical-attempt");
  const historicalRunId = RunId.make("historical-run");
  const activeRunId = RunId.make("active-run");
  const providers = createTimelineActivityProviders({
    thread: { activeProviderThreadId: providerThreadId },
    providerThreads: [{ id: providerThreadId, driver, providerInstanceId: instanceId }],
    providerTurns: [
      {
        id: providerTurnId,
        providerThreadId,
        runAttemptId: attemptId,
        nativeTurnRef: null,
        ordinal: 1,
        model: "deepseek/deepseek-reasoner",
      },
    ],
    attempts: [{ id: attemptId, providerThreadId, providerInstanceId: instanceId }],
    runs: [
      {
        id: historicalRunId,
        providerThreadId,
        providerInstanceId: instanceId,
        modelSelection: { instanceId, model: "openrouter/deepseek/deepseek-reasoner" },
        activeAttemptId: attemptId,
      },
      {
        id: activeRunId,
        providerThreadId,
        providerInstanceId: instanceId,
        modelSelection: { instanceId, model: "google/gemini-pro" },
        activeAttemptId: null,
      },
    ],
  });

  const historical = providers.forItem({
    runId: historicalRunId,
    providerThreadId,
    providerTurnId,
    nativeItemRef: null,
  });
  const active = providers.forActiveRun(activeRunId, false);
  expect(resolveProviderServiceIcon(historical!.driver, historical!.model)?.name).toBe("DeepSeek");
  expect(resolveProviderServiceIcon(active!.driver, active!.model)?.name).toBe("Google Gemini");
  expect(resolveProviderServiceIcon(driver, "openrouter/deepseek/deepseek-reasoner")?.name).toBe(
    "OpenRouter",
  );
  expect(resolveProviderServiceIcon(driver, "unidentified/deepseek-reasoner")).toBeUndefined();
});

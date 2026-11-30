import { createMemoryHistory } from "@tanstack/react-router";
import {
  ProviderDriverKind,
  ProviderInstanceId,
  ProviderThreadId,
  TurnItemId,
  type OrchestrationV2ProviderThread,
} from "@peacock/contracts";
import { DEFAULT_CLIENT_SETTINGS } from "@peacock/contracts/settings";
import type * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { AppRoot } from "~/AppRoot";
// The route loads ChatView lazily, and its first transform (React Compiler over ~4k lines)
// takes 6-11s; importing it here keeps that out of the test's timeout.
import "~/components/ChatView";
import { __setClientSettingsForTests } from "~/hooks/useSettings";
import { getThemeSnapshot, setTheme } from "~/hooks/useTheme";
import { getRouter } from "~/router";
import {
  CLAUDE_PROVIDER,
  CODEX_PROVIDER,
  ENVIRONMENT_ID,
  dispatchedCommands,
  emitThreadEvent,
  installFakeEnvironment,
  runningRun,
  threadWithHistory,
  userItem,
  type FakeDriver,
} from "../../test/fakeEnvironment";
import { render } from "../../test/render";

// The socket is the only fake layer; see test/appScenarios.renders.tsx.
vi.mock("../../../../packages/client-runtime/src/connection/driver.ts", async (importOriginal) => {
  const [actual, { fakeDriver }, Layer] = await Promise.all([
    importOriginal<{ readonly ConnectionDriver: Context.Key<unknown, FakeDriver> }>(),
    import("../../test/fakeEnvironment"),
    import("effect/Layer"),
  ]);
  return { ...actual, layer: Layer.succeed(actual.ConnectionDriver, fakeDriver) };
});

vi.mock(import("~/rpc/requestLatencyState"), async (original) => ({
  ...(await original()),
  trackRpcRequestSent: () => {},
}));

const CLAUDE = ProviderInstanceId.make("claudeAgent");
const CLAUDE_DRIVER = ProviderDriverKind.make("claudeAgent");

/** A Claude thread whose 250k-token context went cold long ago, with its native thread kept for handoff. */
function coldClaudeThread(threadId = "thread-claude") {
  const thread = threadWithHistory(threadId, 3, {
    instanceId: CLAUDE,
    model: "claude-opus-4-6",
  });
  const at = DateTime.makeUnsafe("2026-03-17T19:12:28.000Z");
  const providerThread: OrchestrationV2ProviderThread = {
    id: ProviderThreadId.make("provider-thread-claude"),
    driver: CLAUDE_DRIVER,
    providerInstanceId: CLAUDE,
    providerSessionId: null,
    appThreadId: thread.id,
    ownerNodeId: null,
    nativeThreadRef: { driver: CLAUDE_DRIVER, nativeId: "native-claude", strength: "strong" },
    nativeConversationHeadRef: null,
    status: "idle",
    firstRunOrdinal: 1,
    lastRunOrdinal: 3,
    handoffIds: [],
    forkedFrom: null,
    pendingBackgroundTasks: [],
    contextUsage: { usedTokens: 250_000, maxTokens: 1_000_000 },
    nativeMetadata: null,
    goal: null,
    createdAt: at,
    updatedAt: at,
  };
  return { ...thread, providerThreads: [providerThread] };
}

it("sends a Codex follow-up on a cold Claude thread without compacting first", async () => {
  const coldThread = coldClaudeThread();
  const claudeThread = coldThread.providerThreads[0]!;
  const firstItem = coldThread.items[0]!;
  const reasoning = {
    ...firstItem,
    id: TurnItemId.make("claude-reasoning"),
    type: "reasoning" as const,
    providerThreadId: claudeThread.id,
    ordinal: 1,
    streaming: false,
    text: "Reviewing the Claude run",
  };
  const thread = {
    ...coldThread,
    items: [
      firstItem,
      reasoning,
      ...coldThread.items.slice(1).map((item) => ({ ...item, ordinal: item.ordinal + 1 })),
    ],
  };
  using _environment = installFakeEnvironment([thread], {
    acceptCommands: true,
    providers: [CLAUDE_PROVIDER, CODEX_PROVIDER],
  });
  __setClientSettingsForTests({
    ...DEFAULT_CLIENT_SETTINGS,
    onboardingCompletedAt: "2026-01-01T00:00:00.000Z",
  });
  const previousTheme = getThemeSnapshot().theme;
  using _theme = { [Symbol.dispose]: () => setTheme(previousTheme) };
  expect(setTheme("coffee-character-flow")).toBe(true);
  const router = getRouter(
    createMemoryHistory({ initialEntries: [`/${ENVIRONMENT_ID}/${thread.id}`] }),
  );
  await router.load();
  await using _app = await render(<AppRoot router={router} />, {
    // AppRoot brings its own router.
    router: false,
  });
  await expect.element(page.getByText(`Answer 2 for ${thread.id}.`)).toBeVisible();
  const claudeFold = page.getByRole("button", { name: /^Worked/ }).first();
  const claudeIconVisible = () =>
    claudeFold
      .query()
      ?.querySelector('[data-activity-provider="claudeAgent"] [data-slot="activity-provider-icon"]')
      ?.checkVisibility();
  await vi.waitFor(() => expect(claudeIconVisible()).toBe(true));
  expect(
    getComputedStyle(document.querySelector('[data-workspace-area="conversation"]')!, "::before")
      .maskImage,
  ).toContain("data:image/png;base64,");
  const compactAndSend = page.getByRole("button", { name: "Compact and send" });
  await expect.element(compactAndSend).toBeVisible();

  await page.getByRole("button", { name: "Claude Opus 4.6", exact: true }).click();
  // The picker lists only the active provider's models until you search.
  await userEvent.type(page.getByPlaceholder("Search models..."), "GPT-5.4");
  await page.getByRole("option", { name: "GPT-5.4", exact: false }).click();
  await expect.element(page.getByRole("button", { name: "GPT-5.4", exact: true })).toBeVisible();
  expect(claudeIconVisible()).toBe(true);
  await expect.element(compactAndSend).not.toBeInTheDocument();
  // Picking a model leaves the composer's settings menu open.
  await userEvent.keyboard("{Escape}");

  const editor = page.getByTestId("composer-editor");
  await userEvent.click(editor);
  await userEvent.type(editor, "keep going");
  await userEvent.keyboard("{Enter}");

  const messages = () =>
    dispatchedCommands().filter((command) => command.type === "message.dispatch");
  await vi.waitFor(() =>
    expect(messages()).toEqual([
      expect.objectContaining({
        text: "keep going",
        modelSelection: expect.objectContaining({ instanceId: CODEX_PROVIDER.instanceId }),
      }),
    ]),
  );

  const codexThread: OrchestrationV2ProviderThread = {
    ...claudeThread,
    id: ProviderThreadId.make("provider-thread-codex"),
    driver: ProviderDriverKind.make("codex"),
    providerInstanceId: ProviderInstanceId.make(CODEX_PROVIDER.instanceId),
    nativeThreadRef: null,
    status: "active",
  };
  const startedAt = DateTime.makeUnsafe("2026-03-17T19:12:32.000Z");
  const sentMessageId = messages()[0]!.messageId;
  const nextRun = {
    ...runningRun(thread.id, "codex-followup", 4, sentMessageId),
    providerThreadId: codexThread.id,
    requestedAt: startedAt,
    startedAt,
  };
  await emitThreadEvent(thread.id, { type: "provider-thread.updated", payload: codexThread });
  await emitThreadEvent(thread.id, { type: "run.created", payload: nextRun });
  await emitThreadEvent(thread.id, {
    type: "turn-item.updated",
    payload: {
      ...userItem(thread.id, nextRun.id, sentMessageId, 8, "keep going"),
      startedAt,
      completedAt: startedAt,
      updatedAt: startedAt,
    },
  });
  await emitThreadEvent(thread.id, {
    type: "turn-item.updated",
    payload: {
      ...reasoning,
      id: TurnItemId.make("codex-reasoning"),
      runId: nextRun.id,
      providerThreadId: codexThread.id,
      ordinal: 9,
      status: "running",
      startedAt,
      completedAt: null,
      updatedAt: startedAt,
      streaming: true,
      text: "Reviewing the Codex follow-up",
    },
  });
  await vi.waitFor(() =>
    expect(
      Array.from(document.querySelectorAll("[data-timeline-row-kind]"), (row) => ({
        kind: row.getAttribute("data-timeline-row-kind"),
        text: row.textContent?.trim().slice(0, 60),
        codex: row
          .querySelector('[data-activity-provider="codex"] [data-slot="activity-provider-icon"]')
          ?.checkVisibility(),
      })),
    ).toContainEqual(expect.objectContaining({ kind: "work-live", codex: true })),
  );
  expect(claudeIconVisible()).toBe(true);
});

it("drops the compact offer on a cold Claude thread while /clear is armed", async () => {
  // At phone width, dismissing the fresh-session notice collapses the composer and hides the chip.
  const viewport = { width: window.innerWidth, height: window.innerHeight };
  await page.viewport(1280, 800);
  await using _viewport = {
    [Symbol.asyncDispose]: () => page.viewport(viewport.width, viewport.height),
  };
  // The first test's model pick stays on thread-claude's draft, so this one uses its own thread.
  const thread = coldClaudeThread("thread-claude-cleared");
  using _environment = installFakeEnvironment([thread], { providers: [CLAUDE_PROVIDER] });
  __setClientSettingsForTests({
    ...DEFAULT_CLIENT_SETTINGS,
    onboardingCompletedAt: "2026-01-01T00:00:00.000Z",
  });
  const router = getRouter(
    createMemoryHistory({ initialEntries: [`/${ENVIRONMENT_ID}/${thread.id}`] }),
  );
  await router.load();
  await using _app = await render(<AppRoot router={router} />, {
    // AppRoot brings its own router.
    router: false,
  });
  await expect.element(page.getByText(`Answer 2 for ${thread.id}.`)).toBeVisible();
  const chip = page.getByRole("button", { name: "Compact 250k tokens of history before sending" });
  const compactAndSend = page.getByRole("button", { name: "Compact and send" });
  await expect.element(chip).toBeVisible();
  await expect.element(compactAndSend).toBeVisible();

  const editor = page.getByTestId("composer-editor");
  await userEvent.click(editor);
  await userEvent.type(editor, "/clear");
  await userEvent.keyboard("{Enter}");
  await expect.element(page.getByText("Your next message starts a fresh session")).toBeVisible();
  await expect.element(chip).not.toBeInTheDocument();
  await expect.element(compactAndSend).not.toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Submit message" })).toBeVisible();

  await page.getByRole("button", { name: "Keep the current session" }).click();
  await expect.element(chip).toBeVisible();
  await expect.element(compactAndSend).toBeVisible();
});

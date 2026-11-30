import {
  defaultInstanceIdForDriver,
  isProviderDriverKind,
  PROVIDER_DISPLAY_NAMES,
  type OrchestrationV2ThreadProjection,
  type OrchestrationV2TurnItem,
  type ProviderDriverKind,
  type ProviderInstanceId,
  type RunId,
} from "@peacock/contracts";

type Projection = OrchestrationV2ThreadProjection;
type ProviderTurn = Pick<
  Projection["providerTurns"][number],
  "id" | "providerThreadId" | "runAttemptId" | "nativeTurnRef" | "ordinal" | "model"
>;

export interface TimelineActivityProjection {
  readonly thread: Pick<OrchestrationV2ThreadProjection["thread"], "activeProviderThreadId">;
  readonly providerThreads: ReadonlyArray<
    Pick<Projection["providerThreads"][number], "id" | "driver" | "providerInstanceId">
  >;
  readonly providerTurns: ReadonlyArray<ProviderTurn>;
  readonly attempts: ReadonlyArray<
    Pick<Projection["attempts"][number], "id" | "providerThreadId" | "providerInstanceId">
  >;
  readonly runs: ReadonlyArray<
    Pick<
      Projection["runs"][number],
      "id" | "providerThreadId" | "providerInstanceId" | "modelSelection" | "activeAttemptId"
    >
  >;
}

export function selectTimelineActivityProjection(
  projection: TimelineActivityProjection | null,
): TimelineActivityProjection | null {
  if (projection === null) return null;
  return {
    thread: { activeProviderThreadId: projection.thread.activeProviderThreadId },
    providerThreads: projection.providerThreads,
    providerTurns: projection.providerTurns,
    attempts: projection.attempts,
    runs: projection.runs,
  };
}

export interface TimelineActivityProvider {
  readonly driver: ProviderDriverKind;
  readonly instanceId: ProviderInstanceId | null;
  readonly model?: string | undefined;
}

type ItemOrigin = Pick<
  OrchestrationV2TurnItem,
  "providerThreadId" | "providerTurnId" | "nativeItemRef" | "runId"
>;

export function createTimelineActivityProviders(projection: TimelineActivityProjection | null) {
  const activeProviderThreadId = projection?.thread.activeProviderThreadId;
  const threads = new Map(
    projection?.providerThreads.map(({ id, driver, providerInstanceId }) => [
      id,
      { driver, instanceId: providerInstanceId },
    ]),
  );
  const turns = new Map(projection?.providerTurns.map((turn) => [turn.id, turn]));
  const latestTurnsByAttempt = new Map<NonNullable<ProviderTurn["runAttemptId"]>, ProviderTurn>();
  for (const turn of projection?.providerTurns ?? []) {
    if (turn.runAttemptId === null) continue;
    const previous = latestTurnsByAttempt.get(turn.runAttemptId);
    if (previous === undefined || previous.ordinal <= turn.ordinal) {
      latestTurnsByAttempt.set(turn.runAttemptId, turn);
    }
  }
  const attempts = new Map(projection?.attempts.map((attempt) => [attempt.id, attempt]));
  const runs = new Map(projection?.runs.map((run) => [run.id, run]));

  function forRun(runId: RunId | null, active = false): TimelineActivityProvider | undefined {
    const run = runId === null ? undefined : runs.get(runId);
    if (!run) return undefined;
    const attempt =
      active && run.activeAttemptId !== null ? attempts.get(run.activeAttemptId) : undefined;
    const threadId = attempt?.providerThreadId ?? run.providerThreadId;
    const instanceId = attempt?.providerInstanceId ?? run.providerInstanceId;
    const provider =
      (threadId === null ? undefined : threads.get(threadId)) ??
      (isProviderDriverKind(instanceId) && Object.hasOwn(PROVIDER_DISPLAY_NAMES, instanceId)
        ? { driver: instanceId, instanceId }
        : undefined);
    if (provider === undefined) return undefined;
    const turn =
      run.activeAttemptId === null ? undefined : latestTurnsByAttempt.get(run.activeAttemptId);
    const model = turn?.providerThreadId === threadId ? turn?.model : undefined;
    return { ...provider, model: model ?? run.modelSelection.model };
  }

  return {
    forItem(item: ItemOrigin | undefined): TimelineActivityProvider | undefined {
      if (!item) return undefined;
      const turn = item.providerTurnId == null ? undefined : turns.get(item.providerTurnId);
      const thread =
        (item.providerThreadId == null ? undefined : threads.get(item.providerThreadId)) ??
        (turn === undefined ? undefined : threads.get(turn.providerThreadId));
      const originalRun = item.runId === null ? undefined : runs.get(item.runId);
      if (thread) {
        const model =
          turn?.model ??
          (originalRun?.providerInstanceId === thread.instanceId
            ? originalRun.modelSelection.model
            : undefined);
        return { ...thread, model };
      }
      const driver = item.nativeItemRef?.driver ?? turn?.nativeTurnRef?.driver;
      const attempt = turn?.runAttemptId == null ? undefined : attempts.get(turn.runAttemptId);
      const run = forRun(item.runId);
      if (!driver) {
        return (attempt === undefined ? undefined : threads.get(attempt.providerThreadId)) ?? run;
      }
      return {
        driver,
        model: turn?.model,
        instanceId:
          attempt?.providerInstanceId ??
          (run?.driver === driver
            ? run.instanceId
            : Object.hasOwn(PROVIDER_DISPLAY_NAMES, driver)
              ? defaultInstanceIdForDriver(driver)
              : null),
      };
    },
    forRun,
    forActiveRun(runId: RunId | null, runless: boolean): TimelineActivityProvider | undefined {
      if (runless) {
        return activeProviderThreadId == null ? undefined : threads.get(activeProviderThreadId);
      }
      return forRun(runId, true);
    },
  };
}

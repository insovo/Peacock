import {
  PEACOCK_PROJECT_FILE_NAME,
  type EnvironmentId,
  type ProjectReadFileResult,
  type PeacockProjectFile,
} from "@peacock/contracts";
import { parsePeacockProjectFile } from "@peacock/shared/peacockProjectFile";
import { executeAtomQuery } from "@peacock/client-runtime/state/runtime";
import { AsyncResult } from "effect/reactivity";

import {
  getProjectFileQueryAtom,
  resolveProjectFileQueryData,
} from "~/components/files/projectFilesQueryState";
import { appAtomRegistry } from "~/rpc/atomRegistry";

function toPeacockProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
  result: ProjectReadFileResult | null,
): PeacockProjectFile | null {
  const data = resolveProjectFileQueryData(
    environmentId,
    workspaceRoot,
    PEACOCK_PROJECT_FILE_NAME,
    result,
  );
  if (data === null || data.exists === false || data.truncated) return null;
  return parsePeacockProjectFile(data.contents);
}

export async function readPeacockProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
): Promise<PeacockProjectFile | null> {
  const result = await executeAtomQuery(
    appAtomRegistry,
    getProjectFileQueryAtom(environmentId, workspaceRoot, PEACOCK_PROJECT_FILE_NAME),
    { reportDefect: false, reportFailure: false },
  );
  return toPeacockProjectFile(
    environmentId,
    workspaceRoot,
    result._tag === "Success" ? result.value : null,
  );
}

/** The project's peacock.json from an earlier read, or `undefined` when none has loaded yet. */
export function peekPeacockProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
): PeacockProjectFile | null | undefined {
  const result = appAtomRegistry.get(
    getProjectFileQueryAtom(environmentId, workspaceRoot, PEACOCK_PROJECT_FILE_NAME),
  );
  return AsyncResult.isSuccess(result)
    ? toPeacockProjectFile(environmentId, workspaceRoot, result.value)
    : undefined;
}

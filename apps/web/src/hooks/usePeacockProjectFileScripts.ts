import {
  PEACOCK_PROJECT_FILE_NAME,
  type EnvironmentId,
  type PeacockProjectFile,
  type PeacockProjectFileScript,
} from "@peacock/contracts";
import { parsePeacockProjectFile } from "@peacock/shared/peacockProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<PeacockProjectFileScript> = [];

export interface PeacockProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: PeacockProjectFile | null;
  scripts: ReadonlyArray<PeacockProjectFileScript>;
}

export function usePeacockProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): PeacockProjectFileState {
  const query = useProjectFileQuery(
    environmentId,
    cwd ?? "",
    PEACOCK_PROJECT_FILE_NAME,
    cwd !== null,
  );
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
    } as const;
  }
  const file = parsePeacockProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS } as const;
}

export function usePeacockProjectFileScripts(
  environmentId: EnvironmentId,
  cwd: string | null,
): ReadonlyArray<PeacockProjectFileScript> {
  return usePeacockProjectFileState(environmentId, cwd).scripts;
}

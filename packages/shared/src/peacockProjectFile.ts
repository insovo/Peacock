import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { PeacockProjectFile, PEACOCK_PROJECT_FILE_SCHEMA_URL } from "@peacock/contracts";

import { fromLenientJson } from "./schemaJson.ts";

export const PeacockProjectFileFromJson = fromLenientJson(PeacockProjectFile);

const decodePeacockProjectFile = Schema.decodeExit(PeacockProjectFileFromJson);

export function parsePeacockProjectFile(contents: string): PeacockProjectFile | null {
  const decoded = decodePeacockProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildPeacockProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(PeacockProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: PEACOCK_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}

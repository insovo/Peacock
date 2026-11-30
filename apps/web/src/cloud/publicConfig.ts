import { relayClerkTokenOptions } from "@peacock/shared/relayAuth";
import * as Schema from "effect/Schema";

export class CloudPublicConfigMissingError extends Schema.TaggedError<CloudPublicConfigMissingError>()(
  "CloudPublicConfigMissingError",
  { key: Schema.String },
) {}

export interface CloudPublicConfig {
  readonly clerkPublishableKey: string | null;
  readonly clerkJwtTemplate: string | null;
  readonly relayUrl: string | null;
}

export function resolveCloudPublicConfig(): CloudPublicConfig {
  return { clerkPublishableKey: null, clerkJwtTemplate: null, relayUrl: null };
}

export function hasCloudPublicConfig(): boolean {
  return false;
}

export function resolveRelayClerkTokenOptions(): ReturnType<typeof relayClerkTokenOptions> {
  throw new CloudPublicConfigMissingError({ key: "Peacock Connect" });
}
